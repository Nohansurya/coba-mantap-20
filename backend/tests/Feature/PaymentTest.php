<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    /** Invoice 2 hari x Rp500.000 = Rp1.000.000 (DP 30% = Rp300.000) milik $user. */
    private function makeRental(User $user): int
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $vehicleId = DB::table('vehicles')->insertGetId([
            'category_id' => $categoryId, 'name' => 'Toyota Innova', 'license_plate' => 'DK 7777 CC',
            'daily_rate' => 500000, 'status' => 'available', 'image_url' => 'https://example.test/i.jpg',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        Sanctum::actingAs($user);

        return $this->postJson('/api/rentals', [
            'items' => [[
                'vehicle_id' => $vehicleId,
                'start_date' => Carbon::today()->addDays(5)->setTime(9, 0)->format('Y-m-d H:i'),
                'end_date' => Carbon::today()->addDays(7)->setTime(9, 0)->format('Y-m-d H:i'),
            ]],
        ])->assertCreated()->json('id');
    }

    /** multipart/form-data (ada file) => pakai post(), bukan postJson(). */
    private function pay(array $data, bool $withProof = true)
    {
        if ($withProof) {
            $data['payment_proof'] = UploadedFile::fake()->create('bukti.jpg', 100, 'image/jpeg');
        }

        return $this->post('/api/payments', $data, ['Accept' => 'application/json']);
    }

    public function test_dp_dihitung_server_30_persen_dan_bukti_tersimpan(): void
    {
        $rentalId = $this->makeRental(User::factory()->create());

        $response = $this->pay([
            'rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer',
            'amount' => 1, // coba manipulasi nominal dari client -> harus diabaikan
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('payment_type', 'dp');

        $this->assertEquals(300000, (float) $response->json('amount'));
        Storage::disk('public')->assertExists($response->json('payment_proof'));
        $this->assertNotNull($response->json('proof_url'));
    }

    public function test_bukti_wajib_kecuali_cash_dan_format_divalidasi(): void
    {
        $rentalId = $this->makeRental(User::factory()->create());

        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'], false)
            ->assertUnprocessable()->assertJsonValidationErrors(['payment_proof']);

        $this->post('/api/payments', [
            'rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer',
            'payment_proof' => UploadedFile::fake()->create('virus.exe', 10),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors(['payment_proof']);

        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'cash'], false)
            ->assertCreated()->assertJsonPath('payment_proof', null);
    }

    public function test_tidak_bisa_membayar_invoice_orang_lain(): void
    {
        $rentalId = $this->makeRental(User::factory()->create());

        Sanctum::actingAs(User::factory()->create());
        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'])
            ->assertUnprocessable()->assertJsonValidationErrors(['rental_id']);
    }

    public function test_dp_ganda_ditolak(): void
    {
        $rentalId = $this->makeRental(User::factory()->create());
        $payload = ['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'qris'];

        $this->pay($payload)->assertCreated();
        $this->pay($payload)->assertUnprocessable()->assertJsonValidationErrors(['payment_type']);
    }

    public function test_invoice_cancelled_tidak_bisa_dibayar(): void
    {
        $rentalId = $this->makeRental(User::factory()->create());
        $this->putJson("/api/rentals/$rentalId/cancel")->assertOk();

        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'])
            ->assertUnprocessable()->assertJsonValidationErrors(['rental_id']);
    }

    public function test_pelunasan_oleh_customer_ditolak_sebelum_pengembalian(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $rentalId = $this->makeRental($customer);

        // belum ada DP verified -> ditolak
        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'settlement', 'payment_method' => 'transfer'])
            ->assertUnprocessable()->assertJsonValidationErrors(['payment_type']);

        $dpId = $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'])->json('id');

        Sanctum::actingAs($admin);
        $this->putJson("/api/admin/payments/$dpId/verify")->assertOk()->assertJsonPath('status', 'verified');

        // Setelah DP terverifikasi (approved) maupun saat armada sedang dipakai (active),
        // customer tidak boleh melakukan pelunasan sendiri sebelum pengembalian di lokasi.
        Sanctum::actingAs($customer);
        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'settlement', 'payment_method' => 'transfer'])
            ->assertUnprocessable()->assertJsonValidationErrors(['payment_type']);

        DB::table('rentals')->where('id', $rentalId)->update(['status' => 'active']);
        $this->pay(['rental_id' => $rentalId, 'payment_type' => 'settlement', 'payment_method' => 'transfer'])
            ->assertUnprocessable()->assertJsonValidationErrors(['payment_type']);
    }

    public function test_admin_verifikasi_dp_menyetujui_invoice(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $rentalId = $this->makeRental($customer);
        $dpId = $this->pay(['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'])->json('id');

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/payments')->assertOk()->assertJsonCount(1, 'data');

        $this->putJson("/api/admin/payments/$dpId/verify")->assertOk();

        $this->assertDatabaseHas('payments', ['id' => $dpId, 'status' => 'verified', 'verified_by' => $admin->id]);
        $this->assertDatabaseHas('rentals', ['id' => $rentalId, 'status' => 'approved']);

        // sudah diproses -> tidak bisa diverifikasi lagi
        $this->putJson("/api/admin/payments/$dpId/verify")->assertUnprocessable();
        $this->getJson('/api/admin/payments')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_admin_tolak_pembayaran_wajib_alasan_dan_dp_bisa_diajukan_ulang(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $rentalId = $this->makeRental($customer);
        $payload = ['rental_id' => $rentalId, 'payment_type' => 'dp', 'payment_method' => 'transfer'];
        $dpId = $this->pay($payload)->json('id');

        Sanctum::actingAs($admin);
        $this->putJson("/api/admin/payments/$dpId/reject")->assertUnprocessable()->assertJsonValidationErrors(['reject_reason']);
        $this->putJson("/api/admin/payments/$dpId/reject", ['reject_reason' => 'Bukti buram'])
            ->assertOk()->assertJsonPath('status', 'rejected')->assertJsonPath('reject_reason', 'Bukti buram');
        $this->assertDatabaseHas('rentals', ['id' => $rentalId, 'status' => 'pending']);

        // DP yang ditolak tidak dihitung "aktif": customer boleh mengajukan lagi
        Sanctum::actingAs($customer);
        $this->pay($payload)->assertCreated();
    }

    public function test_endpoint_admin_hanya_untuk_admin(): void
    {
        $this->getJson('/api/admin/payments')->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/payments')->assertForbidden();
        $this->putJson('/api/admin/payments/1/verify')->assertForbidden();
    }
}
