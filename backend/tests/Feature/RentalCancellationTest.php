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

class RentalCancellationTest extends TestCase
{
    use RefreshDatabase;

    private function createApprovedBooking(string $dpStatus = 'verified'): array
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $slugSuffix = random_int(1000, 9999);
        $catId = DB::table('categories')->insertGetId([
            'name' => 'MPV', 'slug' => 'mpv-' . $slugSuffix, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $vehicleId = DB::table('vehicles')->insertGetId([
            'category_id' => $catId,
            'name' => 'Toyota Avanza',
            'license_plate' => 'DK ' . $slugSuffix . ' XX',
            'daily_rate' => 400000,
            'status' => 'available',
            'image_url' => 'https://example.test/avanza.jpg',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $startAt = Carbon::today()->addDays(3)->setTime(9, 0)->format('Y-m-d H:i:s');
        $endAt = Carbon::today()->addDays(5)->setTime(9, 0)->format('Y-m-d H:i:s');

        $rentalStatus = $dpStatus === 'verified' ? 'approved' : 'pending';
        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-CNL-'.random_int(100, 999),
            'user_id' => $customer->id,
            'grand_total' => 800000,
            'status' => $rentalStatus,
            'cancellation_status' => 'none',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('rental_items')->insert([
            'rental_id' => $rentalId,
            'vehicle_id' => $vehicleId,
            'start_date' => $startAt,
            'end_date' => $endAt,
            'total_days' => 2,
            'subtotal' => 800000,
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $paymentId = DB::table('payments')->insertGetId([
            'rental_id' => $rentalId,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 240000,
            'status' => $dpStatus,
            'verified_by' => $dpStatus === 'verified' ? $admin->id : null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return compact('customer', 'admin', 'catId', 'vehicleId', 'rentalId', 'paymentId', 'startAt', 'endAt');
    }

    public function test_penyewa_harus_mengajukan_pembatalan_dengan_rekening_bila_dp_verified_dan_minimal_h_minus_1(): void
    {
        $d = $this->createApprovedBooking('verified');
        Sanctum::actingAs($d['customer']);

        // Batal langsung ditolak karena sudah approved
        $this->putJson("/api/rentals/{$d['rentalId']}/cancel")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        // Pengajuan tanpa alasan kuat atau tanpa persetujuan ketentuan ditolak
        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Pendek',
            'accept_dp_forfeiture' => false,
        ])->assertUnprocessable()->assertJsonValidationErrors(['reason', 'accept_dp_forfeiture']);

        // Karena diajukan >= H-1 (3 hari sebelum serah terima), data rekening bank wajib diisi
        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Anggota keluarga mendadak masuk rumah sakit sehingga perjalanan ke Bali dibatalkan.',
            'accept_dp_forfeiture' => true,
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'refund_bank_name',
            'refund_account_number',
            'refund_account_holder',
        ]);

        // Pengajuan sah >= H-1 disertai rekening bank berhasil & mencatat potensi refund 50% DP (120.000)
        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Anggota keluarga mendadak masuk rumah sakit sehingga perjalanan ke Bali dibatalkan.',
            'accept_dp_forfeiture' => true,
            'refund_bank_name' => 'BCA',
            'refund_account_number' => '1234567890',
            'refund_account_holder' => 'Budi Santoso',
        ])->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.cancellation_status', 'requested')
            ->assertJsonPath('data.refund_eligible', true)
            ->assertJsonPath('data.dp_refund_status', 'none')
            ->assertJsonPath('data.refund_bank_name', 'BCA')
            ->assertJsonPath('data.refund_account_number', '1234567890')
            ->assertJsonPath('data.refund_account_holder', 'Budi Santoso');

        $this->assertDatabaseHas('rentals', [
            'id' => $d['rentalId'],
            'refund_eligible' => true,
            'dp_refund_amount' => 120000,
        ]);
    }

    public function test_admin_menolak_atau_menyetujui_ajuan_h_minus_1_lalu_selesaikan_transfer_refund_50_persen(): void
    {
        Storage::fake('public');

        $d = $this->createApprovedBooking('verified');
        Sanctum::actingAs($d['customer']);

        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Jadwal penerbangan diundur ke bulan depan karena cuaca buruk.',
            'accept_dp_forfeiture' => true,
            'refund_bank_name' => 'Mandiri',
            'refund_account_number' => '0987654321',
            'refund_account_holder' => 'Sari Dewi',
        ])->assertOk();

