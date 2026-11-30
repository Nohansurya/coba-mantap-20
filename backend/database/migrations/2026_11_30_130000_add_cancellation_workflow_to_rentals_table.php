<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tambahkan alur pengajuan pembatalan oleh penyewa (dengan DP hangus & persetujuan admin)
     * serta pembatalan langsung oleh admin untuk transaksi tidak sah.
     */
    public function up(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->enum('cancellation_status', ['none', 'requested', 'approved', 'rejected', 'admin_cancelled'])
                ->default('none')
                ->after('status');
            $table->text('cancellation_reason')->nullable()->after('cancellation_status');
            $table->text('cancellation_admin_note')->nullable()->after('cancellation_reason');
            $table->timestamp('cancellation_requested_at')->nullable()->after('cancellation_admin_note');
            $table->foreignId('cancelled_by')->nullable()->after('cancellation_requested_at')
                ->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable()->after('cancelled_by');

            $table->index(['status', 'cancellation_status']);
        });
    }

    public function down(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->dropIndex(['status', 'cancellation_status']);
            $table->dropConstrainedForeignId('cancelled_by');
            $table->dropColumn([
                'cancellation_status',
                'cancellation_reason',
                'cancellation_admin_note',
                'cancellation_requested_at',
                'cancelled_at',
            ]);
        });
    }
};
