<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HandoverTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{rental:int, items:int[], vehicles:int[]} rental 'approved' berisi 2 unit */
    private function makeApprovedRental(string $status = 'approved', ?int $startOffsetMinutes = -15): array
    {
        $customer = User::factory()->create();
        $categoryId = DB::table('categories')->first()?->id
            ?? DB::table('categories')->insertGetId(['name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now()]);

        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-TEST-'.random_int(100, 999), 'user_id' => $customer->id,
            'grand_total' => 1400000, 'status' => $status, 'created_at' => now(), 'updated_at' => now(),
        ]);

        $startAt = now()->addMinutes($startOffsetMinutes ?? -15);
        $endAt = $startAt->copy()->addDays(2);

        $vehicles = $items = [];
        foreach (['DK 1111 AA', 'DK 2222 BB'] as $plate) {
            $vehicles[] = $vehicleId = DB::table('vehicles')->insertGetId([
                'category_id' => $categoryId, 'name' => 'Unit '.$plate, 'license_plate' => $plate,
                'daily_rate' => 350000, 'status' => 'available', 'image_url' => 'https://example.test/x.jpg',
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $items[] = DB::table('rental_items')->insertGetId([
                'rental_id' => $rentalId, 'vehicle_id' => $vehicleId,
                'start_date' => $startAt->format('Y-m-d H:i:s'), 'end_date' => $endAt->format('Y-m-d H:i:s'),
                'total_days' => 2, 'subtotal' => 700000, 'status' => 'pending',
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        return ['rental' => $rentalId, 'items' => $items, 'vehicles' => $vehicles];
    }

    private function checklist(int $itemId, array $override = []): array
    {
        return [
            'rental_item_id' => $itemId,
            'checklist' => array_merge([
                'fuel_level' => 'full',
                'body_condition' => 'baik',
                'accessories_complete' => true,
                'documents_complete' => true,
                'notes' => null,
            ], $override),
        ];
    }

    private function asAdmin(): User
    {
        return tap(User::factory()->create(['role' => 'admin']), fn ($u) => Sanctum::actingAs($u));
    }

    public function test_handover_menyimpan_checklist_per_unit_dan_mengubah_status(): void
    {
        $d = $this->makeApprovedRental();
        $admin = $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0], ['fuel_level' => 'half', 'notes' => 'Helm 2 buah']),
            $this->checklist($d['items'][1], ['body_condition' => 'lecet', 'notes' => 'Lecet bemper']),
        ]])->assertOk()->assertJsonPath('data.status', 'active');

        $this->assertSame('active', DB::table('rentals')->find($d['rental'])->status);

        foreach ($d['items'] as $i => $itemId) {
            $row = DB::table('rental_items')->find($itemId);
            $this->assertSame('active', $row->status);
            $this->assertSame($admin->id, (int) $row->handed_over_by);
            $this->assertNotNull($row->handed_over_at);
        }

        $first = json_decode(DB::table('rental_items')->find($d['items'][0])->handover_checklist, true);
        $second = json_decode(DB::table('rental_items')->find($d['items'][1])->handover_checklist, true);
        $this->assertSame('half', $first['fuel_level']);
        $this->assertSame('Helm 2 buah', $first['notes']);
        $this->assertSame('lecet', $second['body_condition']);

        foreach ($d['vehicles'] as $vehicleId) {
            $this->assertSame('rented', DB::table('vehicles')->find($vehicleId)->status);
        }
    }

    public function test_handover_tanpa_checklist_ditolak_dan_tidak_mengubah_apa_pun(): void
    {
        $d = $this->makeApprovedRental();
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover")->assertUnprocessable()->assertJsonValidationErrors('items');

        $this->assertSame('approved', DB::table('rentals')->find($d['rental'])->status);
        $this->assertSame('available', DB::table('vehicles')->find($d['vehicles'][0])->status);
    }

    public function test_handover_ditolak_bila_status_bukan_approved(): void
    {
        $d = $this->makeApprovedRental('pending');
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]), $this->checklist($d['items'][1]),
        ]])->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_checklist_wajib_untuk_semua_unit_dan_rollback_penuh(): void
    {
        $d = $this->makeApprovedRental();
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]),
        ]])->assertUnprocessable()->assertJsonValidationErrors('items');

        // unit asing (bukan milik rental ini) juga ditolak
        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]), $this->checklist(999999),
        ]])->assertUnprocessable()->assertJsonValidationErrors('items');

        $this->assertSame('approved', DB::table('rentals')->find($d['rental'])->status);
        $this->assertSame('pending', DB::table('rental_items')->find($d['items'][0])->status);
        $this->assertNull(DB::table('rental_items')->find($d['items'][0])->handover_checklist);
    }

    public function test_nilai_checklist_divalidasi(): void
    {
        $d = $this->makeApprovedRental();
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0], ['fuel_level' => 'penuh-banget', 'body_condition' => 'oke']),
            $this->checklist($d['items'][1], ['notes' => str_repeat('x', 501)]),
        ]])->assertUnprocessable()->assertJsonValidationErrors([
            'items.0.checklist.fuel_level', 'items.0.checklist.body_condition', 'items.1.checklist.notes',
        ]);
    }

    public function test_handover_kedua_kali_ditolak(): void
    {
        $d = $this->makeApprovedRental();
        $this->asAdmin();
        $payload = ['items' => [$this->checklist($d['items'][0]), $this->checklist($d['items'][1])]];

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", $payload)->assertOk();
        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_handover_hanya_untuk_admin(): void
    {
        $d = $this->makeApprovedRental();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", [])->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create(['role' => 'customer']));
        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]), $this->checklist($d['items'][1]),
        ]])->assertForbidden();
    }

    public function test_handover_langsung_memperbarui_status_pada_katalog_kendaraan(): void
    {
        $d = $this->makeApprovedRental();
        $this->asAdmin();

        $beforeStatuses = collect($this->getJson('/api/vehicles')->assertOk()->json('data'))
            ->pluck('status')->unique()->all();
        $this->assertSame(['available'], $beforeStatuses);

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]), $this->checklist($d['items'][1]),
        ]])->assertOk();

        $statuses = collect($this->getJson('/api/vehicles')->assertOk()->json('data'))
            ->pluck('status')->unique()->all();
        $this->assertSame(['rented'], $statuses);
    }

    public function test_handover_ditolak_jika_belum_memasuki_waktu_mulai_sewa(): void
    {
        // Jadwal mulai masih 3 jam lagi di masa depan
        $d = $this->makeApprovedRental('approved', 180);
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]),
            $this->checklist($d['items'][1]),
        ]])->assertUnprocessable()->assertJsonValidationErrors('start_date');

        $this->assertSame('approved', DB::table('rentals')->find($d['rental'])->status);
        $this->assertSame('available', DB::table('vehicles')->find($d['vehicles'][0])->status);
    }

    public function test_handover_ditolak_jika_terdapat_ajuan_pembatalan_menunggu_admin(): void
    {
        $d = $this->makeApprovedRental('approved', -15);
        DB::table('rentals')->where('id', $d['rental'])->update([
            'cancellation_status' => 'requested',
            'cancellation_reason' => 'Kendala jadwal perjalanan keluarga',
        ]);
        $this->asAdmin();

        $this->putJson("/api/admin/rentals/{$d['rental']}/handover", ['items' => [
            $this->checklist($d['items'][0]),
            $this->checklist($d['items'][1]),
        ]])->assertUnprocessable()->assertJsonValidationErrors('cancellation_status');
    }
}
