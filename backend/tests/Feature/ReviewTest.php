<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\Review;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    private function makeVehicle(): Vehicle
    {
        $category = Category::create([
            'name' => 'SUV',
            'slug' => 'suv',
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Honda CR-V',
            'license_plate' => 'DK 9999 CR',
            'daily_rate' => 750000,
            'status' => 'available',
            'image_url' => 'https://example.test/crv.jpg',
        ]);
    }

    public function test_tamu_tanpa_akun_tidak_bisa_memberikan_ulasan(): void
    {
        $vehicle = $this->makeVehicle();

        $response = $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 5,
            'comment' => 'Mobil bersih dan nyaman',
        ]);

        $response->assertUnauthorized();
    }

    public function test_user_dengan_akun_bisa_memberikan_ulasan_kendaraan(): void
    {
        $vehicle = $this->makeVehicle();
        $user = User::factory()->create(['name' => 'Putu Pratama']);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 5,
            'comment' => 'Pelayanan luar biasa, mobil prima untuk keliling Bali!',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.vehicle_id', $vehicle->id)
            ->assertJsonPath('data.user_name', 'Putu Pratama')
            ->assertJsonPath('data.rating', 5)
            ->assertJsonPath('data.comment', 'Pelayanan luar biasa, mobil prima untuk keliling Bali!');

        $this->assertDatabaseHas('reviews', [
            'vehicle_id' => $vehicle->id,
            'user_id' => $user->id,
            'rating' => 5,
        ]);

        // Cek bahwa detail kendaraan kini memiliki rating rata-rata 5.0 dan ulasan
        $detail = $this->getJson("/api/vehicles/{$vehicle->id}");
        $detail->assertOk()
            ->assertJsonPath('data.average_rating', 5)
            ->assertJsonPath('data.reviews_count', 1);
    }

    public function test_rating_wajib_angka_antara_1_sampai_5(): void
    {
        $vehicle = $this->makeVehicle();
        $user = User::factory()->create();

        Sanctum::actingAs($user);

        // Rating di atas 5
        $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 6,
        ])->assertUnprocessable()->assertJsonValidationErrors(['rating']);

        // Rating di bawah 1
        $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 0,
        ])->assertUnprocessable()->assertJsonValidationErrors(['rating']);
    }

    public function test_user_dapat_memperbarui_ulasan_yang_sudah_dibuat(): void
    {
        $vehicle = $this->makeVehicle();
        $user = User::factory()->create();

        Sanctum::actingAs($user);

        // Kirim ulasan awal
        $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 3,
            'comment' => 'Cukup memuaskan',
        ])->assertCreated();

        // Update ulasan
        $response = $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rating' => 5,
            'comment' => 'Setelah dipakai jauh ternyata sangat nyaman dan hemat bensin!',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.rating', 5);

        // Pastikan hanya ada 1 ulasan di database
        $this->assertEquals(1, Review::where('user_id', $user->id)->count());
        $this->assertEquals(5, Review::where('user_id', $user->id)->first()->rating);
    }

    public function test_ulasan_bisa_dihubungkan_dengan_rental_item_terverifikasi(): void
    {
        $vehicle = $this->makeVehicle();
        $user = User::factory()->create();

        $rental = Rental::create([
            'booking_code' => 'INV-202611-999',
            'user_id' => $user->id,
            'grand_total' => 750000,
            'status' => 'completed',
        ]);

        $item = RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-11-01',
            'end_date' => '2026-11-02',
            'total_days' => 1,
            'subtotal' => 750000,
            'status' => 'returned',
        ]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/reviews', [
            'vehicle_id' => $vehicle->id,
            'rental_item_id' => $item->id,
            'rating' => 5,
            'comment' => 'Booking sangat lancar dan unit terawat.',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.rental_item_id', $item->id);

        $this->assertDatabaseHas('reviews', [
            'rental_item_id' => $item->id,
            'rating' => 5,
        ]);
    }

    public function test_user_hanya_dapat_menghapus_ulasan_miliknya_sendiri(): void
    {
        $vehicle = $this->makeVehicle();
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $review = Review::create([
            'vehicle_id' => $vehicle->id,
            'user_id' => $userA->id,
            'rating' => 5,
            'comment' => 'Ulasan User A',
        ]);

        // User B coba menghapus ulasan User A -> 403
        Sanctum::actingAs($userB);
        $this->deleteJson("/api/reviews/{$review->id}")->assertForbidden();

        // User A menghapus ulasannya sendiri -> 200
        Sanctum::actingAs($userA);
        $this->deleteJson("/api/reviews/{$review->id}")->assertOk();

        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
    }

    public function test_daftar_ulasan_kendaraan_dapat_diakses_publik(): void
    {
        $vehicle = $this->makeVehicle();
        $user = User::factory()->create(['name' => 'Wayan']);

        Review::create([
            'vehicle_id' => $vehicle->id,
            'user_id' => $user->id,
            'rating' => 5,
            'comment' => 'Armada terbaik!',
        ]);

        // Akses tanpa login
        $response = $this->getJson("/api/vehicles/{$vehicle->id}/reviews");
        $response->assertOk()
            ->assertJsonPath('data.0.rating', 5)
            ->assertJsonPath('data.0.comment', 'Armada terbaik!')
            ->assertJsonPath('data.0.user_name', 'Wayan');
    }
}
