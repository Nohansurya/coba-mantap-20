<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentVerifyGuardTest extends TestCase
{
    use RefreshDatabase;

    /** Invoice pending dengan DP pending milik customer. */
    private function pendingRentalWithDp(): array
    {
        $customer = User::factory()->create();
        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-TEST-001', 'user_id' => $customer->id, 'grand_total' => 1000000,
            'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $paymentId = DB::table('payments')->insertGetId([
            'rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer',
            'amount' => 300000, 'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);

        return [$customer, $rentalId, $paymentId];
    }

    public function test_verifikasi_dp_pada_invoice_yang_dibatalkan_ditolak(): void
    {
        [$customer, $rentalId, $paymentId] = $this->pendingRentalWithDp();

        // customer membatalkan invoice saat DP masih menunggu verifikasi
        Sanctum::actingAs($customer);
        $this->putJson("/api/rentals/{$rentalId}/cancel")->assertOk();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->putJson("/api/admin/payments/{$paymentId}/verify")
            ->assertUnprocessable()->assertJsonValidationErrors('status');

        $this->assertSame('pending', DB::table('payments')->find($paymentId)->status);
        $this->assertSame('cancelled', DB::table('rentals')->find($rentalId)->status);

        // admin masih bisa menolak pembayaran tersebut
        $this->putJson("/api/admin/payments/{$paymentId}/reject", ['reject_reason' => 'Invoice dibatalkan'])->assertOk();
        $this->assertSame('rejected', DB::table('payments')->find($paymentId)->status);
    }

    public function test_verifikasi_dp_normal_tetap_menyetujui_invoice(): void
    {
        [, $rentalId, $paymentId] = $this->pendingRentalWithDp();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->putJson("/api/admin/payments/{$paymentId}/verify")->assertOk();

        $this->assertSame('verified', DB::table('payments')->find($paymentId)->status);
        $this->assertSame('approved', DB::table('rentals')->find($rentalId)->status);
    }
}
