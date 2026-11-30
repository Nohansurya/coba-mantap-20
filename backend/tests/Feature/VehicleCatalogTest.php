<?php

namespace Tests\Feature;

use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class VehicleCatalogTest extends TestCase
{
    use RefreshDatabase;

    private int $seq = 0;

    // ------------------------------------------------------------ helper data

    private function category(string $name, string $slug): int
    {
        return DB::table('categories')->insertGetId([
            'name' => $name, 'slug' => $slug, 'description' => "Kategori $name",
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    private function vehicle(int $categoryId, string $name, float $rate = 300000, string $status = 'available', string $image = 'x.jpg'): int
    {
        $this->seq++;

        return DB::table('vehicles')->insertGetId([
            'category_id' => $categoryId, 'name' => $name, 'license_plate' => 'DK '.(1000 + $this->seq).' ZZ',
            'daily_rate' => $rate, 'status' => $status, 'image_url' => $image,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    private function user(): int
    {
        $this->seq++;

        return DB::table('users')->insertGetId([
            'name' => "Pengguna {$this->seq}", 'email' => "u{$this->seq}@test.test", 'password' => 'x',
            'role' => 'customer', 'phone' => '0811', 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    /** Buat invoice + 1 item untuk kendaraan; tanggal relatif terhadap hari ini (09:00 WITA). */
    private function booking(int $vehicleId, int $startOffset, int $endOffset, string $itemStatus = 'pending', string $rentalStatus = 'pending'): int
    {
        $this->seq++;
        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-T-'.$this->seq, 'user_id' => $this->user(), 'grand_total' => 0,
            'status' => $rentalStatus, 'created_at' => now(), 'updated_at' => now(),
        ]);

        return DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId, 'vehicle_id' => $vehicleId,
            'start_date' => Carbon::today()->addDays($startOffset)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => Carbon::today()->addDays($endOffset)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => max(1, $endOffset - $startOffset), 'subtotal' => 0, 'status' => $itemStatus,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    private function review(int $vehicleId, int $rating, ?string $comment = null): void
    {
        $itemId = $this->booking($vehicleId, -10, -7, 'returned', 'completed');
        DB::table('reviews')->insert([
            'rental_item_id' => $itemId, 'user_id' => $this->user(), 'vehicle_id' => $vehicleId,
            'rating' => $rating, 'comment' => $comment, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    // ------------------------------------------------------------ categories

    public function test_categories_publik_dengan_jumlah_kendaraan(): void
    {
        $mpv = $this->category('MPV', 'mpv');
        $this->category('Motor', 'motor');
        $this->vehicle($mpv, 'Avanza');
        $this->vehicle($mpv, 'Xenia');

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'mpv')
            ->assertJsonPath('data.0.vehicles_count', 2)
            ->assertJsonPath('data.1.vehicles_count', 0);
    }

    // ------------------------------------------------------------ vehicles index

    public function test_daftar_kendaraan_publik_bentuk_respons_dan_tipe_data(): void
    {
        $mpv = $this->category('MPV', 'mpv');
        $id = $this->vehicle($mpv, 'Toyota Avanza', 300000);

        $response = $this->getJson('/api/vehicles')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [['id', 'name', 'license_plate', 'daily_rate', 'status', 'image_url',
                    'category' => ['id', 'name', 'slug'], 'average_rating', 'reviews_count']],
                'links', 'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ])
            ->assertJsonPath('data.0.id', $id)
            ->assertJsonPath('data.0.category.slug', 'mpv')
            ->assertJsonPath('data.0.average_rating', null)
            ->assertJsonPath('data.0.reviews_count', 0)
            ->assertJsonMissingPath('data.0.reviews');

        // daily_rate harus ANGKA (bukan string "300000.00") supaya mudah dihitung di frontend
        $this->assertSame(300000.0, (float) $response->json('data.0.daily_rate'));
        $this->assertIsNumeric($response->json('data.0.daily_rate'));
        $this->assertIsNotString($response->json('data.0.daily_rate'));
    }

    public function test_filter_kategori_pencarian_dan_status(): void
    {
        $mpv = $this->category('MPV', 'mpv');
        $motor = $this->category('Motor', 'motor');
        $this->vehicle($mpv, 'Toyota Avanza');
        $this->vehicle($mpv, 'Daihatsu Xenia', 300000, 'rented');
        $this->vehicle($motor, 'Honda Vario');
        $this->vehicle($motor, 'Toyota Hilux Motor Edition');

        $this->getJson('/api/vehicles?category=motor')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/vehicles?category=tidak-ada')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson('/api/vehicles?q=toyota')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/vehicles?q=toyota&category=mpv')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/vehicles?status=rented')->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Daihatsu Xenia');
    }

    public function test_filter_dan_urutan_rating(): void
    {
        $c = $this->category('MPV', 'mpv');
        $bagus = $this->vehicle($c, 'A Bagus');
        $biasa = $this->vehicle($c, 'B Biasa');
        $this->vehicle($c, 'C Tanpa Ulasan');

        $this->review($bagus, 5);
        $this->review($bagus, 4);   // rata-rata 4.5
        $this->review($biasa, 3);   // rata-rata 3.0

        $this->getJson('/api/vehicles?min_rating=4')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $bagus)
            ->assertJsonPath('data.0.average_rating', 4.5)
            ->assertJsonPath('data.0.reviews_count', 2);

        $this->getJson('/api/vehicles?min_rating=3')->assertOk()->assertJsonPath('meta.total', 2);

        // sort=rating: tertinggi dulu, yang belum punya ulasan paling akhir
        $ids = $this->getJson('/api/vehicles?sort=rating')->assertOk()->json('data.*.id');
        $this->assertSame($bagus, $ids[0]);
        $this->assertSame($biasa, $ids[1]);
    }

    public function test_urutan_harga_dan_nama(): void
    {
        $c = $this->category('MPV', 'mpv');
        $this->vehicle($c, 'Tengah', 500000);
        $this->vehicle($c, 'Murah', 100000);
        $this->vehicle($c, 'Mahal', 900000);

        $this->assertSame([100000.0, 500000.0, 900000.0],
            array_map('floatval', $this->getJson('/api/vehicles?sort=price_asc')->json('data.*.daily_rate')));
        $this->assertSame([900000.0, 500000.0, 100000.0],
            array_map('floatval', $this->getJson('/api/vehicles?sort=price_desc')->json('data.*.daily_rate')));
        $this->assertSame(['Mahal', 'Murah', 'Tengah'], $this->getJson('/api/vehicles?sort=name')->json('data.*.name'));
    }

    public function test_paginasi_dan_validasi_parameter(): void
    {
        $c = $this->category('MPV', 'mpv');
        foreach (range(1, 5) as $i) {
            $this->vehicle($c, "Unit $i");
        }

        $this->getJson('/api/vehicles?per_page=2&page=3')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 5)
            ->assertJsonPath('meta.last_page', 3)
            ->assertJsonPath('meta.current_page', 3);

        $this->getJson('/api/vehicles?sort=asal')->assertUnprocessable()->assertJsonValidationErrors(['sort']);
        $this->getJson('/api/vehicles?per_page=999')->assertUnprocessable()->assertJsonValidationErrors(['per_page']);
        $this->getJson('/api/vehicles?status=hilang')->assertUnprocessable()->assertJsonValidationErrors(['status']);
        $this->getJson('/api/vehicles?min_rating=9')->assertUnprocessable()->assertJsonValidationErrors(['min_rating']);
    }

    // ------------------------------------------------------------ vehicles show

    public function test_detail_kendaraan_dengan_ulasan_dan_rating(): void
    {
        $c = $this->category('MPV', 'mpv');
        $id = $this->vehicle($c, 'Toyota Avanza');
        $this->review($id, 5, 'Mantap');
        $this->review($id, 4, 'Bagus');

        $this->getJson("/api/vehicles/$id")
            ->assertOk()
            ->assertJsonPath('data.id', $id)
            ->assertJsonPath('data.category.name', 'MPV')
            ->assertJsonPath('data.average_rating', 4.5)
            ->assertJsonPath('data.reviews_count', 2)
            ->assertJsonCount(2, 'data.reviews')
            ->assertJsonPath('data.reviews.0.comment', 'Bagus') // terbaru dulu
            ->assertJsonStructure(['data' => ['reviews' => [['id', 'rating', 'comment', 'user_name', 'created_at']]]]);
    }

    public function test_detail_kendaraan_tidak_ada_404_json(): void
    {
        $this->getJson('/api/vehicles/9999')->assertNotFound()->assertJsonStructure(['message']);
        $this->getJson('/api/vehicles/9999/booked-dates')->assertNotFound();
    }

    // ------------------------------------------------------------ booked-dates

    public function test_booked_dates_hanya_yang_memblokir_dan_belum_lewat(): void
    {
        $this->travelTo(Carbon::today()->setTime(10, 0));

        $c = $this->category('MPV', 'mpv');
        $v = $this->vehicle($c, 'Toyota Avanza');
        $lain = $this->vehicle($c, 'Unit Lain');

        $this->booking($v, 5, 8, 'pending', 'pending');      // ikut (blocked_until +9 09:00)
        $this->booking($v, 1, 3, 'active', 'active');         // ikut (blocked_until +4 09:00)
        $this->booking($v, 10, 12, 'pending', 'cancelled');   // TIDAK: invoice dibatalkan
        $this->booking($v, 14, 16, 'returned', 'completed');  // TIDAK: sudah dikembalikan
        $this->booking($v, -9, -6, 'pending', 'pending');     // TIDAK: sudah lewat (termasuk buffer)
        $this->booking($lain, 5, 8);                          // TIDAK: unit lain
        $this->booking($v, -2, 0, 'active', 'active');        // ikut: berakhir hari ini 09:00, buffer s/d besok 09:00

        $data = $this->getJson("/api/vehicles/$v/booked-dates")->assertOk()->json('data');

        $dt = fn (int $o) => Carbon::today()->addDays($o)->setTime(9, 0)->format('Y-m-d H:i');
        $this->assertSame([
            [
                'start_date' => $dt(-2),
                'end_date' => $dt(0),
                'effective_end_date' => $dt(0),
                'blocked_until' => $dt(1),
            ],
            [
                'start_date' => $dt(1),
                'end_date' => $dt(3),
                'effective_end_date' => $dt(3),
                'blocked_until' => $dt(4),
            ],
            [
                'start_date' => $dt(5),
                'end_date' => $dt(8),
                'effective_end_date' => $dt(8),
                'blocked_until' => $dt(9),
            ],
        ], $data);
    }

    public function test_booked_dates_kosong_untuk_kendaraan_bebas(): void
    {
        $v = $this->vehicle($this->category('MPV', 'mpv'), 'Bebas');

        $this->getJson("/api/vehicles/$v/booked-dates")->assertOk()->assertExactJson([
            'data' => [],
            'inspection_ready_at' => null,
        ]);
    }

    public function test_booked_dates_sama_dengan_aturan_checkout(): void
    {
        $adaCheckout = collect(Route::getRoutes()->getRoutes())
            ->contains(fn ($r) => $r->uri() === 'api/rentals' && in_array('POST', $r->methods(), true));
        if (! $adaCheckout) {
            $this->markTestSkipped('Endpoint checkout belum ada.');
        }

        $v = $this->vehicle($this->category('MPV', 'mpv'), 'Toyota Avanza');
        $this->booking($v, 5, 8); // selesai day+8 09:00, buffer 24 jam s/d day+9 09:00

        $this->postJson('/api/register', [
            'name' => 'Budi', 'email' => 'budi@test.test', 'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123', 'phone' => '0811',
        ]);
        $token = $this->postJson('/api/login', ['email' => 'budi@test.test', 'password' => 'rahasia123'])->json('token');
        $dt = fn (int $o, int $h = 9) => Carbon::today()->addDays($o)->setTime($h, 0)->format('Y-m-d H:i');

        // Di dalam jeda 24 jam (day+8 15:00) ditolak
        $this->withToken($token)->postJson('/api/rentals', ['items' => [
            ['vehicle_id' => $v, 'start_date' => $dt(8, 15), 'end_date' => $dt(10, 15)],
        ]])->assertUnprocessable();

        // Tepat setelah jeda 24 jam selesai (day+9 09:00) diterima
        $this->withToken($token)->postJson('/api/rentals', ['items' => [
            ['vehicle_id' => $v, 'start_date' => $dt(9, 9), 'end_date' => $dt(11, 9)],
        ]])->assertCreated();
    }

    // ------------------------------------------------------------ image_url

    public function test_image_url_placeholder_url_penuh_dan_file_yang_ada(): void
    {
        $c = $this->category('MPV', 'mpv');
        $tanpaFile = $this->vehicle($c, 'Tanpa File', 100000, 'available', 'tidak-ada.jpg');
        $urlPenuh = $this->vehicle($c, 'URL Penuh', 100000, 'available', 'https://cdn.example.test/foto.jpg');
        $kosong = $this->vehicle($c, 'Kosong', 100000, 'available', '');
        $adaFile = $this->vehicle($c, 'Ada File', 100000, 'available', '_uji-katalog.jpg');

        $dir = public_path('images/vehicles');
        $berkas = $dir.'/_uji-katalog.jpg';
        file_put_contents($berkas, 'x');

        try {
            $data = collect($this->getJson('/api/vehicles?per_page=10')->assertOk()->json('data'))->keyBy('id');
        } finally {
            @unlink($berkas);
        }

        $this->assertStringEndsWith('/images/vehicles/placeholder.svg', $data[$tanpaFile]['image_url']);
        $this->assertSame('https://cdn.example.test/foto.jpg', $data[$urlPenuh]['image_url']);
        $this->assertStringEndsWith('/images/vehicles/placeholder.svg', $data[$kosong]['image_url']);
        $this->assertStringEndsWith('/images/vehicles/_uji-katalog.jpg', $data[$adaFile]['image_url']);
        $this->assertStringStartsWith('http', $data[$adaFile]['image_url']);
    }
}