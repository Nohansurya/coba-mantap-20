<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRentalRequest;
use App\Models\Rental;
use App\Services\RentalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RentalController extends Controller
{
    /**
     * GET /api/addons  (publik) - daftar add-on + persentase DP untuk frontend.
     */
    public function addons(): JsonResponse
    {
        $addons = collect(config('rental.addons'))
            ->map(fn (array $addon, string $code) => [
                'code' => $code,
                'name' => $addon['name'],
                'price_per_day' => $addon['price_per_day'],
            ])
            ->values();

        return response()->json([
            'data' => $addons,
            'dp_percent' => config('rental.dp_percent'),
        ]);
    }

    /**
     * GET /api/rentals - riwayat sewa milik user yang login.
     */
    public function index(Request $request): JsonResponse
    {
        $rentals = $request->user()
            ->rentals()
            ->with('items.vehicle', 'items.addons')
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
            $rental->load('user', 'items.vehicle', 'items.addons', 'payments')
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

        return response()->json($rental->load('items.vehicle', 'items.addons'));
    }

    private function ensureCanAccess(Request $request, Rental $rental): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || $rental->user_id === $user->id, 404);
    }
}
