<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\Review;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VehicleSoftDeleteTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(string $role = 'customer', string $email = 'user@example.com'): User
    {
        return User::create([
            'name' => ucfirst($role),
            'email' => $email,
            'password' => 'password123',
            'role' => $role,
            'phone' => '081234567890',
        ]);
    }

    private function createCategory(): Category
    {
        return Category::create([
            'name' => 'MPV',
            'slug' => 'mpv',
            'description' => 'Multi-Purpose Vehicle',
        ]);
    }

    private function createVehicle(Category $category, string $plate = 'DK 1001 AA'): Vehicle
    {
        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Toyota Avanza',
            'license_plate' => $plate,
            'daily_rate' => 300000,
            'status' => 'available',
            'image_url' => 'https://example.com/avanza.jpg',
        ]);
    }

    public function test_hapus_kendaraan_dengan_riwayat_returned_dan_ulasan_berhasil_soft_delete(): void
    {
        $admin = $this->createUser('admin', 'admin@example.com');
        $customer = $this->createUser('customer', 'cust@example.com');
        $category = $this->createCategory();
        $vehicle = $this->createVehicle($category);

        $rental = Rental::create([
            'booking_code' => 'INV-202612-001',
            'user_id' => $customer->id,
            'grand_total' => 600000,
            'status' => 'completed',
        ]);

        $rentalItem = RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-11-01 09:00:00',
            'end_date' => '2026-11-03 09:00:00',
            'total_days' => 2,
            'subtotal' => 600000,
            'status' => 'returned',
        ]);

        $review = Review::create([
            'rental_item_id' => $rentalItem->id,
            'user_id' => $customer->id,
            'vehicle_id' => $vehicle->id,
            'rating' => 5,
            'comment' => 'Unit sangat nyaman.',
        ]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/vehicles/{$vehicle->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Kendaraan berhasil dihapus.');

        $this->assertSoftDeleted('vehicles', ['id' => $vehicle->id]);

        // Hilang dari katalog publik, adminIndex, adminSummary, dan show 404
        $this->getJson('/api/vehicles')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson("/api/vehicles/{$vehicle->id}")
            ->assertNotFound();

        $this->actingAs($admin)
            ->getJson('/api/admin/vehicles')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($admin)
            ->getJson('/api/admin/vehicles/summary')
            ->assertOk()
            ->assertJsonPath('data.total', 0);

        // Invoice lama dan ulasan lama tetap menampilkan data kendaraan
        $this->actingAs($customer)
            ->getJson("/api/rentals/{$rental->id}")
            ->assertOk()
            ->assertJsonPath('items.0.vehicle.id', $vehicle->id)
            ->assertJsonPath('items.0.vehicle.name', 'Toyota Avanza')
            ->assertJsonPath('items.0.vehicle.license_plate', 'DK 1001 AA');

        $this->assertNotNull($review->fresh()->vehicle);
        $this->assertSame('Toyota Avanza', $review->fresh()->vehicle->name);
    }

    public function test_hapus_kendaraan_dengan_item_active_atau_pending_ditolak_422(): void
    {
        $admin = $this->createUser('admin', 'admin@example.com');
        $customer = $this->createUser('customer', 'cust@example.com');
        $category = $this->createCategory();

        foreach (['pending', 'active'] as $idx => $itemStatus) {
            $vehicle = $this->createVehicle($category, "DK 200{$idx} BB");

            $rental = Rental::create([
                'booking_code' => "INV-202612-10{$idx}",
                'user_id' => $customer->id,
                'grand_total' => 300000,
                'status' => $itemStatus === 'pending' ? 'pending' : 'ongoing',
            ]);

            RentalItem::create([
                'rental_id' => $rental->id,
                'vehicle_id' => $vehicle->id,
                'start_date' => '2026-12-10 09:00:00',
                'end_date' => '2026-12-11 09:00:00',
                'total_days' => 1,
                'subtotal' => 300000,
                'status' => $itemStatus,
            ]);

            $this->actingAs($admin)
                ->deleteJson("/api/admin/vehicles/{$vehicle->id}")
                ->assertStatus(422);

            $this->assertNotSoftDeleted('vehicles', ['id' => $vehicle->id]);
        }
    }

    public function test_checkout_dan_ulasan_ke_kendaraan_terhapus_ditolak_422(): void
    {
        $customer = $this->createUser('customer', 'cust@example.com');
        $category = $this->createCategory();
        $vehicle = $this->createVehicle($category, 'DK 3003 CC');
        $vehicle->delete();

        $start = now('Asia/Makassar')->addDays(2)->setTime(9, 0)->format('Y-m-d H:i');
        $end = now('Asia/Makassar')->addDays(3)->setTime(9, 0)->format('Y-m-d H:i');

        $this->actingAs($customer)
            ->postJson('/api/rentals', [
                'items' => [
                    [
                        'vehicle_id' => $vehicle->id,
                        'start_date' => $start,
                        'end_date' => $end,
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.vehicle_id']);

        $this->actingAs($customer)
            ->postJson('/api/reviews', [
                'vehicle_id' => $vehicle->id,
                'rating' => 5,
                'comment' => 'Seharusnya ditolak.',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['vehicle_id']);
    }
}
