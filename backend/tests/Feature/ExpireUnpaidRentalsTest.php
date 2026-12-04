<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExpireUnpaidRentalsTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(string $email = 'cust@example.com'): User
    {
        return User::create([
            'name' => 'Customer Test',
            'email' => $email,
            'password' => 'password123',
            'role' => 'customer',
            'phone' => '081234567890',
        ]);
    }

    private function createVehicle(string $plate = 'DK 4001 AA'): Vehicle
    {
        $category = Category::firstOrCreate(
            ['slug' => 'mpv'],
            ['name' => 'MPV', 'description' => 'Multi-Purpose Vehicle']
        );

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Toyota Avanza',
            'license_plate' => $plate,
            'daily_rate' => 300000,
            'status' => 'available',
            'image_url' => 'https://example.com/avanza.jpg',
        ]);
    }

    private function createRentalWithItem(
        User $user,
        Vehicle $vehicle,
        string $code,
        string $status,
        int $minutesAgo,
        ?string $startAt = null,
        ?string $endAt = null
    ): Rental {
        $start = $startAt ?? now('Asia/Makassar')->addDays(2)->setTime(9, 0)->format('Y-m-d H:i:s');
        $end = $endAt ?? now('Asia/Makassar')->addDays(4)->setTime(9, 0)->format('Y-m-d H:i:s');

        $rental = Rental::create([
            'booking_code' => $code,
            'user_id' => $user->id,
            'grand_total' => 600000,
            'status' => $status,
        ]);

        // Set created_at secara eksplisit (tidak masuk fillable)
        Rental::whereKey($rental->id)->update([
            'created_at' => now()->subMinutes($minutesAgo),
        ]);

        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => $start,
            'end_date' => $end,
            'total_days' => 2,
            'subtotal' => 600000,
            'status' => 'pending',
        ]);

        return $rental->fresh();
    }

    public function test_rental_pending_lewat_batas_tanpa_payment_dibatalkan_dan_jadwal_bebas_kembali(): void
    {
        $user = $this->createUser();
        $vehicle = $this->createVehicle('DK 4001 AA');

        $start = now('Asia/Makassar')->addDays(3)->setTime(9, 0);
        $end = now('Asia/Makassar')->addDays(5)->setTime(9, 0);

        $expiredRental = $this->createRentalWithItem(
            $user,
            $vehicle,
            'INV-202612-001',
            'pending',
            130,
            $start->format('Y-m-d H:i:s'),
            $end->format('Y-m-d H:i:s')
        );

        // Sebelum command: jadwal terblokir
        $this->getJson("/api/vehicles/{$vehicle->id}/booked-dates")
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->artisan('rentals:expire-unpaid')->assertExitCode(0);

        $expiredRental->refresh();
        $this->assertSame('cancelled', $expiredRental->status);
        $this->assertSame('Dibatalkan otomatis: DP tidak dibayar', $expiredRental->cancellation_reason);
        $this->assertNotNull($expiredRental->cancelled_at);

        // Sesudah command: jadwal bebas lagi dan bisa di-checkout ulang
        $this->getJson("/api/vehicles/{$vehicle->id}/booked-dates")
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($user)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $vehicle->id,
                        'start_date' => $start->format('Y-m-d H:i'),
                        'end_date' => $end->format('Y-m-d H:i'),
                    ],
                ],
            ])
            ->assertCreated();
    }

    public function test_rental_pending_dengan_payment_pending_approved_atau_belum_expired_tidak_dibatalkan(): void
    {
        $user = $this->createUser('cust2@example.com');
        $v1 = $this->createVehicle('DK 4002 AA');
        $v2 = $this->createVehicle('DK 4003 AA');
        $v3 = $this->createVehicle('DK 4004 AA');

        // 1. Pending lewat batas, tapi sudah upload bukti (payment pending)
        $withPendingPayment = $this->createRentalWithItem($user, $v1, 'INV-202612-011', 'pending', 180);
        Payment::create([
            'rental_id' => $withPendingPayment->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 180000,
            'payment_proof' => 'payment-proofs/sample.jpg',
            'status' => 'pending',
        ]);

        // 2. Approved dengan DP verified lewat batas
        $approved = $this->createRentalWithItem($user, $v2, 'INV-202612-012', 'approved', 200);
        Payment::create([
            'rental_id' => $approved->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 180000,
            'payment_proof' => 'payment-proofs/verified.jpg',
            'status' => 'verified',
        ]);

        // 3. Pending baru (< 120 menit) tanpa payment
        $freshPending = $this->createRentalWithItem($user, $v3, 'INV-202612-013', 'pending', 30);

        $this->artisan('rentals:expire-unpaid')->assertExitCode(0);

        $this->assertSame('pending', $withPendingPayment->fresh()->status);
        $this->assertSame('approved', $approved->fresh()->status);
        $this->assertSame('pending', $freshPending->fresh()->status);
    }

    public function test_validasi_batas_durasi_jarak_booking_dan_maksimal_pending_per_user(): void
    {
        $user = $this->createUser('cust3@example.com');
        $vehicle = $this->createVehicle('DK 4005 AA');

        $baseStart = now('Asia/Makassar')->addDays(2)->setTime(9, 0);

        // 1. Durasi > max_days (30 hari) -> 422
        $this->actingAs($user)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $vehicle->id,
                        'start_date' => $baseStart->format('Y-m-d H:i'),
                        'end_date' => $baseStart->copy()->addDays(31)->format('Y-m-d H:i'),
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.end_date']);

        // 2. Start date > max_advance_days (365 hari) -> 422
        $tooFar = now('Asia/Makassar')->addDays(366)->setTime(9, 0);
        $this->actingAs($user)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $vehicle->id,
                        'start_date' => $tooFar->format('Y-m-d H:i'),
                        'end_date' => $tooFar->copy()->addDay()->format('Y-m-d H:i'),
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.start_date']);

        // 3. Checkout normal berhasil (201)
        $this->actingAs($user)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $vehicle->id,
                        'start_date' => $baseStart->format('Y-m-d H:i'),
                        'end_date' => $baseStart->copy()->addDay()->format('Y-m-d H:i'),
                    ],
                ],
            ])
            ->assertCreated();

        // Buat 2 pending tambahan (total 3 = max_pending_per_user)
        $this->createRentalWithItem($user, $this->createVehicle('DK 4006 AA'), 'INV-202612-021', 'pending', 10);
        $this->createRentalWithItem($user, $this->createVehicle('DK 4007 AA'), 'INV-202612-022', 'pending', 10);

        // 4. Checkout ke-4 saat sudah 3 pending -> 422
        $otherVehicle = $this->createVehicle('DK 4008 AA');
        $this->actingAs($user)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $otherVehicle->id,
                        'start_date' => $baseStart->format('Y-m-d H:i'),
                        'end_date' => $baseStart->copy()->addDay()->format('Y-m-d H:i'),
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items']);
    }
}
