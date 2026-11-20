<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HandoverRentalRequest;
use App\Http\Requests\StoreRentalRequest;
use App\Models\Rental;
use App\Models\Vehicle;
use App\Services\RentalService;
use App\Support\VehicleCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RentalController extends Controller
{
    /**
     * GET /api/addons  (publik) - daftar add-on + persentase DP untuk frontend.
     * Menerapkan Server-Side Cache (24 jam).
     */
    public function addons(): JsonResponse
    {
        $isCached = Cache::has('rental:addons_and_dp');

        $payload = Cache::remember('rental:addons_and_dp', now()->addHours(24), function () {
            $addons = collect(config('rental.addons'))
                ->map(fn (array $addon, string $code) => [
                    'code' => $code,
                    'name' => $addon['name'],
                    'price_per_day' => $addon['price_per_day'],
                ])
                ->values()
                ->all();

            return [
                'data' => $addons,
                'dp_percent' => config('rental.dp_percent'),
            ];
        });

        return response()->json([
            'data' => $payload['data'],
            'dp_percent' => $payload['dp_percent'],
            'meta' => [
                'cached' => $isCached,
                'cache_source' => $isCached ? 'server_cache' : 'config_store',
            ],
        ])->header('X-Cache', $isCached ? 'HIT' : 'MISS')
          ->header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    }

    /**
     * GET /api/rentals - riwayat sewa milik user yang login.
     */
    public function index(Request $request): JsonResponse
    {
        $rentals = $request->user()
            ->rentals()
            ->with('items.vehicle', 'items.addons', 'items.returnRecord')
            ->latest('id')
            ->paginate(10);

        return response()->json($rentals);
    }

    /**
     * POST /api/rentals - checkout keranjang.
     */
    public function store(StoreRentalRequest $request, RentalService $service): JsonResponse
    {
        $rental = $service->checkout($request->user(), $request->validated());
        VehicleCache::bump();

        return response()->json($rental, 201);
    }

    /**
     * GET /api/rentals/{rental}
     * Customer hanya boleh melihat miliknya (selain itu 404). Admin boleh semua.
     */
    public function show(Request $request, Rental $rental): JsonResponse
    {
        $this->ensureCanAccess($request, $rental);

        return response()->json(
            $rental->load('user', 'items.vehicle', 'items.addons', 'items.returnRecord', 'items.review', 'payments')
        );
    }

    /**
     * PUT /api/rentals/{rental}/cancel - hanya milik sendiri & masih pending.
     */
    public function cancel(Request $request, Rental $rental): JsonResponse
    {
        abort_unless($rental->user_id === $request->user()->id, 404);

        if ($rental->status !== 'pending') {
            throw ValidationException::withMessages([
                'status' => 'Hanya sewa berstatus pending yang bisa dibatalkan.',
            ]);
        }

        $rental->update(['status' => 'cancelled']);
        VehicleCache::bump();

        return response()->json($rental->load('items.vehicle', 'items.addons', 'items.returnRecord'));
    }

    // =========================================================================
    // KHUSUS OPERASIONAL ADMINISTRATOR
    // =========================================================================

    /**
     * GET /api/admin/rentals  (khusus admin)
     * Menampilkan semua transaksi sewa dengan filter status, pencarian, dan paginasi.
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = $request->query('q');
        $perPage = (int) $request->query('per_page', 10);

        $query = Rental::query()
            ->with(['user', 'items.vehicle', 'items.addons', 'items.returnRecord', 'payments'])
            ->latest('id');

        if (! empty($status)) {
            $query->where('status', $status);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_code', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        return response()->json($query->paginate($perPage));
    }

    /**
     * PUT /api/admin/rentals/{rental}/handover  (khusus admin)
     * Serah terima armada fisik dengan checklist per unit:
     * - Status transaksi: 'active'
     * - Status tiap item rental: 'active' + checklist serah terima tersimpan
     * - Status fisik kendaraan: 'rented'
     * Checklist wajib dikirim untuk SEMUA unit pada pesanan tersebut.
     */
    public function handover(HandoverRentalRequest $request, Rental $rental): JsonResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($request, $rental, $data) {
            // Kunci baris agar dua admin tidak menyerahkan pesanan yang sama bersamaan.
            $locked = Rental::lockForUpdate()->findOrFail($rental->id);

            if ($locked->status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya pesanan sewa berstatus disetujui (approved) dengan pembayaran DP terverifikasi yang dapat diserahterimakan.',
                ]);
            }

            $items = $locked->items()->get()->keyBy('id');

            $dikirim = collect($data['items'])
                ->pluck('rental_item_id')->map(fn ($id) => (int) $id)->sort()->values()->all();
            $seharusnya = $items->keys()->map(fn ($id) => (int) $id)->sort()->values()->all();

            if ($dikirim !== $seharusnya) {
                throw ValidationException::withMessages([
                    'items' => 'Checklist serah terima harus diisi untuk semua unit pada pesanan ini.',
                ]);
            }

            foreach ($data['items'] as $row) {
                $items[(int) $row['rental_item_id']]->update([
                    'status' => 'active',
                    'handed_over_at' => now(),
                    'handed_over_by' => $request->user()->id,
                    'handover_checklist' => $row['checklist'],
                ]);
            }

            $locked->update(['status' => 'active']);

            Vehicle::whereIn('id', $items->pluck('vehicle_id'))->update(['status' => 'rented']);
        });

        // Invalidate Server Cache Katalog Kendaraan
        VehicleCache::bump();

        return response()->json([
            'message' => 'Serah terima armada berhasil. Status pesanan kini aktif.',
            'data' => $rental->fresh(['user', 'items.vehicle', 'items.addons', 'items.returnRecord', 'payments']),
        ]);
    }

    private function ensureCanAccess(Request $request, Rental $rental): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || $rental->user_id === $user->id, 404);
    }
}