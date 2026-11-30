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
        $endDateTime = Carbon::today()->setTime(9, 0)->format('Y-m-d H:i:s');
        $startDateTime = Carbon::today()->subDays($days)->setTime(9, 0)->format('Y-m-d H:i:s');
        $endDate = Carbon::today()->toDateString();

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
                'start_date' => $startDateTime,
                'end_date' => $endDateTime,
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
        $this->assertDatabaseHas('vehicles', ['id' => $d['vehicles'][0], 'status' => 'inspection']);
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

    public function test_aturan_toleransi_15_menit_sewa_dibawah_24_jam_dan_opsi_2(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = User::factory()->create();
        $catId = DB::table('categories')->insertGetId([
            'name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $vShort = DB::table('vehicles')->insertGetId([
            'category_id' => $catId, 'name' => 'Avanza Short', 'license_plate' => 'DK 1010 SH',
            'daily_rate' => 300000, 'status' => 'rented', 'image_url' => 'https://example.test/a.jpg',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $vOdd = DB::table('vehicles')->insertGetId([
            'category_id' => $catId, 'name' => 'Brio Odd', 'license_plate' => 'DK 2020 OD',
            'daily_rate' => 250000, 'status' => 'rented', 'image_url' => 'https://example.test/b.jpg',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-DT-001', 'user_id' => $customer->id,
            'grand_total' => 800000, 'status' => 'active', 'created_at' => now(), 'updated_at' => now(),
        ]);

        // Item 1: sewa < 24 jam (day 0 09:00 -> day 0 15:00), total_days = 1 -> bebas denda s/d day +1 09:00
        $shortStart = Carbon::today()->setTime(9, 0);
        $shortItemId = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId, 'vehicle_id' => $vShort,
            'start_date' => $shortStart->format('Y-m-d H:i:s'),
            'end_date' => Carbon::today()->setTime(15, 0)->format('Y-m-d H:i:s'),
            'total_days' => 1, 'subtotal' => 300000, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        // Item 2: sewa > 24 jam ganjil (day 0 09:00 -> day +1 13:00 = 28 jam), dibulatkan 2 hari -> bebas denda s/d day +2 09:00 (Opsi 2)
        $oddItemId = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId, 'vehicle_id' => $vOdd,
            'start_date' => $shortStart->format('Y-m-d H:i:s'),
            'end_date' => Carbon::today()->addDay()->setTime(13, 0)->format('Y-m-d H:i:s'),
            'total_days' => 2, 'subtotal' => 500000, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        // < 24 jam kembali jam 16:30 hari yang sama -> belum lewat 24 jam -> bebas denda
        $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $shortItemId,
            'return_date' => Carbon::today()->toDateString(),
            'return_time' => '16:30',
        ])->assertOk()
            ->assertJsonPath('data.late_hours', 0)
            ->assertJsonPath('data.late_fine', 0);

        // < 24 jam kembali besok +15 menit (09:15) -> masih toleransi 15 menit -> bebas denda
        $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $shortItemId,
            'return_date' => Carbon::today()->addDay()->toDateString(),
            'return_time' => '09:15',
        ])->assertOk()
            ->assertJsonPath('data.within_grace_period', true)
            ->assertJsonPath('data.late_hours', 0)
            ->assertJsonPath('data.late_fine', 0);

        // < 24 jam kembali besok +16 menit (09:16) -> lewat toleransi -> dibulatkan 1 jam (10% * 300k = 30k)
        $res16m = $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $shortItemId,
            'return_date' => Carbon::today()->addDay()->toDateString(),
            'return_time' => '09:16',
        ])->assertOk()
            ->assertJsonPath('data.late_hours', 1);
        $this->assertEquals(30000, $res16m->json('data.late_fine'));

        // < 24 jam kembali besok +1 jam 5 menit (10:05) -> Opsi A -> 2 jam (60k)
        $res65m = $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $shortItemId,
            'return_date' => Carbon::today()->addDay()->toDateString(),
            'return_time' => '10:05',
        ])->assertOk()
            ->assertJsonPath('data.late_hours', 2);
        $this->assertEquals(60000, $res65m->json('data.late_fine'));

        // > 24 jam ganjil (Opsi 2): kembali day +1 pukul 22:30 (jam malam diizinkan & masih dalam 48 jam) -> Rp 0
        $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $oddItemId,
            'return_date' => Carbon::today()->addDay()->toDateString(),
            'return_time' => '22:30',
        ])->assertOk()
            ->assertJsonPath('data.late_hours', 0)
            ->assertJsonPath('data.late_fine', 0);

        // > 24 jam ganjil kembali day +2 pukul 16:00 (telat 7 jam -> Tier 2: 1 hari penuh = 250k)
        $resTier2 = $this->postJson('/api/admin/returns/calculate-fine', [
            'rental_item_id' => $oddItemId,
            'return_date' => Carbon::today()->addDays(2)->toDateString(),
            'return_time' => '16:00',
        ])->assertOk()
            ->assertJsonPath('data.late_hours', 7)
            ->assertJsonPath('data.late_days', 1);
        $this->assertEquals(250000, $resTier2->json('data.late_fine'));
    }

    public function test_konfirmasi_unit_pasca_pengembalian_dan_otomatis_aktif_setelah_24_jam(): void
    {
        $d = $this->createActiveRental(2);
        Sanctum::actingAs($d['admin']);

        // Kembalikan Unit 1 & Unit 2 -> keduanya berstatus 'inspection'
        foreach ($d['items'] as $itemId) {
            $this->postJson('/api/admin/returns', [
                'rental_item_id' => $itemId,
                'return_date' => $d['end_date'],
                'return_time' => '09:00',
                'confirm_payment' => true,
            ])->assertCreated();
        }

        $this->assertDatabaseHas('vehicles', ['id' => $d['vehicles'][0], 'status' => 'inspection']);
        $this->assertDatabaseHas('vehicles', ['id' => $d['vehicles'][1], 'status' => 'inspection']);

        // Admin konfirmasi Unit 1 langsung siap disewa -> status menjadi 'available'
        $this->putJson("/api/admin/vehicles/{$d['vehicles'][0]}/confirm-inspection", [
            'decision' => 'available',
        ])->assertOk()->assertJsonPath('data.status', 'available');
        $this->assertNull(DB::table('vehicles')->find($d['vehicles'][0])->ready_at);

        // Sebelum 24 jam, Unit 2 masih 'inspection' saat katalog diakses
        $this->travel(23)->hours();
        $this->getJson("/api/vehicles/{$d['vehicles'][1]}")->assertOk()->assertJsonPath('data.status', 'inspection');

        // Setelah > 24 jam tanpa konfirmasi admin, sistem otomatis mengubah Unit 2 ke 'available'
        $this->travel(2)->hours();
        $this->getJson("/api/vehicles/{$d['vehicles'][1]}")->assertOk()->assertJsonPath('data.status', 'available');
        $this->assertNull(DB::table('vehicles')->find($d['vehicles'][1])->ready_at);
    }

    public function test_unit_dikonfirmasi_perlu_perbaikan_tidak_otomatis_aktif_setelah_24_jam(): void
    {
        $d = $this->createActiveRental(1);
        Sanctum::actingAs($d['admin']);

        $this->postJson('/api/admin/returns', [
            'rental_item_id' => $d['items'][0],
            'return_date' => $d['end_date'],
            'return_time' => '09:00',
            'confirm_payment' => true,
        ])->assertCreated();

        $this->putJson("/api/admin/vehicles/{$d['vehicles'][0]}/confirm-inspection", [
            'decision' => 'maintenance',
        ])->assertOk()->assertJsonPath('data.status', 'maintenance');

        $this->travel(48)->hours();
        $this->getJson("/api/vehicles/{$d['vehicles'][0]}")->assertOk()->assertJsonPath('data.status', 'maintenance');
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
