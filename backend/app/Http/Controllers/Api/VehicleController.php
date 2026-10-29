<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class VehicleController extends Controller
{
    /**
     * GET /api/vehicles  (publik, dipaginasi)
     *
     * Query string (semua opsional):
     *   category=<slug>   q=<kata kunci nama>   status=available|rented|maintenance
     *   min_rating=1..5   sort=price_asc|price_desc|name|rating   per_page=1..50 (default 12)   page=<n>
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'category' => ['nullable', 'string', 'max:120'],
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'rented', 'maintenance'])],
            'min_rating' => ['nullable', 'numeric', 'min:1', 'max:5'],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'name', 'rating'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = Vehicle::query()
            ->with('category')
            ->withAvg('reviews as average_rating', 'rating')
            ->withCount('reviews');

        if (! empty($filters['category'])) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $filters['category']));
        }

        if (! empty($filters['q'])) {
            $query->where('name', 'like', '%'.$filters['q'].'%');
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['min_rating'])) {
            // cast(? as decimal): parameter PDO terkirim sebagai teks; tanpa cast, SQLite menganggap
            // teks selalu lebih besar dari angka sehingga filter tidak pernah cocok.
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

        return VehicleResource::collection(
            $query->paginate($filters['per_page'] ?? 12)->withQueryString()
        );
    }

    /**
     * GET /api/vehicles/{vehicle}  (publik)
     * Detail + kategori + rating rata-rata + 10 ulasan terbaru.
     * Respons: { "data": { ... } }
     */
    public function show(Vehicle $vehicle): VehicleResource
    {
        $vehicle->loadAvg('reviews as average_rating', 'rating')
            ->loadCount('reviews')
            ->load([
                'category',
                'reviews' => fn ($q) => $q->with('user:id,name')->latest('id')->limit(10),
            ]);

        return new VehicleResource($vehicle);
    }

    /**
     * GET /api/vehicles/{vehicle}/booked-dates  (publik)
     *
     * Rentang tanggal yang TIDAK bisa dipesan lagi. Definisinya sama dengan validasi
     * anti-overlap di RentalService::hasConflict():
     *   item belum "returned" DAN invoice-nya bukan "cancelled".
     * Rentang yang sudah lewat dibuang: checkout mewajibkan start_date >= hari ini,
     * jadi rentang lampau tidak mungkin bentrok.
     *
     * PENTING untuk datepicker: kedua ujung rentang bersifat INKLUSIF
     * (start_date sampai end_date, termasuk end_date, tidak bisa dipilih lagi).
     * Respons: { "data": [ {"start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD"} ] }
     */
    public function bookedDates(Vehicle $vehicle): JsonResponse
    {
        $ranges = DB::table('rental_items')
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
            ->values();

        return response()->json(['data' => $ranges]);
    }

    // =========================================================================
    // CRUD ARMADA (KHUSUS ADMIN)
    // =========================================================================

    /**
     * GET /api/admin/vehicles  (khusus admin)
     * Menampilkan semua kendaraan untuk manajemen admin (bisa filter category, status, q, sort)
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'category' => ['nullable', 'string', 'max:120'],
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'rented', 'maintenance'])],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'name', 'rating', 'newest'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Vehicle::query()
            ->with('category')
            ->withAvg('reviews as average_rating', 'rating')
            ->withCount('reviews');

        if (! empty($filters['category'])) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $filters['category']));
        }

        if (! empty($filters['q'])) {
            $query->where(function ($q) use ($filters) {
                $q->where('name', 'like', '%'.$filters['q'].'%')
                  ->orWhere('license_plate', 'like', '%'.$filters['q'].'%');
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        switch ($filters['sort'] ?? 'newest') {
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
            case 'newest':
            default:
                $query->latest('id');
                break;
        }

        $vehicles = $query->paginate($filters['per_page'] ?? 15);

        return response()->json($vehicles);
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

        return response()->json([
            'message' => 'Kendaraan berhasil dihapus.',
        ]);
    }
}
