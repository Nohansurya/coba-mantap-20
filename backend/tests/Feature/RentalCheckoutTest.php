<?php

namespace Tests\Feature;

use App\Models\Rental;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RentalCheckoutTest extends TestCase
{
    use RefreshDatabase;

    /** Buat kategori + kendaraan lewat query builder (tidak tergantung $fillable Model Anggota 1). */
    private function makeVehicle(float $rate = 350000, string $status = 'available', string $plate = 'DK 1234 AB'): int
    {
        $categoryId = DB::table('categories')->first()?->id
            ?? DB::table('categories')->insertGetId(['name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now()]);

        return DB::table('vehicles')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Toyota Avanza',
            'license_plate' => $plate,
            'daily_rate' => $rate,
            'status' => $status,
            'image_url' => 'https://example.test/avanza.jpg',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function day(int $offset, int $hour = 9, int $minute = 0): string
    {
        return Carbon::today()->addDays($offset)->setTime($hour, $minute)->format('Y-m-d H:i');
    }

    private function item(int $vehicleId, int $startOffset, int $endOffset, array $addons = [], int $startHour = 9, int $endHour = 9): array
    {
        return [
            'vehicle_id' => $vehicleId,
            'start_date' => $this->day($startOffset, $startHour),
            'end_date' => $this->day($endOffset, $endHour),
            'addons' => $addons,
        ];
    }

    public function test_checkout_butuh_login(): void
    {
        $this->postJson('/api/rentals', ['items' => []])->assertUnauthorized();
    }

    public function test_checkout_multi_item_menghitung_total_dan_addon_dengan_benar(): void
    {
        $avanza = $this->makeVehicle(350000, 'available', 'DK 1111 AA');
        $motor = $this->makeVehicle(100000, 'available', 'DK 2222 BB');
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/rentals', [
            'notes' => 'Jemput di bandara',
            'items' => [
                // 3 hari: 350.000 x 3 + driver 150.000 x 3 = 1.500.000
                $this->item($avanza, 5, 8, ['driver']),
                // 2 hari: 100.000 x 2 = 200.000
                $this->item($motor, 5, 7),
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonCount(2, 'items')
            ->assertJsonPath('items.0.total_days', 3)
            ->assertJsonPath('items.0.addons.0.addon_name', 'Jasa Driver Profesional');

        $this->assertEquals(1500000, (float) $response->json('items.0.subtotal'));
        $this->assertEquals(200000, (float) $response->json('items.1.subtotal'));
        $this->assertEquals(1700000, (float) $response->json('grand_total'));
        $this->assertMatchesRegularExpression('/^INV-\d{6}-001$/', $response->json('booking_code'));

        $this->assertDatabaseCount('rentals', 1);
        $this->assertDatabaseCount('rental_items', 2);
        $this->assertDatabaseCount('rental_addons', 1);
    }

    public function test_harga_addon_dari_client_diabaikan(): void
    {
        $avanza = $this->makeVehicle(350000);
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/rentals', [
            'items' => [$this->item($avanza, 5, 6) + ['price' => 1]],
        ])->assertCreated();

        $this->assertEquals(350000, (float) DB::table('rentals')->value('grand_total'));
    }

    public function test_checkout_tanggal_bentrok_ditolak_dan_transaksi_rollback(): void
    {
        $avanza = $this->makeVehicle(350000);
        $other = $this->makeVehicle(100000, 'available', 'DK 9999 ZZ');

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])->assertCreated();

        // User lain: item pertama bebas (motor), item kedua bentrok (avanza).
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/rentals', [
            'items' => [
                $this->item($other, 5, 8),
                $this->item($avanza, 7, 10),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items.1.vehicle_id']);

        // Rollback: tidak ada invoice / item sisa dari checkout yang gagal.
        $this->assertDatabaseCount('rentals', 1);
        $this->assertDatabaseCount('rental_items', 1);
    }

    public function test_booking_lama_yang_membungkus_rentang_baru_tetap_bentrok(): void
    {
        $avanza = $this->makeVehicle();
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 1, 10)]])->assertCreated();

        // Kasus yang lolos bila memakai whereBetween saja: rentang baru (3-5) ada DI DALAM rentang lama (1-10).
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 3, 5)]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.vehicle_id']);
    }

    public function test_tanggal_bersebelahan_wajib_jeda_buffer_24_jam(): void
    {
        $avanza = $this->makeVehicle();
        Sanctum::actingAs(User::factory()->create());

        // Booking 1: day+5 09:00 s/d day+8 09:00 (terblokir s/d day+9 09:00 karena buffer 24 jam)
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])->assertCreated();

        // Di dalam jeda 24 jam (day+8 12:00) ditolak
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 8, 10, [], 12, 12)]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.vehicle_id']);

        // Tepat setelah jeda 24 jam (day+9 09:00) diterima
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 9, 11)]])->assertCreated();

        // Sebelum booking 1 dengan selesai day+4 09:00 (jeda 24 jam s/d day+5 09:00) diterima
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 2, 4)]])->assertCreated();
    }

    public function test_sewa_kurang_dari_24_jam_dan_lebih_dari_24_jam_ganjil_dibulatkan_sesuai_aturan(): void
    {
        $avanza = $this->makeVehicle(300000, 'available', 'DK 3333 CC');
        $brio = $this->makeVehicle(250000, 'available', 'DK 4444 DD');
        Sanctum::actingAs(User::factory()->create());

        // < 24 jam (09:00 - 15:00 = 6 jam) -> tetap dibulatkan 1 hari (300.000)
        $resShort = $this->postJson('/api/rentals', [
            'items' => [$this->item($avanza, 5, 5, [], 9, 15)],
        ])->assertCreated();
        $resShort->assertJsonPath('items.0.total_days', 1);
        $this->assertEquals(300000, (float) $resShort->json('grand_total'));

        // > 24 jam ganjil (day+5 09:00 s/d day+6 13:00 = 28 jam) -> dibulatkan 2 hari (500.000)
        $resOdd = $this->postJson('/api/rentals', [
            'items' => [$this->item($brio, 5, 6, [], 9, 13)],
        ])->assertCreated();
        $resOdd->assertJsonPath('items.0.total_days', 2);
        $this->assertEquals(500000, (float) $resOdd->json('grand_total'));
    }

    public function test_validasi_jam_operasional_dan_same_day_minimal_2_jam(): void
    {
        $this->travelTo(Carbon::today()->setTime(10, 0));

        $avanza = $this->makeVehicle();
        Sanctum::actingAs(User::factory()->create());

        // Same-day < 2 jam dari 10:00 (misal 11:30) ditolak
        $this->postJson('/api/rentals', ['items' => [[
            'vehicle_id' => $avanza,
            'start_date' => Carbon::today()->setTime(11, 30)->format('Y-m-d H:i'),
            'end_date' => Carbon::today()->setTime(18, 0)->format('Y-m-d H:i'),
        ]]])->assertUnprocessable()->assertJsonValidationErrors(['items.0.start_date']);

        // Jam operasional di luar 07:00 - 21:00 ditolak
        $this->postJson('/api/rentals', ['items' => [
            $this->item($avanza, 3, 4, [], 6, 12),
        ]])->assertUnprocessable()->assertJsonValidationErrors(['items.0.start_date']);

        $this->postJson('/api/rentals', ['items' => [
            $this->item($avanza, 3, 4, [], 9, 22),
        ]])->assertUnprocessable()->assertJsonValidationErrors(['items.0.end_date']);

        // Same-day >= 2 jam (12:00 - 18:00 WITA) berhasil (dibulatkan 1 hari)
        $this->postJson('/api/rentals', ['items' => [[
            'vehicle_id' => $avanza,
            'start_date' => Carbon::today()->setTime(12, 0)->format('Y-m-d H:i'),
            'end_date' => Carbon::today()->setTime(18, 0)->format('Y-m-d H:i'),
        ]]])->assertCreated()->assertJsonPath('items.0.total_days', 1);
    }

    public function test_unit_yang_sama_dua_kali_dalam_satu_keranjang_bentrok(): void
    {
        $avanza = $this->makeVehicle();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/rentals', [
            'items' => [$this->item($avanza, 5, 8), $this->item($avanza, 6, 9)],
        ])->assertUnprocessable()->assertJsonValidationErrors(['items.1.vehicle_id']);

        $this->assertDatabaseCount('rentals', 0);
        $this->assertDatabaseCount('rental_items', 0);
    }

    public function test_kendaraan_maintenance_ditolak(): void
    {
        $avanza = $this->makeVehicle(350000, 'maintenance');
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.vehicle_id']);
    }

    public function test_validasi_input(): void
    {
        $avanza = $this->makeVehicle();
        Sanctum::actingAs(User::factory()->create());

        // keranjang kosong
        $this->postJson('/api/rentals', ['items' => []])->assertUnprocessable()->assertJsonValidationErrors(['items']);

        // tanggal lampau, end <= start, addon tidak dikenal, vehicle tidak ada
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, -2, 3)]])
            ->assertUnprocessable()->assertJsonValidationErrors(['items.0.start_date']);

        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 5)]])
            ->assertUnprocessable()->assertJsonValidationErrors(['items.0.end_date']);

        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 4)]])
            ->assertUnprocessable()->assertJsonValidationErrors(['items.0.end_date']);

        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 6, ['jetpack'])]])
            ->assertUnprocessable()->assertJsonValidationErrors(['items.0.addons.0']);

        $this->postJson('/api/rentals', ['items' => [$this->item(9999, 5, 6)]])
            ->assertUnprocessable()->assertJsonValidationErrors(['items.0.vehicle_id']);
    }

    public function test_riwayat_dan_detail_hanya_milik_sendiri_admin_boleh_semua(): void
    {
        $avanza = $this->makeVehicle();
        $budi = User::factory()->create();
        $siti = User::factory()->create();

        Sanctum::actingAs($budi);
        $rentalId = $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 6)]])->json('id');
        $this->getJson('/api/rentals')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/rentals/$rentalId")->assertOk()->assertJsonPath('id', $rentalId);

        Sanctum::actingAs($siti);
        $this->getJson('/api/rentals')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/rentals/$rentalId")->assertNotFound();

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson("/api/rentals/$rentalId")->assertOk();
    }

    public function test_cancel_hanya_pending_milik_sendiri_dan_melepas_jadwal(): void
    {
        $avanza = $this->makeVehicle();
        $budi = User::factory()->create();

        Sanctum::actingAs($budi);
        $rentalId = $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])->json('id');

        // orang lain tidak bisa membatalkan
        Sanctum::actingAs(User::factory()->create());
        $this->putJson("/api/rentals/$rentalId/cancel")->assertNotFound();

        // pemilik bisa membatalkan
        Sanctum::actingAs($budi);
        $this->putJson("/api/rentals/$rentalId/cancel")->assertOk()->assertJsonPath('status', 'cancelled');

        // sudah cancelled -> tidak bisa dibatalkan lagi
        $this->putJson("/api/rentals/$rentalId/cancel")->assertUnprocessable();

        // jadwal terlepas: tanggal yang sama bisa dipesan lagi
        $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])->assertCreated();
    }

    public function test_cancel_ditolak_bila_status_bukan_pending(): void
    {
        $avanza = $this->makeVehicle();
        Sanctum::actingAs($budi = User::factory()->create());
        $rentalId = $this->postJson('/api/rentals', ['items' => [$this->item($avanza, 5, 8)]])->json('id');

        DB::table('rentals')->where('id', $rentalId)->update(['status' => 'approved']);

        $this->putJson("/api/rentals/$rentalId/cancel")->assertUnprocessable();
    }

    public function test_endpoint_addons_publik(): void
    {
        $this->getJson('/api/addons')
            ->assertOk()
            ->assertJsonPath('dp_percent', 30)
            ->assertJsonFragment(['code' => 'driver', 'price_per_day' => 150000]);
    }

    public function test_dua_checkout_berurutan_menghasilkan_kode_booking_berurutan(): void
    {
        $v1 = $this->makeVehicle(350000, 'available', 'DK 5001 AA');
        $v2 = $this->makeVehicle(350000, 'available', 'DK 5002 BB');
        Sanctum::actingAs(User::factory()->create());

        $prefix = 'INV-'.now()->format('Ym').'-';

        $res1 = $this->postJson('/api/rentals', ['items' => [$this->item($v1, 2, 4)]])
            ->assertCreated();
        $res2 = $this->postJson('/api/rentals', ['items' => [$this->item($v2, 2, 4)]])
            ->assertCreated();

        $this->assertSame($prefix.'001', $res1->json('booking_code'));
        $this->assertSame($prefix.'002', $res2->json('booking_code'));
    }

    public function test_kode_booking_melewati_999_berurutan_ke_1000_dan_1001(): void
    {
        $v1 = $this->makeVehicle(350000, 'available', 'DK 5003 CC');
        $v2 = $this->makeVehicle(350000, 'available', 'DK 5004 DD');
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $prefix = 'INV-'.now()->format('Ym').'-';

        DB::table('rentals')->insert([
            'booking_code' => $prefix.'999',
            'user_id' => $user->id,
            'grand_total' => 350000,
            'status' => 'completed',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $res1000 = $this->postJson('/api/rentals', ['items' => [$this->item($v1, 2, 4)]])
            ->assertCreated();
        $res1001 = $this->postJson('/api/rentals', ['items' => [$this->item($v2, 2, 4)]])
            ->assertCreated();

        $this->assertSame($prefix.'1000', $res1000->json('booking_code'));
        $this->assertSame($prefix.'1001', $res1001->json('booking_code'));
    }

    public function test_retry_otomatis_saat_tabrakan_kode_booking_mengembalikan_201(): void
    {
        $v1 = $this->makeVehicle(350000, 'available', 'DK 5005 EE');
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $prefix = 'INV-'.now()->format('Ym').'-';
        $simulatedCollision = false;

        Rental::creating(function (Rental $rental) use (&$simulatedCollision, $user) {
            if (! $simulatedCollision) {
                $simulatedCollision = true;
                // Sisipkan baris dengan kode yang sama sebelum INSERT utama sehingga terjadi UniqueConstraintViolationException
                DB::table('rentals')->insert([
                    'booking_code' => $rental->booking_code,
                    'user_id' => $user->id,
                    'grand_total' => 0,
                    'status' => 'cancelled',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        try {
            $res = $this->postJson('/api/rentals', ['items' => [$this->item($v1, 2, 4)]])
                ->assertCreated();

            $this->assertTrue($simulatedCollision);
            $this->assertSame($prefix.'002', $res->json('booking_code'));
            $this->assertSame(1, Rental::count());
        } finally {
            Rental::flushEventListeners();
        }
    }
}