        // Admin menolak tanpa catatan -> 422
        Sanctum::actingAs($d['admin']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/cancellation-decision", [
            'decision' => 'reject',
            'admin_note' => 'no',
        ])->assertUnprocessable()->assertJsonValidationErrors(['admin_note']);

        // Admin menolak dengan alasan -> status rental tetap approved, cancellation_status rejected
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/cancellation-decision", [
            'decision' => 'reject',
            'admin_note' => 'Alasan kurang kuat dan unit sudah dikunci di pool.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.cancellation_status', 'rejected')
            ->assertJsonPath('data.dp_refund_status', 'none');

        // Penyewa mengajukan ulang saat masih >= H-1 (tepat 24 jam sebelum serah terima) -> tetap eligible
        $this->travelTo(Carbon::parse($d['startAt'])->subHours(24));
        Sanctum::actingAs($d['customer']);
        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Pembatalan darurat karena urusan keluarga mendesak disertai bukti tiket batal.',
            'accept_dp_forfeiture' => true,
            'refund_bank_name' => 'Mandiri',
            'refund_account_number' => '0987654321',
            'refund_account_holder' => 'Sari Dewi',
        ])->assertOk()->assertJsonPath('data.refund_eligible', true);

        // Pesanan yang sedang mengajukan batal tidak tampil di daftar Serah Terima Unit (?exclude_cancellation_requested=1)
        // dan tampil khusus di antrean Pembatalan & Refund (?cancellation_status=requested)
        Sanctum::actingAs($d['admin']);
        $this->getJson('/api/admin/rentals?status=approved&exclude_cancellation_requested=1')
            ->assertOk()
            ->assertJsonPath('total', 0)
            ->assertJsonPath('cancellation_requested_count', 1);

        $this->getJson('/api/admin/rentals?status=approved&cancellation_status=requested')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', $d['rentalId']);

        // Admin baru meninjau ketika sudah H-6 jam -> kelayakan refund tetap mengacu pada waktu pengajuan user (eligible!)
        $this->travelTo(Carbon::parse($d['startAt'])->subHours(6));
        Sanctum::actingAs($d['admin']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/cancellation-decision", [
            'decision' => 'approve',
        ])->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancellation_status', 'approved')
            ->assertJsonPath('data.refund_eligible', true)
            ->assertJsonPath('data.dp_refund_status', 'pending');

        $this->assertDatabaseHas('rentals', [
            'id' => $d['rentalId'],
            'dp_refund_status' => 'pending',
            'dp_refund_amount' => 120000,
        ]);

        // Filter admin ?dp_refund_status=pending & pending_refund_count menampilkan pesanan ini
        $this->getJson('/api/admin/rentals?dp_refund_status=pending')
            ->assertOk()
            ->assertJsonPath('pending_refund_count', 1)
            ->assertJsonPath('data.0.id', $d['rentalId']);

        // Jadwal armada sudah terlepas & bisa dipesan lagi oleh user lain (startAt = now + 6 jam >= lead time 2 jam)
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/rentals', [
            'items' => [[
                'vehicle_id' => $d['vehicleId'],
                'start_date' => substr($d['startAt'], 0, 16),
                'end_date' => substr($d['endAt'], 0, 16),
            ]],
        ])->assertCreated();

        // Tahap 2: Non-admin ditolak upload bukti refund (403)
        Sanctum::actingAs($d['customer']);
        $this->postJson("/api/admin/rentals/{$d['rentalId']}/complete-refund", [
            'refund_proof' => UploadedFile::fake()->create('bukti.jpg', 100, 'image/jpeg'),
        ])->assertForbidden();

        // Admin mengunggah bukti transfer refund 50% DP -> status menjadi 'refunded'
        Sanctum::actingAs($d['admin']);
        $response = $this->post("/api/admin/rentals/{$d['rentalId']}/complete-refund", [
            'refund_proof' => UploadedFile::fake()->create('bukti_refund.jpg', 120, 'image/jpeg'),
            'refund_note' => 'Sudah ditransfer 50% DP ke rekening Mandiri penyewa.',
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('data.dp_refund_status', 'refunded')
            ->assertJsonPath('data.dp_refund_note', 'Sudah ditransfer 50% DP ke rekening Mandiri penyewa.');

        $proofPath = $response->json('data.dp_refund_proof');
        $this->assertNotNull($proofPath);
        Storage::disk('public')->assertExists($proofPath);

        // Tidak boleh complete-refund dua kali setelah selesai
        $this->post("/api/admin/rentals/{$d['rentalId']}/complete-refund", [
            'refund_proof' => UploadedFile::fake()->create('bukti2.jpg', 100, 'image/jpeg'),
        ], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors(['dp_refund_status']);
    }

    public function test_pengajuan_batal_kurang_dari_24_jam_menyebabkan_dp_hangus_100_persen_saat_disetujui(): void
    {
        $d = $this->createApprovedBooking('verified');

        // User mengajukan pembatalan H-6 jam sebelum serah terima (< 24 jam)
        $this->travelTo(Carbon::parse($d['startAt'])->subHours(6));
        Sanctum::actingAs($d['customer']);

        // Rekening bank tidak wajib karena DP akan hangus 100%
        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Mendadak ada kendala transportasi sehingga tidak bisa mengambil unit pagi ini.',
            'accept_dp_forfeiture' => true,
        ])->assertOk()
            ->assertJsonPath('data.cancellation_status', 'requested')
            ->assertJsonPath('data.refund_eligible', false);

        // Admin menyetujui pembatalan -> status cancelled & dp_refund_status forfeited (0 refund)
        Sanctum::actingAs($d['admin']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/cancellation-decision", [
            'decision' => 'approve',
        ])->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancellation_status', 'approved')
            ->assertJsonPath('data.dp_refund_status', 'forfeited');

        $this->assertDatabaseHas('rentals', [
            'id' => $d['rentalId'],
            'dp_refund_status' => 'forfeited',
            'dp_refund_amount' => 0,
        ]);

        // DP verified tetap bertahan penuh (hangus)
        $this->assertDatabaseHas('payments', [
            'id' => $d['paymentId'],
            'status' => 'verified',
            'amount' => 240000,
        ]);
    }

    public function test_multi_unit_booking_menggunakan_jadwal_serah_terima_paling_awal_untuk_kelayakan_refund(): void
    {
        $d = $this->createApprovedBooking('verified');

        // Tambah unit ke-2 dengan jadwal lebih lambat (hari ke-6), unit ke-1 tetap hari ke-3
        $vehicle2Id = DB::table('vehicles')->insertGetId([
            'category_id' => $d['catId'],
            'name' => 'Honda Brio',
            'license_plate' => 'DK 7777 YY',
            'daily_rate' => 300000,
            'status' => 'available',
            'image_url' => 'https://example.test/brio.jpg',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('rental_items')->insert([
            'rental_id' => $d['rentalId'],
            'vehicle_id' => $vehicle2Id,
            'start_date' => Carbon::today()->addDays(6)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => Carbon::today()->addDays(7)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => 1,
            'subtotal' => 300000,
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Ajukan pada H-12 jam dari unit ke-1 (meski unit ke-2 masih > 3 hari lagi) -> harus tidak eligible (< 24h dari paling awal)
        $this->travelTo(Carbon::parse($d['startAt'])->subHours(12));
        Sanctum::actingAs($d['customer']);

        $this->postJson("/api/rentals/{$d['rentalId']}/cancel-request", [
            'reason' => 'Rombongan membatalkan agenda mendadak sebelum unit pertama diambil.',
            'accept_dp_forfeiture' => true,
        ])->assertOk()->assertJsonPath('data.refund_eligible', false);
    }

    public function test_admin_membatalkan_transaksi_tidak_sah_langsung_tanpa_refund_dp(): void
    {
        $d = $this->createApprovedBooking('pending');

        // Non-admin ditolak (403)
        Sanctum::actingAs($d['customer']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/force-cancel", [
            'reason' => 'Coba batalkan sendiri',
        ])->assertForbidden();

        // Admin membatalkan transaksi pending tidak sah -> cancelled, payment rejected, dp_refund_status none
        Sanctum::actingAs($d['admin']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/force-cancel", [
            'reason' => 'Transaksi tidak sah: bukti transfer terindikasi rekayasa.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancellation_status', 'admin_cancelled')
            ->assertJsonPath('data.dp_refund_status', 'none');

        $this->assertDatabaseHas('payments', [
            'id' => $d['paymentId'],
            'status' => 'rejected',
        ]);

        // Booking yang DP-nya sudah verified (>= H-1 sekalipun) jika dibatalkan paksa oleh admin -> 0% refund (forfeited)
        $verified = $this->createApprovedBooking('verified');
        Sanctum::actingAs($verified['admin']);
        $this->putJson("/api/admin/rentals/{$verified['rentalId']}/force-cancel", [
            'reason' => 'Indikasi pelanggaran verifikasi KTP / dokumen tidak sah.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancellation_status', 'admin_cancelled')
            ->assertJsonPath('data.refund_eligible', false)
            ->assertJsonPath('data.dp_refund_status', 'forfeited');

        $this->assertDatabaseHas('rentals', [
            'id' => $verified['rentalId'],
            'dp_refund_status' => 'forfeited',
            'dp_refund_amount' => 0,
        ]);

        // Transaksi yang sudah active (unit di jalan) tidak boleh dibatalkan langsung tanpa return fisik
        DB::table('rentals')->where('id', $d['rentalId'])->update(['status' => 'active']);
        $this->putJson("/api/admin/rentals/{$d['rentalId']}/force-cancel", [
            'reason' => 'Coba batalkan yang sedang jalan',
        ])->assertUnprocessable()->assertJsonValidationErrors(['status']);
    }
}
