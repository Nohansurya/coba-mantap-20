<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\RentalItem;
use App\Models\Review;
use App\Models\Vehicle;
use App\Support\VehicleCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    /**
     * GET /api/vehicles/{vehicle}/reviews
     * Menampilkan daftar semua ulasan untuk armada tertentu.
     */
    public function index(Vehicle $vehicle): JsonResponse
    {
        $reviews = $vehicle->reviews()
            ->with('user:id,name')
            ->latest('id')
            ->paginate(10);

        return response()->json(ReviewResource::collection($reviews)->response()->getData(true));
    }

    /**
     * POST /api/reviews
     * Menambahkan atau memperbarui ulasan armada (khusus pengguna yang memiliki akun / auth:sanctum).
     */
    public function store(StoreReviewRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();
        $vehicleId = (int) $validated['vehicle_id'];
        $rentalItemId = ! empty($validated['rental_item_id']) ? (int) $validated['rental_item_id'] : null;

        if ($rentalItemId) {
            $rentalItem = RentalItem::with('rental')->findOrFail($rentalItemId);

            if ($rentalItem->rental->user_id !== $user->id) {
                throw ValidationException::withMessages([
                    'rental_item_id' => 'Item sewa ini bukan milik akun Anda.',
                ]);
            }

            if ((int) $rentalItem->vehicle_id !== $vehicleId) {
                throw ValidationException::withMessages([
                    'rental_item_id' => 'Item sewa tidak sesuai dengan armada kendaraan yang diulas.',
                ]);
            }

            // Jika rental item ini sudah pernah diulas, perbarui ulasan tersebut
            $existingReview = Review::where('rental_item_id', $rentalItemId)->first();
            if ($existingReview) {
                $existingReview->update([
                    'rating' => $validated['rating'],
                    'comment' => $validated['comment'] ?? null,
                ]);

                $this->invalidateCache($vehicleId);

                return response()->json([
                    'message' => 'Ulasan Anda berhasil diperbarui.',
                    'data' => new ReviewResource($existingReview->fresh('user')),
                ], 200);
            }
        } else {
            // Cek apakah user memiliki rental_item yang sudah selesai/dikembalikan untuk armada ini
            // yang belum pernah diulas (auto-link verified booking status)
            $availableRentalItem = RentalItem::whereHas('rental', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->where('vehicle_id', $vehicleId)
            ->whereIn('status', ['active', 'returned'])
            ->whereDoesntHave('review')
            ->latest('id')
            ->first();

            if ($availableRentalItem) {
                $rentalItemId = $availableRentalItem->id;
            } else {
                // Cek jika user sudah pernah mengulas kendaraan ini tanpa rental_item_id
                $existingUserReview = Review::where('user_id', $user->id)
                    ->where('vehicle_id', $vehicleId)
                    ->whereNull('rental_item_id')
                    ->first();

                if ($existingUserReview) {
                    $existingUserReview->update([
                        'rating' => $validated['rating'],
                        'comment' => $validated['comment'] ?? null,
                    ]);

                    $this->invalidateCache($vehicleId);

                    return response()->json([
                        'message' => 'Ulasan Anda berhasil diperbarui.',
                        'data' => new ReviewResource($existingUserReview->fresh('user')),
                    ], 200);
                }
            }
        }

        $review = Review::create([
            'rental_item_id' => $rentalItemId,
            'user_id' => $user->id,
            'vehicle_id' => $vehicleId,
            'rating' => $validated['rating'],
            'comment' => $validated['comment'] ?? null,
        ]);

        $this->invalidateCache($vehicleId);

        return response()->json([
            'message' => 'Ulasan Anda berhasil dikirim.',
            'data' => new ReviewResource($review->load('user')),
        ], 201);
    }

    /**
     * DELETE /api/reviews/{review}
     * Menghapus ulasan (hanya pemilik ulasan atau admin).
     */
    public function destroy(Request $request, Review $review): JsonResponse
    {
        $user = $request->user();

        if ($review->user_id !== $user->id && $user->role !== 'admin') {
            abort(403, 'Anda tidak memiliki hak akses untuk menghapus ulasan ini.');
        }

        $vehicleId = $review->vehicle_id;
        $review->delete();

        $this->invalidateCache($vehicleId);

        return response()->json([
            'message' => 'Ulasan berhasil dihapus.',
        ]);
    }

    private function invalidateCache(int $vehicleId): void
    {
        Cache::forget("vehicle:detail:{$vehicleId}");
        VehicleCache::bump();
    }
}
