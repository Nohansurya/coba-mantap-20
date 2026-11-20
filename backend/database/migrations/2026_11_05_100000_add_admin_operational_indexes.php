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
        Schema::table('rentals', function (Blueprint $table) {
            $table->index(['status', 'id'], 'idx_rentals_status_id');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->index(['status', 'id'], 'idx_payments_status_id');
        });

        Schema::table('rental_items', function (Blueprint $table) {
            $table->index(['status', 'rental_id'], 'idx_rental_items_status_rental');
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->index('return_date', 'idx_returns_return_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->dropIndex('idx_rentals_status_id');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex('idx_payments_status_id');
        });

        Schema::table('rental_items', function (Blueprint $table) {
            $table->dropIndex('idx_rental_items_status_rental');
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->dropIndex('idx_returns_return_date');
        });
    }
};
