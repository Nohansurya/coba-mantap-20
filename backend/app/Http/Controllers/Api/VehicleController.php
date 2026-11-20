<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use App\Support\VehicleCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class VehicleController extends Controller
{
    /**
     * GET /api/vehicles  (publik, dipaginasi)
     * Menerapkan Server-Side Caching (10 menit) berbasis Cache Versioning Key.
     * Mengembalikan response terstruktur dengan informasi cache di meta dan header X-Cache.
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'category' => ['nullable', 'string', 'max:120'],
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'rented', 'maintenance'])],
            'min_rating' => ['nullable', 'numeric', 'min:1', 'max:5'],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'name', 'rating'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $page = (int) $request->query('page', 1);
        $version = Cache::get('vehicles_cache_version', 1);
        $cacheKey = "vehicles:v{$version}:" . md5(json_encode($filters) . "_page_{$page}");

        $payload = Cache::get($cacheKey);
        $isCached = $payload !== null;

        if (! $isCached) {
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
                $query->where('name', 'like', '%'.$filters['q'].'%');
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

            // Ubah resource collection menjadi pure primitive array untuk aman diserialisasi
            $payload = VehicleResource::collection($paginated)->response()->getData(true);
            Cache::put($cacheKey, $payload, now()->addMinutes(10));
        }

        // Sisipkan bukti status server-side cache ke dalam meta response
        $payload['meta']['cached'] = $isCached;
        $payload['meta']['cache_source'] = $isCached ? 'server_cache' : 'database_query';
        $payload['meta']['ttl'] = '10 minutes';

        return response()->json($payload)
            ->header('X-Cache', $isCached ? 'HIT' : 'MISS')
            ->header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    }

    /**
     * GET /api/vehicles/{vehicle}  (publik)
     * Detail + kategori + rating rata-rata + 10 ulasan terbaru.
     * Respons: { "data": { ... } }
     */
    public function show(Vehicle $vehicle): JsonResponse
    {
        $version = Cache::get(VehicleCache::VERSION_KEY, 1);
        $cacheKey = "vehicle:v{$version}:{$vehicle->id}";
        $isCached = Cache::has($cacheKey);

        $payload = Cache::remember($cacheKey, now()->addMinutes(10), function () use ($vehicle) {
            $vehicle->loadAvg('reviews as average_rating', 'rating')
                ->loadCount('reviews')
                ->load([
                    'category',
                    'reviews' => fn ($q) => $q->with('user:id,name')->latest('id')->limit(10),
                ]);

            return (new VehicleResource($vehicle))->response()->getData(true);
        });

        $payload['meta']['cached'] = $isCached;
        $payload['meta']['cache_source'] = $isCached ? 'server_cache' : 'database_query';
        $payload['meta']['ttl'] = '10 minutes';

        return response()->json($payload)
            ->header('X-Cache', $isCached ? 'HIT' : 'MISS')
            ->header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    }

    /**
     * GET /api/vehicles/{vehicle}/booked-dates  (publik)
     */
    public function bookedDates(Vehicle $vehicle): JsonResponse
    {
        $version = Cache::get(VehicleCache::VERSION_KEY, 1);
        $cacheKey = "vehicle_booked_dates:v{$version}:{$vehicle->id}";
        $isCached = Cache::has($cacheKey);

        $ranges = Cache::remember($cacheKey, now()->addMinutes(5), function () use ($vehicle) {
            return DB::table('rental_items')
                ->join('rentals', 'rentals.id', '=', 'rental_items.rental_id')
                ->where('rental_items.vehicle_id', $vehicle->id)
                ->where('rental_items.status', '!=', 'returned')
                ->where('rentals.status', '!=', 'cancelled')
                ->where('rental_items.end_date', '>=', today()->toDateString())
                ->orderBy('rental_items.start_date')
                ->get(['rental_items.start_date', 'rental_items.end_date'])
                ->map(fn ($row) => [
                    'start_date' => substr((string) $row->start_date, 0, 10),
                    'end_date' => substr((string) $row->end_date, 0, 10),
                ])
                ->values()
                ->all();
        });

        return response()->json(['data' => $ranges])
            ->header('X-Cache', $isCached ? 'HIT' : 'MISS')
            ->header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    }

    // =========================================================================
    // KHUSUS OPERASIONAL ADMINISTRATOR
    // =========================================================================

    /**
     * GET /api/admin/vehicles/summary  (khusus admin)
     * Ringkasan agregat armada: total unit, tersedia, disewa, perawatan, utilisasi, dan breakdown per kategori.
     */
    public function adminSummary(): JsonResponse
    {
        $version = Cache::get(VehicleCache::VERSION_KEY, 1);
        $cacheKey = "vehicles:admin_summary:v{$version}";

        $summary = Cache::remember($cacheKey, now()->addMinutes(10), function () {
            $total = Vehicle::count();
            $available = Vehicle::where('status', 'available')->count();
            $rented = Vehicle::where('status', 'rented')->count();
            $maintenance = Vehicle::where('status', 'maintenance')->count();
            $utilizationRate = $total > 0 ? round(($rented / $total) * 100, 1) : 0;
            $potentialDailyRevenue = (float) Vehicle::whereIn('status', ['available', 'rented'])->sum('daily_rate');

            $byCategory = \App\Models\Category::withCount([
                'vehicles as total',
                'vehicles as available' => fn ($q) => $q->where('status', 'available'),
                'vehicles as rented' => fn ($q) => $q->where('status', 'rented'),
                'vehicles as maintenance' => fn ($q) => $q->where('status', 'maintenance'),
            ])->get()->map(fn ($cat) => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
                'total' => $cat->total,
                'available' => $cat->available,
                'rented' => $cat->rented,
                'maintenance' => $cat->maintenance,
            ]);

            return [
                'total' => $total,
                'available' => $available,
                'rented' => $rented,
                'maintenance' => $maintenance,
                'utilization_rate' => $utilizationRate,
                'potential_daily_revenue' => $potentialDailyRevenue,
                'by_category' => $byCategory,
                'cached_at' => now()->toIso8601String(),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $summary,
        ]);
    }

    /**
     * GET /api/admin/vehicles  (khusus admin, dipaginasi, filter status & kategori)
     */
    public function adminIndex(Request $request): JsonResponse
    {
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
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'license_plate' => ['required', 'string', 'max:20', 'unique:vehicles,license_plate'],
            'daily_rate' => ['required', 'numeric', 'min:10000'],
            'status' => ['required', Rule::in(['available', 'rented', 'maintenance'])],
            'image_url' => ['required', 'string', 'url', 'max:255'],
        ], [
            'category_id.required' => 'Kategori kendaraan wajib dipilih.',
            'category_id.exists' => 'Kategori yang dipilih tidak valid.',
            'name.required' => 'Nama kendaraan wajib diisi.',
            'license_plate.required' => 'Nomor plat kendaraan wajib diisi.',
            'license_plate.unique' => 'Nomor plat kendaraan ini sudah terdaftar.',
            'daily_rate.required' => 'Tarif sewa per hari wajib diisi.',
            'daily_rate.min' => 'Tarif sewa minimal Rp 10.000 per hari.',
            'image_url.required' => 'URL gambar armada wajib diisi.',
            'image_url.url' => 'Format URL gambar tidak valid (harus berupa tautan http:// atau https://).',
            'image_url.max' => 'Tautan URL gambar maksimal 255 karakter.',
        ]);

        $vehicle = Vehicle::create($validated);

        // Invalidate Server Cache Katalog & Kategori
        VehicleCache::bump();
        Cache::forget('categories:all');

        return response()->json($vehicle->load('category'), 201);
    }

    /**
     * PUT /api/admin/vehicles/{vehicle}  (khusus admin - update data kendaraan / ganti foto)
     */
    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'license_plate' => ['required', 'string', 'max:20', Rule::unique('vehicles', 'license_plate')->ignore($vehicle->id)],
            'daily_rate' => ['required', 'numeric', 'min:10000'],
            'status' => ['required', Rule::in(['available', 'rented', 'maintenance'])],
            'image_url' => ['required', 'string', 'url', 'max:255'],
        ], [
            'category_id.required' => 'Kategori kendaraan wajib dipilih.',
            'category_id.exists' => 'Kategori yang dipilih tidak valid.',
            'name.required' => 'Nama kendaraan wajib diisi.',
            'license_plate.required' => 'Nomor plat kendaraan wajib diisi.',
            'license_plate.unique' => 'Nomor plat kendaraan ini sudah digunakan unit lain.',
            'daily_rate.required' => 'Tarif sewa per hari wajib diisi.',
            'daily_rate.min' => 'Tarif sewa minimal Rp 10.000 per hari.',
            'image_url.required' => 'URL gambar armada wajib diisi.',
            'image_url.url' => 'Format URL gambar tidak valid (harus berupa tautan http:// atau https://).',
            'image_url.max' => 'Tautan URL gambar maksimal 255 karakter.',
        ]);

        $vehicle->update($validated);

        // Invalidate Server Cache Katalog & Kategori
        VehicleCache::bump();
        Cache::forget('categories:all');

        return response()->json($vehicle->fresh()->load('category'));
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

        // Invalidate Server Cache Katalog & Kategori
        VehicleCache::bump();
        Cache::forget('categories:all');

        return response()->json([
            'message' => 'Kendaraan berhasil dihapus.',
        ]);
    }
}