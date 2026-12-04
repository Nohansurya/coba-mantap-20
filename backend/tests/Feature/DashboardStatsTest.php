<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\Review;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DashboardStatsTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(string $role = 'customer', string $email = 'customer@test.com'): User
    {
        return User::create([
            'name' => $role === 'admin' ? 'Admin Uji' : 'Pelanggan Uji',
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
            'phone' => '081246538295',
        ]);
    }

    public function test_public_stats_mengembalikan_jumlah_armada_dan_rating_aktual(): void
    {
        $cat = Category::create(['name' => 'MPV', 'slug' => 'mpv']);
        $v1 = Vehicle::create([
            'category_id' => $cat->id,
            'name' => 'Toyota Avanza',
            'license_plate' => 'DK 1111 AA',
            'daily_rate' => 350000,
            'status' => 'available',
            'image_url' => 'https://example.com/avanza.jpg',
        ]);
        Vehicle::create([
            'category_id' => $cat->id,
            'name' => 'Honda Brio',
            'license_plate' => 'DK 2222 BB',
            'daily_rate' => 275000,
            'status' => 'maintenance',
            'image_url' => 'https://example.com/brio.jpg',
        ]);

        // Sebelum ada ulasan, average_rating harus null
        $this->getJson('/api/public/stats')
            ->assertOk()
            ->assertJsonPath('data.total_vehicles', 2)
            ->assertJsonPath('data.available_vehicles', 1)
            ->assertJsonPath('data.total_reviews', 0)
            ->assertJsonPath('data.average_rating', null);

        $customer1 = $this->createUser('customer', 'c1@test.com');
        $customer2 = $this->createUser('customer', 'c2@test.com');

        Review::create(['user_id' => $customer1->id, 'vehicle_id' => $v1->id, 'rating' => 5, 'comment' => 'Mantap']);
        Review::create(['user_id' => $customer2->id, 'vehicle_id' => $v1->id, 'rating' => 4, 'comment' => 'Bagus']);

        $this->getJson('/api/public/stats')
            ->assertOk()
            ->assertJsonPath('data.total_reviews', 2)
            ->assertJsonPath('data.average_rating', 4.5);
    }

    public function test_admin_dashboard_ditolak_untuk_customer(): void
    {
        $customer = $this->createUser('customer');
        $this->actingAs($customer, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();
    }

    public function test_admin_dashboard_menghitung_antrean_pendapatan_bulanan_dan_transaksi_terbaru(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 6, 15, 10, 0, 0, config('app.timezone')));

        $admin = $this->createUser('admin', 'admin@test.com');
        $customer = $this->createUser('customer', 'cust@test.com');
        $cat = Category::create(['name' => 'SUV', 'slug' => 'suv']);
        $vehicle = Vehicle::create([
            'category_id' => $cat->id,
            'name' => 'Toyota Fortuner',
            'license_plate' => 'DK 7777 JD',
            'daily_rate' => 800000,
            'status' => 'inspection',
            'ready_at' => now()->addHours(12),
            'image_url' => 'https://example.com/fortuner.jpg',
        ]);

        // Rental bulan lalu (Mei 2026) - verified DP 500.000
        $prevRental = Rental::create([
            'booking_code' => 'INV-202605-0001',
            'user_id' => $customer->id,
            'grand_total' => 1000000,
            'status' => 'completed',
        ]);
        $prevPayment = Payment::create([
            'rental_id' => $prevRental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 500000,
            'status' => 'verified',
        ]);
        $prevPayment->forceFill(['created_at' => Carbon::create(2026, 5, 10, 10, 0, 0)])->save();

        // Rental bulan ini (Juni 2026) - siap serah terima, verified DP 300.000 + settlement 700.000 + fine 100.000
        $currRental = Rental::create([
            'booking_code' => 'INV-202606-0001',
            'user_id' => $customer->id,
            'grand_total' => 1000000,
            'status' => 'approved',
        ]);
        RentalItem::create([
            'rental_id' => $currRental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-06-16 09:00:00',
            'end_date' => '2026-06-18 09:00:00',
            'total_days' => 2,
            'subtotal' => 1000000,
            'status' => 'pending',
        ]);

        Payment::create([
            'rental_id' => $currRental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 300000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $currRental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'cash',
            'amount' => 700000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $currRental->id,
            'payment_type' => 'fine',
            'payment_method' => 'cash',
            'amount' => 100000,
            'status' => 'verified',
        ]);
        // Pembayaran pending (tidak masuk revenue, tapi masuk queue)
        Payment::create([
            'rental_id' => $currRental->id,
            'payment_type' => 'dp',
            'payment_method' => 'qris',
            'amount' => 200000,
            'status' => 'pending',
        ]);

        $res = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertOk();

        $res->assertJsonPath('data.queues.pending_payments', 1)
            ->assertJsonPath('data.queues.ready_handover', 1)
            ->assertJsonPath('data.queues.inspection_vehicles', 1)
            ->assertJsonPath('data.revenue.year', 2026)
            ->assertJsonPath('data.revenue.current_month_rental', 1000000)
            ->assertJsonPath('data.revenue.current_month_fine', 100000)
            ->assertJsonPath('data.revenue.current_month_total', 1100000)
            ->assertJsonPath('data.revenue.previous_month_total', 500000)
            ->assertJsonPath('data.revenue.growth_percent', 120)
            ->assertJsonCount(12, 'data.revenue.monthly')
            ->assertJsonCount(2, 'data.recent_rentals')
            ->assertJsonPath('data.recent_rentals.0.booking_code', 'INV-202606-0001');

        Carbon::setTestNow();
    }
}
