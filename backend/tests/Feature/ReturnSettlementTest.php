<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReturnSettlementTest extends TestCase
{
    use RefreshDatabase;

    private function createActiveRental(int $unitCount = 1): array
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $catId = DB::table('categories')->insertGetId([
            'name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now(),
        ]);

        $dailyRate = 300000;
        $days = 2;
        $subtotalPerUnit = $dailyRate * $days; // 600.000
        $grandTotal = $subtotalPerUnit * $unitCount;
        $dpAmount = round($grandTotal * 0.30, 2);

        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-RET-'.random_int(100, 999),
            'user_id' => $customer->id,
            'grand_total' => $grandTotal,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('payments')->insert([
            'rental_id' => $rentalId,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => $dpAmount,
            'status' => 'verified',
            'verified_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $items = [];
        $vehicles = [];
        $endDate = Carbon::today()->toDateString();
        $startDate = Carbon::today()->subDays($days)->toDateString();

        for ($i = 1; $i <= $unitCount; $i++) {
            $vehicleId = DB::table('vehicles')->insertGetId([
                'category_id' => $catId,
                'name' => "Avanza Unit {$i}",
                'license_plate' => "DK 900{$i} XX",
                'daily_rate' => $dailyRate,
                'status' => 'rented',
                'image_url' => 'https://example.test/car.jpg',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $vehicles[] = $vehicleId;

            $items[] = DB::table('rental_items')->insertGetId([
                'rental_id' => $rentalId,
                'vehicle_id' => $vehicleId,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'total_days' => $days,
                'subtotal' => $subtotalPerUnit,
                'status' => 'active',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return [
            'admin' => $admin,
            'rental_id' => $rentalId,
            'items' => $items,
            'vehicles' => $vehicles,
            'grand_total' => $grandTotal,
            'dp_amount' => $dpAmount,
            'end_date' => $endDate,
        ];
    }

    public function test_pengembalian_tunggal_wajib_mencatat_pelunasan_dan_denda_sekaligus(): void
    {
        $d = $this->createActiveRental(1); // grand_total = 600.000, DP = 180.000, sisa = 420.000
        Sanctum::actingAs($d['admin']);

        // Preview kalkulasi: telat 3 jam (3 * 10% * 300.000 = 90.000) + kerusakan 50.000 = 140.000
        $preview = $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $d['items'][0],
            'return_date' => $d['end_date'],
            'return_time' => '15:00',
            'late_hours' => 3,
            'damage_fine' => 50000,
        ])->assertOk();

        $preview->assertJsonPath('data.is_final_unit', true)
            ->assertJsonPath('data.collect_settlement', true);
        $this->assertEquals(600000, $preview->json('data.grand_total'));
        $this->assertEquals(180000, $preview->json('data.paid_principal'));
        $this->assertEquals(420000, $preview->json('data.remaining_rental_balance'));
        $this->assertEquals(420000, $preview->json('data.settlement_due'));
        $this->assertEquals(140000, $preview->json('data.total_fine'));
        $this->assertEquals(560000, $preview->json('data.total_payment_due'));

        // Ditolak bila confirm_payment = false
        $this->postJson('/api/admin/returns', [
            'rental_item_id' => $d['items'][0],
            'return_date' => $d['end_date'],
            'return_time' => '15:00',
            'late_hours' => 3,
            'damage_fine' => 50000,
            'payment_method' => 'qris',
            'confirm_payment' => false,
        ])->assertUnprocessable()->assertJsonValidationErrors(['confirm_payment']);

        // Proses pengembalian sah
        $res = $this->postJson('/api/admin/returns', [
            'rental_item_id' => $d['items'][0],
            'return_date' => $d['end_date'],
            'return_time' => '15:00',
            'late_hours' => 3,
            'damage_fine' => 50000,
            'payment_method' => 'qris',
            'confirm_payment' => true,
        ])->assertCreated();

        $res->assertJsonPath('data.is_rental_completed', true);
        $this->assertDatabaseHas('rentals', ['id' => $d['rental_id'], 'status' => 'completed']);
        $this->assertDatabaseHas('vehicles', ['id' => $d['vehicles'][0], 'status' => 'available']);
        $this->assertDatabaseHas('payments', [
            'rental_id' => $d['rental_id'],
            'payment_type' => 'settlement',
            'payment_method' => 'qris',
            'amount' => 420000,
            'status' => 'verified',
        ]);
        $this->assertDatabaseHas('payments', [
            'rental_id' => $d['rental_id'],
            'payment_type' => 'fine',
            'payment_method' => 'qris',
            'amount' => 140000,
            'status' => 'verified',
        ]);
    }

    public function test_pengembalian_parsial_menagih_pelunasan_saat_unit_terakhir_dan_denda_tidak_memotong_pokok(): void
    {
        $d = $this->createActiveRental(2); // grand_total = 1.200.000, DP = 360.000, sisa = 840.000
        Sanctum::actingAs($d['admin']);

        // Unit 1 kembali duluan dengan denda 100.000 (tanpa collect_settlement)
        $this->postJson('/api/admin/returns', [
            'rental_item_id' => $d['items'][0],
            'return_date' => $d['end_date'],
            'late_hours' => 0,
            'damage_fine' => 100000,
            'payment_method' => 'cash',
            'confirm_payment' => true,
        ])->assertCreated()->assertJsonPath('data.is_rental_completed', false);

        // Rental masih active dan belum ada settlement
        $this->assertDatabaseHas('rentals', ['id' => $d['rental_id'], 'status' => 'active']);
        $this->assertDatabaseMissing('payments', [
            'rental_id' => $d['rental_id'],
            'payment_type' => 'settlement',
        ]);

        // Preview Unit 2 (unit terakhir): denda 100.000 yang dibayar di Unit 1 TIDAK boleh mengurangi sisa pokok 840.000!
        $preview2 = $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $d['items'][1],
            'return_date' => $d['end_date'],
            'late_hours' => 0,
            'damage_fine' => 0,
        ])->assertOk();

        $preview2->assertJsonPath('data.is_final_unit', true);
        $this->assertEquals(360000, $preview2->json('data.paid_principal'));
        $this->assertEquals(840000, $preview2->json('data.remaining_rental_balance'));
        $this->assertEquals(840000, $preview2->json('data.settlement_due'));
        $this->assertEquals(840000, $preview2->json('data.total_payment_due'));

        // Unit 2 kembali -> settlement 840.000 tercatat & rental menjadi completed
        $this->postJson('/api/admin/returns', [
            'rental_item_id' => $d['items'][1],
            'return_date' => $d['end_date'],
            'late_hours' => 0,
            'damage_fine' => 0,
            'payment_method' => 'transfer',
            'confirm_payment' => true,
        ])->assertCreated()->assertJsonPath('data.is_rental_completed', true);

        $this->assertDatabaseHas('rentals', ['id' => $d['rental_id'], 'status' => 'completed']);
        $this->assertDatabaseHas('payments', [
            'rental_id' => $d['rental_id'],
            'payment_type' => 'settlement',
            'payment_method' => 'transfer',
            'amount' => 840000,
            'status' => 'verified',
        ]);
    }
}
