<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\RentalItem;
use App\Models\RentalReturn;
use App\Models\Vehicle;
use App\Support\VehicleCache;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReturnController extends Controller
{
    /**
     * GET /api/admin/returns
     * Menampilkan riwayat pengembalian kendaraan beserta denda dan catatan kondisi fisik.
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->query('q');
        $dateFrom = $request->query('date_from');
        $dateTo = $request->query('date_to');
        $perPage = (int) $request->query('per_page', 10);

        $query = RentalReturn::query()
            ->with([
                'rentalItem.vehicle.category',
                'rentalItem.rental.user',
            ])
            ->latest('id');

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->whereHas('rentalItem.vehicle', function ($vq) use ($search) {
                    $vq->where('name', 'like', "%{$search}%")
                       ->orWhere('license_plate', 'like', "%{$search}%");
                })->orWhereHas('rentalItem.rental', function ($rq) use ($search) {
                    $rq->where('booking_code', 'like', "%{$search}%")
                       ->orWhereHas('user', function ($uq) use ($search) {
                           $uq->where('name', 'like', "%{$search}%")
                              ->orWhere('email', 'like', "%{$search}%");
                       });
                });
            });
        }

        if (! empty($dateFrom)) {
            $query->whereDate('return_date', '>=', $dateFrom);
        }

        if (! empty($dateTo)) {
            $query->whereDate('return_date', '<=', $dateTo);
        }

        return response()->json($query->paginate($perPage));
    }

    /**
     * GET /api/admin/returns/stats
     * Statistik agregat pengembalian & denda dengan Server-Side Caching (10 menit).
     */
    public function stats(): JsonResponse
    {
        $stats = Cache::remember('returns:stats', now()->addMinutes(10), function () {
            $totalReturns = RentalReturn::count();
            $totalFines = (float) RentalReturn::sum('fine_amount');
            $lateReturns = RentalReturn::where('late_days', '>', 0)->count();
            $onTimeReturns = RentalReturn::where('late_days', 0)->where('fine_amount', 0)->count();

            return [
                'total_returns' => $totalReturns,
                'total_fines' => $totalFines,
                'late_returns' => $lateReturns,
                'on_time_returns' => $onTimeReturns,
                'cached_at' => now()->toIso8601String(),
            ];
        });

        return response()->json([
            'status' => 'success',
            'cached' => true,
            'data' => $stats,
        ]);
    }

    /**
     * POST /api/admin/returns/calculate-fine
     * Simulasi kalkulasi denda keterlambatan & kerusakan dengan Server-Side Caching.
     * Mencegah pemborosan kalkulasi berulang untuk parameter input yang sama.
     */
    public function calculatePreview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'rental_item_id' => 'required|exists:rental_items,id',
            'return_date' => 'required|date',
            'return_time' => 'nullable|string',
            'late_hours' => 'nullable|numeric|min:0',
            'damage_fine' => 'nullable|numeric|min:0',
        ]);

        $returnTime = ! empty($validated['return_time']) ? $validated['return_time'] : '23:59:59';
        $lateHours = isset($validated['late_hours']) && is_numeric($validated['late_hours']) ? (string) $validated['late_hours'] : 'auto';
        $damageFine = isset($validated['damage_fine']) && is_numeric($validated['damage_fine']) ? (string) $validated['damage_fine'] : '0';

        $cacheKey = "fine_calc:item_{$validated['rental_item_id']}:date_{$validated['return_date']}:time_{$returnTime}:late_{$lateHours}:damage_{$damageFine}";

        $isCached = Cache::has($cacheKey);

        $calculation = Cache::remember($cacheKey, now()->addMinutes(15), function () use ($validated) {
            $rentalItem = RentalItem::with('vehicle')->findOrFail($validated['rental_item_id']);
            return $this->calculateFines($rentalItem, $validated);
        });

        return response()->json([
            'status' => 'success',
            'cached' => $isCached,
            'cache_key' => $cacheKey,
            'data' => $calculation,
        ]);
    }

    /**
     * POST /api/admin/returns
     * Memproses pengembalian unit kendaraan (bisa parsial per unit),
     * menghitung denda keterlambatan & kerusakan, memperbarui status unit,
     * mengembalikan status armada menjadi 'available', dan otomatis menyelesaikan
     * status pesanan sewa jika seluruh unit telah dikembalikan.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'rental_item_id' => 'required|exists:rental_items,id',
            'return_date' => 'required|date',
            'return_time' => 'nullable|string',
            'late_hours' => 'nullable|numeric|min:0',
            'damage_notes' => 'nullable|string',
            'damage_fine' => 'nullable|numeric|min:0',
            'fine_payment_method' => 'nullable|in:cash,transfer,qris',
        ]);

        $rentalItem = RentalItem::with(['vehicle', 'rental'])->findOrFail($validated['rental_item_id']);

        if ($rentalItem->status === 'returned') {
            throw ValidationException::withMessages([
                'rental_item_id' => 'Unit kendaraan ini sudah dicatat telah dikembalikan sebelumnya.',
            ]);
        }

        if ($rentalItem->status === 'pending') {
            throw ValidationException::withMessages([
                'rental_item_id' => 'Unit kendaraan belum melalui proses serah terima (handover) fisik.',
            ]);
        }

        $calculation = $this->calculateFines($rentalItem, $validated);

        $result = DB::transaction(function () use ($request, $rentalItem, $validated, $calculation) {
            // 1. Simpan rekaman pengembalian ke tabel 'returns'
            $returnRecord = RentalReturn::create([
                'rental_item_id' => $rentalItem->id,
                'return_date' => $validated['return_date'],
                'late_days' => $calculation['late_days'],
                'fine_amount' => $calculation['total_fine'],
                'damage_notes' => $validated['damage_notes'] ?? null,
            ]);

            // 2. Ubah status item sewa menjadi 'returned'
            $rentalItem->update(['status' => 'returned']);

            // 3. Kembalikan status fisik armada menjadi 'available'
            Vehicle::where('id', $rentalItem->vehicle_id)->update(['status' => 'available']);

            // 4. Jika terdapat denda keterlambatan/kerusakan, catat transaksi pembayaran denda
            if ($calculation['total_fine'] > 0) {
                Payment::create([
                    'rental_id' => $rentalItem->rental_id,
                    'payment_type' => 'fine',
                    'payment_method' => $validated['fine_payment_method'] ?? 'cash',
                    'amount' => $calculation['total_fine'],
                    'payment_proof' => null,
                    'status' => 'verified',
                    'verified_by' => $request->user()->id,
                ]);
            }

            // 5. Cek apakah seluruh unit sewa dalam booking ini sudah dikembalikan semua
            $remainingActiveCount = RentalItem::where('rental_id', $rentalItem->rental_id)
                ->where('status', '!=', 'returned')
                ->count();

            $isRentalCompleted = false;
            if ($remainingActiveCount === 0) {
                $rentalItem->rental->update(['status' => 'completed']);
                $isRentalCompleted = true;
            }

            return [
                'return' => $returnRecord,
                'remaining_active_items' => $remainingActiveCount,
                'is_rental_completed' => $isRentalCompleted,
            ];
        });

        // Invalidate Server-Side Caches
        Cache::forget('returns:stats');
        Cache::forget("vehicle:detail:{$rentalItem->vehicle_id}");
        VehicleCache::bump();

        return response()->json([
            'message' => 'Pengembalian unit kendaraan berhasil diproses' . ($result['is_rental_completed'] ? ' dan seluruh pesanan sewa telah selesai (completed).' : '. Masih terdapat sisa unit yang aktif.'),
            'data' => [
                'return' => $result['return'],
                'calculation' => $calculation,
                'remaining_active_items' => $result['remaining_active_items'],
                'is_rental_completed' => $result['is_rental_completed'],
                'rental_item' => $rentalItem->fresh(['vehicle', 'returnRecord']),
            ],
        ], 201);
    }

    /**
     * Logika inti kalkulasi denda sesuai aturan spesifik:
     * - Keterlambatan <= 6 jam: 10% per jam dari tarif sewa harian.
     * - Keterlambatan > 6 jam: dihitung sewa harian penuh (pembulatan ke atas per 24 jam).
     *   Contoh: telat 1 hari 4 jam (28 jam) dihitung denda 2 hari sewa penuh.
     */
    private function calculateFines(RentalItem $rentalItem, array $inputs): array
    {
        $dailyRate = (float) $rentalItem->vehicle->daily_rate;
        $lateHours = 0;

        if (isset($inputs['late_hours']) && is_numeric($inputs['late_hours'])) {
            $lateHours = max(0, (float) $inputs['late_hours']);
        } else {
            // Hitung otomatis selisih waktu antara end_date (23:59:59) dengan return_date + return_time
            $returnTime = ! empty($inputs['return_time']) ? $inputs['return_time'] : '23:59:59';
            if (strlen($returnTime) === 5) {
                $returnTime .= ':00';
            }

            $endDateTime = Carbon::parse($rentalItem->end_date)->endOfDay();
            $actualReturnDateTime = Carbon::parse($inputs['return_date'] . ' ' . $returnTime);

            if ($actualReturnDateTime->greaterThan($endDateTime)) {
                $diffInMinutes = $endDateTime->diffInMinutes($actualReturnDateTime);
                $lateHours = ceil($diffInMinutes / 60);
            }
        }

        $lateDays = 0;
        $lateFine = 0.00;
        $tierDescription = 'Tepat waktu';

        if ($lateHours > 0) {
            if ($lateHours <= 6) {
                // Tier 1: 10% per jam untuk 1 - 6 jam pertama
                $hourlyRate = $dailyRate * 0.10;
                $lateFine = round($lateHours * $hourlyRate, 2);
                $lateDays = 0;
                $tierDescription = "Tarif per jam (10% x Rp " . number_format($dailyRate, 0, ',', '.') . " x {$lateHours} jam)";
            } else {
                // Tier 2: > 6 jam dihitung sewa harian penuh, pembulatan ke atas per 24 jam
                // Contoh: 28 jam (1 hari 4 jam) -> ceil(28/24) = 2 hari
                $lateDays = (int) ceil($lateHours / 24);
                $lateFine = round($lateDays * $dailyRate, 2);
                $tierDescription = "Tarif harian penuh ({$lateDays} hari x Rp " . number_format($dailyRate, 0, ',', '.') . ")";
            }
        }

        $damageFine = isset($inputs['damage_fine']) && is_numeric($inputs['damage_fine'])
            ? max(0, (float) $inputs['damage_fine'])
            : 0.00;

        $totalFine = $lateFine + $damageFine;

        return [
            'vehicle_name' => $rentalItem->vehicle->name,
            'license_plate' => $rentalItem->vehicle->license_plate,
            'daily_rate' => $dailyRate,
            'end_date' => $rentalItem->end_date->format('Y-m-d'),
            'return_date' => $inputs['return_date'],
            'late_hours' => $lateHours,
            'late_days' => $lateDays,
            'late_fine' => $lateFine,
            'damage_fine' => $damageFine,
            'total_fine' => $totalFine,
            'tier_description' => $tierDescription,
        ];
    }
}