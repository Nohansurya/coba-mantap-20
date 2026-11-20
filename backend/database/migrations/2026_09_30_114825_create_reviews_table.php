<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            // unique: satu rental_item hanya boleh diberi satu ulasan (relasi 1:0..1), nullable untuk ulasan umum user
            $table->foreignId('rental_item_id')->nullable()->unique()->constrained('rental_items')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users');
            $table->foreignId('vehicle_id')->constrained('vehicles');
            $table->unsignedTinyInteger('rating'); // 1-5, divalidasi di FormRequest
            $table->text('comment')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
