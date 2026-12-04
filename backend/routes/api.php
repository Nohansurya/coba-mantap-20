<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\RentalController;
use App\Http\Controllers\Api\ReturnController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\VehicleController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes  (prefix otomatis: /api)
|--------------------------------------------------------------------------
| Susunan: publik -> login (auth:sanctum) -> admin (auth:sanctum + admin).
| Tiap anggota menambah route di blok miliknya supaya merge conflict minim.
|
*/

// ===== Publik =====
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/addons', [RentalController::class, 'addons']);
Route::get('/public/stats', [DashboardController::class, 'publicStats']);

// [Anggota 1] Master data publik: categories, vehicles, booked-dates, reviews
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/vehicles', [VehicleController::class, 'index']);
Route::get('/vehicles/{vehicle}', [VehicleController::class, 'show']);
Route::get('/vehicles/{vehicle}/booked-dates', [VehicleController::class, 'bookedDates']);
Route::get('/vehicles/{vehicle}/reviews', [ReviewController::class, 'index']);

// ===== Harus login =====
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/me/profile', [AuthController::class, 'profile']);
    Route::put('/me', [AuthController::class, 'updateProfile']);
    Route::delete('/me', [AuthController::class, 'destroyAccount']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // [Anggota 2] Rentals
    Route::get('/rentals', [RentalController::class, 'index']);
    Route::post('/rentals', [RentalController::class, 'store']);
    Route::get('/rentals/{rental}', [RentalController::class, 'show']);
    Route::put('/rentals/{rental}/cancel', [RentalController::class, 'cancel']);
    Route::post('/rentals/{rental}/cancel-request', [RentalController::class, 'requestCancellation']);

    // [Anggota 2] Payments
    Route::post('/payments', [PaymentController::class, 'store']);

    // [Anggota 1] Ulasan & Rating Bintang (Wajib Memiliki Akun / Login)
    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy']);
});

// ===== Khusus admin =====
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'adminDashboard']);

    // [Anggota 1] CRUD kendaraan
    Route::get('/vehicles/summary', [VehicleController::class, 'adminSummary']);
    Route::get('/vehicles', [VehicleController::class, 'adminIndex']);
    Route::post('/vehicles', [VehicleController::class, 'store']);
    Route::put('/vehicles/{vehicle}/confirm-inspection', [VehicleController::class, 'confirmInspection']);
    Route::put('/vehicles/{vehicle}', [VehicleController::class, 'update']);
    Route::delete('/vehicles/{vehicle}', [VehicleController::class, 'destroy']);

    // [Anggota 1] CRUD kategori
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::put('/categories/{category}', [CategoryController::class, 'update']);
    Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

    // [Anggota 2] Verifikasi pembayaran
    Route::get('/payments', [PaymentController::class, 'index']);
    Route::put('/payments/{payment}/verify', [PaymentController::class, 'verify']);
    Route::put('/payments/{payment}/reject', [PaymentController::class, 'reject']);

    // Transaksi sewa & Serah terima armada (Handover) & Pembatalan
    Route::get('/rentals', [RentalController::class, 'adminIndex']);
    Route::put('/rentals/{rental}/handover', [RentalController::class, 'handover']);
    Route::put('/rentals/{rental}/cancellation-decision', [RentalController::class, 'reviewCancellation']);
    Route::put('/rentals/{rental}/force-cancel', [RentalController::class, 'adminCancel']);
    Route::post('/rentals/{rental}/complete-refund', [RentalController::class, 'completeRefund']);

    // Pengembalian armada (Returns) & Perhitungan Denda
    Route::get('/returns', [ReturnController::class, 'index']);
    Route::get('/returns/stats', [ReturnController::class, 'stats']);
    Route::post('/returns/calculate-fine', [ReturnController::class, 'calculatePreview']);
    Route::post('/returns', [ReturnController::class, 'store']);
});
