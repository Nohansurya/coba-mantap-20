<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\RentalController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes  (prefix otomatis: /api)
|--------------------------------------------------------------------------
| Susunan: publik -> login (auth:sanctum) -> admin (auth:sanctum + admin).
| Tiap anggota menambah route di blok miliknya supaya merge conflict minim.
*/

// ===== Publik =====
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/addons', [RentalController::class, 'addons']);

// [Anggota 1] Master data publik: categories, vehicles, booked-dates -> tambahkan di bawah ini


// ===== Harus login =====
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // [Anggota 2] Rentals
    Route::get('/rentals', [RentalController::class, 'index']);
    Route::post('/rentals', [RentalController::class, 'store']);
    Route::get('/rentals/{rental}', [RentalController::class, 'show']);
    Route::put('/rentals/{rental}/cancel', [RentalController::class, 'cancel']);

    // [Anggota 2] Payments
    Route::post('/payments', [PaymentController::class, 'store']);
});

// ===== Khusus admin =====
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    // [Anggota 1] CRUD kendaraan -> tambahkan di bawah ini


    // [Anggota 2] Verifikasi pembayaran
    Route::get('/payments', [PaymentController::class, 'index']);
    Route::put('/payments/{payment}/verify', [PaymentController::class, 'verify']);
    Route::put('/payments/{payment}/reject', [PaymentController::class, 'reject']);
});