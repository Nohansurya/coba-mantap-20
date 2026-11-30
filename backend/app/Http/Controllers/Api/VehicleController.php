<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VehicleResource;
use App\Models\RentalItem;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VehicleController extends Controller
{
    /**
     * GET /api/vehicles  (publik, dipaginasi)
     */
    public function index(Request $request): JsonResponse
    {
        Vehicle::syncExpiredInspections();

        $filters = $request->validate([
            'category' => ['nullable', 'string', 'max:120'],
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'rented', 'inspection', 'maintenance'])],
            'min_rating' => ['nullable', 'numeric', 'min:1', 'max:5'],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'name', 'rating'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = Vehicle::query()
            ->with('category')
            ->withAvg('reviews as average_rating', 'rating')
            ->withCount('reviews');

        if (! empty($filters['category'])) {
            $cat = $filters['category'];
            if (is_numeric($cat)) {
                $query->where('category_id', (int) $cat);
            } else {
                $query->whereHas('category', function ($cq) use ($cat) {
                    $cq->where('slug', $cat)
                      ->orWhere('name', $cat)
                      ->orWhere('slug', 'like', "%{$cat}%")
                      ->orWhere('name', 'like', "%{$cat}%");
                });
            }
        }

        if (! empty($filters['q'])) {
            $q = $filters['q'];
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('license_plate', 'like', "%{$q}%");
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['min_rating'])) {
            $query->whereRaw(
                '(select avg(rating) from reviews where reviews.vehicle_id = vehicles.id) >= cast(? as decimal(3,1))',
                [$filters['min_rating']]
            );
        }

        switch ($filters['sort'] ?? null) {
            case 'price_asc':
                $query->orderBy('daily_rate');
                break;
            case 'price_desc':
                $query->orderByDesc('daily_rate');
                break;
            case 'name':
                $query->orderBy('name');
                break;
            case 'rating':
                $query->orderByDesc('average_rating');
                break;
        }

        // urutan sekunder: hasil paginasi tetap stabil
        $query->orderBy('id');

        $paginated = $query->paginate($filters['per_page'] ?? 12)->withQueryString();

        return VehicleResource::collection($paginated)->response();
    }

    /**
     * GET /api/vehicles/{vehicle}  (publik)
     * Detail + kategori + rating rata-rata + 10 ulasan terbaru.
     * Respons: { "data": { ... } }
     */
    public function show(Vehicle $vehicle): JsonResponse
    {
        Vehicle::syncExpiredInspections();
        $vehicle->refresh();

        $vehicle->loadAvg('reviews as average_rating', 'rating')
            ->loadCount('reviews')
            ->load([
                'category',
                'reviews' => fn ($q) => $q->with('user:id,name')->latest('id')->limit(10),
            ]);

        return (new VehicleResource($vehicle))->response();
    }

    /**
     * GET /api/vehicles/{vehicle}/booked-dates  (publik)
     */
    public function bookedDates(Vehicle $vehicle): JsonResponse
    {
        Vehicle::syncExpiredInspections();
        $vehicle->refresh();

        $bufferHours = (int) config('rental.buffer_hours', 24);
        $now = now();

        $ranges = RentalItem::query()
            ->where('vehicle_id', $vehicle->id)
            ->where('status', '!=', 'returned')
            ->whereHas('rental', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->orderBy('start_date')
            ->get(['id', 'start_date', 'end_date', 'total_days'])
            ->filter(fn (RentalItem $item) => $item->effectiveEndAt()->copy()->addHours($bufferHours)->greaterThan($now))
            ->map(fn (RentalItem $item) => [
                'start_date' => $item->start_date->format('Y-m-d H:i'),
                'end_date' => $item->end_date->format('Y-m-d H:i'),
                'effective_end_date' => $item->effectiveEndAt()->format('Y-m-d H:i'),
                'blocked_until' => $item->effectiveEndAt()->copy()->addHours($bufferHours)->format('Y-m-d H:i'),
            ])
            ->values()
            ->all();

        return response()->json([
            'data' => $ranges,
            'inspection_ready_at' => $vehicle->status === 'inspection' ? $vehicle->ready_at?->format('Y-m-d\TH:i:sP') : null,
        ]);
    }

    // =========================================================================
    // KHUSUS OPERASIONAL ADMINISTRATOR
    // =========================================================================

    /**
     * GET /api/admin/vehicles/summary  (khusus admin)
     * Ringkasan agregat armada: total unit, tersedia, disewa, inspeksi, perawatan, utilisasi, dan breakdown per kategori.
     */
    public function adminSummary(): JsonResponse
    {
        Vehicle::syncExpiredInspections();

        $total = Vehicle::count();
        $available = Vehicle::where('status', 'available')->count();
        $rented = Vehicle::where('status', 'rented')->count();
        $inspection = Vehicle::where('status', 'inspection')->count();
        $maintenance = Vehicle::where('status', 'maintenance')->count();
        $utilizationRate = $total > 0 ? round(($rented / $total) * 100, 1) : 0;
        $potentialDailyRevenue = (float) Vehicle::whereIn('status', ['available', 'rented', 'inspection'])->sum('daily_rate');

        $byCategory = \App\Models\Category::withCount([
            'vehicles as total',
            'vehicles as available' => fn ($q) => $q->where('status', 'available'),
            'vehicles as rented' => fn ($q) => $q->where('status', 'rented'),
            'vehicles as inspection' => fn ($q) => $q->where('status', 'inspection'),
            'vehicles as maintenance' => fn ($q) => $q->where('status', 'maintenance'),
        ])->get()->map(fn ($cat) => [
            'id' => $cat->id,
            'name' => $cat->name,
            'slug' => $cat->slug,
            'total' => $cat->total,
            'available' => $cat->available,
            'rented' => $cat->rented,
            'inspection' => $cat->inspection,
            'maintenance' => $cat->maintenance,
        ]);

        return response()->json([
            'status' => 'success',
            'data' => [
                'total' => $total,
                'available' => $available,
                'rented' => $rented,
                'inspection' => $inspection,
                'maintenance' => $maintenance,
                'utilization_rate' => $utilizationRate,
                'potential_daily_revenue' => $potentialDailyRevenue,
                'by_category' => $byCategory,
            ],
        ]);
    }

    /**
     * GET /api/admin/vehicles  (khusus admin, dipaginasi, filter status & kategori)
     */
    public function adminIndex(Request $request): JsonResponse
    {
        Vehicle::syncExpiredInspections();

        $search = $request->query('q');
        $category = $request->query('category');
        $status = $request->query('status');
        $perPage = (int) $request->query('per_page', 10);

        $query = Vehicle::query()
            ->with('category')
            ->latest('id');

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('license_plate', 'like', "%{$search}%")
                  ->orWhereHas('category', function ($cq) use ($search) {
                      $cq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($category)) {
            if (is_numeric($category)) {
                $query->where('category_id', (int) $category);
            } else {
                $query->whereHas('category', function ($cq) use ($category) {
                    $cq->where('slug', $category)->orWhere('name', $category);
                });
            }
        }

        if (! empty($status)) {
            $query->where('status', $status);
        }

        return response()->json($query->paginate($perPage));
    }

    /**
     * POST /api/admin/vehicles  (khusus admin - tambah kendaraan baru)
     */
    public function store(Request $request): JsonResponse
    {
        Vehicle::syncExpiredInspections();
        $validated = $this->validateVehiclePayload($request);
        $validated['ready_at'] = $validated['status'] === 'inspection'
            ? now()->addHours((int) config('rental.buffer_hours', 24))
            : null;

        $vehicle = Vehicle::create($validated);

        return response()->json($vehicle->load('category'), 201);
    }

    /**
     * PUT /api/admin/vehicles/{vehicle}  (khusus admin - update data kendaraan / ganti foto)
     */
    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        Vehicle::syncExpiredInspections();
        $validated = $this->validateVehiclePayload($request, $vehicle);
        $validated['ready_at'] = $validated['status'] === 'inspection'
            ? ($vehicle->ready_at ?? now()->addHours((int) config('rental.buffer_hours', 24)))
            : null;

        $vehicle->update($validated);

        return response()->json($vehicle->fresh()->load('category'));
    }

    /**
     * PUT /api/admin/vehicles/{vehicle}/confirm-inspection  (khusus admin)
     * Konfirmasi kesiapan unit pasca-pengembalian: langsung siap disewa ('available')
     * atau perlu perbaikan ('maintenance').
     */
    public function confirmInspection(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->status === 'rented') {
            return response()->json([
                'message' => 'Unit sedang disewa dan belum dikembalikan.',
            ], 422);
        }

        $validated = $request->validate([
            'decision' => ['required', Rule::in(['available', 'maintenance'])],
        ]);

        $vehicle->update([
            'status' => $validated['decision'],
            'ready_at' => null,
        ]);

        return response()->json([
            'message' => $validated['decision'] === 'available'
                ? 'Unit dikonfirmasi siap disewa kembali (Tersedia).'
                : 'Unit ditandai sedang dalam perbaikan (Perawatan).',
            'data' => $vehicle->fresh()->load('category'),
        ]);
    }

    private function validateVehiclePayload(Request $request, ?Vehicle $ignoreVehicle = null): array
    {
        $plateRule = Rule::unique('vehicles', 'license_plate');
        if ($ignoreVehicle) {
            $plateRule->ignore($ignoreVehicle->id);
        }

        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'license_plate' => ['required', 'string', 'max:20', $plateRule],
            'daily_rate' => ['required', 'numeric', 'min:10000'],
            'status' => ['required', Rule::in(['available', 'rented', 'inspection', 'maintenance'])],
            'image_url' => ['required', 'string', 'url', 'max:255'],
        ], [
            'category_id.required' => 'Kategori kendaraan wajib dipilih.',
            'category_id.exists' => 'Kategori yang dipilih tidak valid.',
            'name.required' => 'Nama kendaraan wajib diisi.',
            'license_plate.required' => 'Nomor plat kendaraan wajib diisi.',
            'license_plate.unique' => $ignoreVehicle
                ? 'Nomor plat kendaraan ini sudah digunakan unit lain.'
                : 'Nomor plat kendaraan ini sudah terdaftar.',
            'daily_rate.required' => 'Tarif sewa per hari wajib diisi.',
            'daily_rate.min' => 'Tarif sewa minimal Rp 10.000 per hari.',
            'image_url.required' => 'URL gambar armada wajib diisi.',
            'image_url.url' => 'Format URL gambar tidak valid (harus berupa tautan http:// atau https://).',
            'image_url.max' => 'Tautan URL gambar maksimal 255 karakter.',
        ]);
    }

    /**
     * DELETE /api/admin/vehicles/{vehicle}  (khusus admin - hapus kendaraan)
     */
    public function destroy(Vehicle $vehicle): JsonResponse
    {
        $hasActiveRentals = $vehicle->rentalItems()
            ->whereIn('status', ['pending', 'active'])
            ->exists();

        if ($hasActiveRentals) {
            return response()->json([
                'message' => 'Kendaraan tidak dapat dihapus karena masih terkait dengan transaksi sewa yang sedang aktif. Anda dapat mengubah statusnya menjadi "Perawatan" (maintenance) sebagai gantinya.',
            ], 422);
        }

        $vehicle->delete();

        return response()->json([
            'message' => 'Kendaraan berhasil dihapus.',
        ]);
    }
}