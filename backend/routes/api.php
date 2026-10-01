<?php

use App\Http\Controllers\Api\AuthController;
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

// [Anggota 1] Master data publik: categories, vehicles, booked-dates -> tambahkan di bawah ini


// ===== Harus login =====
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // [Anggota 2] Rentals & Payments -> ditambahkan di PR berikutnya
});

// ===== Khusus admin =====
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    // [Anggota 1] CRUD kendaraan -> tambahkan di bawah ini
    // [Anggota 2] Verifikasi pembayaran -> ditambahkan di PR berikutnya
});