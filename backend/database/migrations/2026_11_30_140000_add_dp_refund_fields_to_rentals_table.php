<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tambahkan kolom pengelolaan refund 50% DP (Opsi B: 2 tahap) untuk
     * pengajuan pembatalan yang diajukan >= 24 jam sebelum serah terima,
     * serta status hangus ('forfeited') jika < 24 jam atau dibatalkan paksa admin.
     */
    public function up(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->boolean('refund_eligible')->default(false)->after('cancellation_requested_at');
            $table->enum('dp_refund_status', ['none', 'pending', 'refunded', 'forfeited'])
                ->default('none')
                ->after('refund_eligible');
            $table->decimal('dp_refund_amount', 12, 2)->default(0)->after('dp_refund_status');
            $table->string('refund_bank_name', 80)->nullable()->after('dp_refund_amount');
            $table->string('refund_account_number', 50)->nullable()->after('refund_bank_name');
            $table->string('refund_account_holder', 120)->nullable()->after('refund_account_number');
            $table->string('dp_refund_proof', 255)->nullable()->after('refund_account_holder');
            $table->text('dp_refund_note')->nullable()->after('dp_refund_proof');
            $table->foreignId('dp_refunded_by')->nullable()->after('dp_refund_note')
                ->constrained('users')->nullOnDelete();
            $table->timestamp('dp_refunded_at')->nullable()->after('dp_refunded_by');

            $table->index('dp_refund_status');
        });
    }

    public function down(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->dropIndex(['dp_refund_status']);
            $table->dropConstrainedForeignId('dp_refunded_by');
            $table->dropColumn([
                'refund_eligible',
                'dp_refund_status',
                'dp_refund_amount',
                'refund_bank_name',
                'refund_account_number',
                'refund_account_holder',
                'dp_refund_proof',
                'dp_refund_note',
                'dp_refunded_at',
            ]);
        });
    }
};
