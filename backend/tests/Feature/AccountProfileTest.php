<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\Review;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountProfileTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(array $overrides = []): User
    {
        return User::create(array_merge([
            'name' => 'I Made Budi',
            'email' => 'budi@test.com',
            'password' => Hash::make('password123'),
            'role' => 'customer',
            'phone' => '081246538295',
            'id_card_number' => null,
        ], $overrides));
    }

    public function test_user_dapat_melihat_profil_dan_ringkasan_aktivitas(): void
    {
        $user = $this->createUser();
        Rental::create([
            'booking_code' => 'INV-202612-001',
            'user_id' => $user->id,
            'grand_total' => 500000,
            'status' => 'completed',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/me/profile')
            ->assertOk()
            ->assertJsonPath('user.email', 'budi@test.com')
            ->assertJsonPath('stats.total_rentals', 1)
            ->assertJsonPath('stats.completed_rentals', 1)
            ->assertJsonPath('stats.can_delete_account', true);
    }

    public function test_update_profil_mengubah_nama_hp_dan_mengunci_nik_setelah_diisi_sekali(): void
    {
        $user = $this->createUser(['id_card_number' => null]);

        // 1. Pertama kali isi NIK + ubah nama & HP (email yang dikirim harus diabaikan)
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/me', [
                'name' => 'I Made Budi Updated',
                'phone' => '081999888777',
                'email' => 'hacker@test.com',
                'id_card_number' => '5103011234560001',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'I Made Budi Updated')
            ->assertJsonPath('user.phone', '081999888777')
            ->assertJsonPath('user.email', 'budi@test.com')
            ->assertJsonPath('user.id_card_number', '5103011234560001');

        // 2. Mencoba mengubah NIK lagi harus ditolak (422)
        $this->actingAs($user->fresh(), 'sanctum')
            ->putJson('/api/me', [
                'name' => 'I Made Budi Updated',
                'phone' => '081999888777',
                'id_card_number' => '5103019999999999',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['id_card_number']);

        // 3. Mengubah nama/HP tanpa mengubah NIK tetap berhasil
        $this->actingAs($user->fresh(), 'sanctum')
            ->putJson('/api/me', [
                'name' => 'I Made Budi Final',
                'phone' => '081234000111',
                'id_card_number' => '5103011234560001',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'I Made Budi Final')
            ->assertJsonPath('user.id_card_number', '5103011234560001');
    }

    public function test_hapus_akun_ditolak_jika_password_salah_atau_masih_ada_sewa_aktif_atau_admin(): void
    {
        $customer = $this->createUser();
        $admin = $this->createUser(['email' => 'admin@test.com', 'role' => 'admin']);

        // Password salah
        $this->actingAs($customer, 'sanctum')
            ->deleteJson('/api/me', ['password' => 'salah123'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        // Admin tidak bisa hapus akun sendiri
        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/me', ['password' => 'password123'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['account']);

        // Customer punya pesanan aktif
        Rental::create([
            'booking_code' => 'INV-202612-002',
            'user_id' => $customer->id,
            'grand_total' => 700000,
            'status' => 'active',
        ]);

        $this->actingAs($customer, 'sanctum')
            ->deleteJson('/api/me', ['password' => 'password123'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['account']);

        $this->assertDatabaseHas('users', ['id' => $customer->id, 'deleted_at' => null]);
    }

    public function test_hapus_akun_soft_delete_menjaga_relasi_transaksi_dan_ulasan_dan_memblokir_login(): void
    {
        $customer = $this->createUser();
        $admin = $this->createUser(['email' => 'admin2@test.com', 'role' => 'admin']);
        $cat = Category::create(['name' => 'MPV', 'slug' => 'mpv']);
        $vehicle = Vehicle::create([
            'category_id' => $cat->id,
            'name' => 'Toyota Avanza',
            'license_plate' => 'DK 1234 JD',
            'daily_rate' => 350000,
            'status' => 'available',
            'image_url' => 'https://example.com/avanza.jpg',
        ]);

        $rental = Rental::create([
            'booking_code' => 'INV-202612-003',
            'user_id' => $customer->id,
            'grand_total' => 350000,
            'status' => 'completed',
        ]);
        $item = RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-12-01 09:00:00',
            'end_date' => '2026-12-02 09:00:00',
            'total_days' => 1,
            'subtotal' => 350000,
            'status' => 'returned',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 105000,
            'status' => 'verified',
            'verified_by' => $admin->id,
        ]);
        Review::create([
            'rental_item_id' => $item->id,
            'user_id' => $customer->id,
            'vehicle_id' => $vehicle->id,
            'rating' => 5,
            'comment' => 'Mantap!',
        ]);

        // Buat token Sanctum untuk memverifikasi token dicabut saat hapus akun
        $customer->createToken('api');
        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->actingAs($customer, 'sanctum')
            ->deleteJson('/api/me', ['password' => 'password123'])
            ->assertOk();

        // Soft deleted: baris tetap ada di DB, tapi deleted_at terisi
        $this->assertSoftDeleted('users', ['id' => $customer->id]);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Login ulang harus gagal (401)
        $this->postJson('/api/login', [
            'email' => 'budi@test.com',
            'password' => 'password123',
        ])->assertStatus(401);

        // Relasi rental, payment, & review masih utuh dan bisa membaca nama user (withTrashed)
        $rentalFresh = Rental::with('user')->findOrFail($rental->id);
        $this->assertSame('I Made Budi', $rentalFresh->user->name);

        $reviewFresh = Review::with('user')->where('vehicle_id', $vehicle->id)->firstOrFail();
        $this->assertSame('I Made Budi', $reviewFresh->user->name);

        // Admin dashboard, pencarian rentals, payments, dan katalog ulasan tetap berjalan tanpa error
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/rentals?q=Budi')
            ->assertOk()
            ->assertJsonPath('data.0.user.name', 'I Made Budi');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/payments?status=all&q=Budi')
            ->assertOk()
            ->assertJsonPath('data.0.rental.user.name', 'I Made Budi');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.recent_rentals.0.user.name', 'I Made Budi');

        $this->getJson("/api/vehicles/{$vehicle->id}")
            ->assertOk()
            ->assertJsonPath('data.reviews.0.user_name', 'I Made Budi');

        $this->getJson("/api/vehicles/{$vehicle->id}/reviews")
            ->assertOk()
            ->assertJsonPath('data.0.user_name', 'I Made Budi');

        // Registrasi ulang memakai email yang sudah di-soft-delete ditolak rapi (422, bukan 500)
        $this->postJson('/api/register', [
            'name' => 'Budi Baru',
            'email' => 'budi@test.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'phone' => '081200000000',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }
}
