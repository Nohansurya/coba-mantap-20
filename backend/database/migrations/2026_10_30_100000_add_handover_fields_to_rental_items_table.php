<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Checklist serah terima per unit (rental_item).
     * handover_checklist berisi: fuel_level, body_condition, accessories_complete,
     * documents_complete, notes. Dibuat nullable karena unit yang belum diserahterimakan
     * (dan data lama) belum punya checklist.
     */
    public function up(): void
    {
        Schema::table('rental_items', function (Blueprint $table) {
            $table->timestamp('handed_over_at')->nullable()->after('status');
            $table->foreignId('handed_over_by')->nullable()->after('handed_over_at')
                ->constrained('users')->nullOnDelete();
            $table->json('handover_checklist')->nullable()->after('handed_over_by');
        });
    }

    public function down(): void
    {
        Schema::table('rental_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('handed_over_by');
            $table->dropColumn(['handed_over_at', 'handover_checklist']);
        });
    }
};