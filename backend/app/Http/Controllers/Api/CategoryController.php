<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    /**
     * GET /api/categories  (publik & admin)
     * Respons: { "data": [ {id, name, slug, description, vehicles_count} ], "meta": { "cached": bool } }
     * Menerapkan Server-Side Caching (24 jam) menggunakan primitive array resolusi
     * untuk mencegah error serialisasi class PHP (incomplete object).
     */
    public function index(): JsonResponse
    {
        $isCached = Cache::has('categories:all');

        $categories = Cache::remember('categories:all', now()->addHours(24), function () {
            // resolve() mengubah koleksi Eloquent Model menjadi array primitif yang aman diserialisasi
            return CategoryResource::collection(
                Category::withCount('vehicles')->orderBy('id')->get()
            )->resolve();
        });

        return response()->json([
            'data' => $categories,
            'meta' => [
                'cached' => $isCached,
                'cache_source' => $isCached ? 'server_cache' : 'database_query',
                'ttl' => '24 hours',
            ],
        ])->header('X-Cache', $isCached ? 'HIT' : 'MISS')
          ->header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    }

    /**
     * POST /api/admin/categories  (khusus admin - tambah kategori baru)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:categories,name'],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.unique' => 'Nama kategori ini sudah terdaftar.',
            'name.max' => 'Nama kategori maksimal 100 karakter.',
            'description.max' => 'Deskripsi kategori maksimal 500 karakter.',
        ]);

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $count = 1;
        while (Category::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$count}";
            $count++;
        }
        $validated['slug'] = $slug;

        $category = Category::create($validated);
        $category->loadCount('vehicles');

        // Invalidate Server Cache kategori
        Cache::forget('categories:all');

        return response()->json([
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => new CategoryResource($category),
        ], 201);
    }

    /**
     * PUT /api/admin/categories/{category}  (khusus admin - update data kategori)
     */
    public function update(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('categories', 'name')->ignore($category->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.unique' => 'Nama kategori ini sudah terdaftar.',
            'name.max' => 'Nama kategori maksimal 100 karakter.',
            'description.max' => 'Deskripsi kategori maksimal 500 karakter.',
        ]);

        if ($category->name !== $validated['name']) {
            $baseSlug = Str::slug($validated['name']);
            $slug = $baseSlug;
            $count = 1;
            while (Category::where('slug', $slug)->where('id', '!=', $category->id)->exists()) {
                $slug = "{$baseSlug}-{$count}";
                $count++;
            }
            $validated['slug'] = $slug;
        }

        $category->update($validated);
        $category->loadCount('vehicles');

        // Invalidate Server Cache kategori
        Cache::forget('categories:all');

        return response()->json([
            'message' => 'Kategori berhasil diperbarui.',
            'data' => new CategoryResource($category),
        ]);
    }

    /**
     * DELETE /api/admin/categories/{category}  (khusus admin - hapus kategori)
     */
    public function destroy(Category $category): JsonResponse
    {
        $vehiclesCount = $category->vehicles()->count();

        if ($vehiclesCount > 0) {
            return response()->json([
                'message' => "Kategori tidak dapat dihapus karena masih digunakan oleh {$vehiclesCount} unit armada.",
            ], 422);
        }

        $category->delete();

        // Invalidate Server Cache kategori
        Cache::forget('categories:all');

        return response()->json([
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }
}
