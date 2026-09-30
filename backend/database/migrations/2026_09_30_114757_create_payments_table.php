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
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rental_id')->constrained('rentals')->cascadeOnDelete();
            $table->enum('payment_type', ['dp', 'settlement', 'fine']);
            $table->enum('payment_method', ['transfer', 'qris', 'cash']);
            $table->decimal('amount', 12, 2);
            $table->string('payment_proof', 255)->nullable(); // kosong untuk pembayaran cash
            $table->enum('status', ['pending', 'verified', 'rejected'])->default('pending');
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reject_reason')->nullable(); // dipakai endpoint PUT /api/admin/payments/{id}/reject
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
