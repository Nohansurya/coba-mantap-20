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
        Schema::table('vehicles', function (Blueprint $table) {
            // Index komposit untuk query katalog: filter status & pengurutan tarif harian
            $table->index(['status', 'daily_rate'], 'idx_vehicles_status_daily_rate');
        });

        Schema::table('reviews', function (Blueprint $table) {
            // Index komposit untuk kalkulasi rata-rata rating armada: withAvg('reviews', 'rating')
            $table->index(['vehicle_id', 'rating'], 'idx_reviews_vehicle_rating');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropIndex('idx_vehicles_status_daily_rate');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->dropIndex('idx_reviews_vehicle_rating');
        });
    }
};
