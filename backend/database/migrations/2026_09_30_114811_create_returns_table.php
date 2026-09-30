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
        Schema::create('returns', function (Blueprint $table) {
            $table->id();
            // unique: satu rental_item hanya punya satu catatan pengembalian (relasi 1:0..1)
            $table->foreignId('rental_item_id')->unique()->constrained('rental_items')->cascadeOnDelete();
            $table->date('return_date');
            $table->unsignedSmallInteger('late_days')->default(0);
            $table->decimal('fine_amount', 12, 2)->default(0);
            $table->text('damage_notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('returns');
    }
};
