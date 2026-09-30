<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RentalSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        // Scenario 1: Completed Rental
        // User 2 rents Vehicle 1 and 14
        $rentalId1 = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-202610-001',
            'user_id' => 2,
            'grand_total' => 1830000, // (300k * 4) + (120k * 4) + 150k = 1200000 + 480000 + 150000 = 1830000
            'status' => 'completed',
            'notes' => 'Liburan keluarga',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        $riId1 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId1,
            'vehicle_id' => 1, // Avanza
            'start_date' => $now->copy()->subDays(10)->toDateString(),
            'end_date' => $now->copy()->subDays(7)->toDateString(),
            'total_days' => 4,
            'subtotal' => 1200000,
            'status' => 'returned',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        $riId2 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId1,
            'vehicle_id' => 14, // NMAX
            'start_date' => $now->copy()->subDays(10)->toDateString(),
            'end_date' => $now->copy()->subDays(7)->toDateString(),
            'total_days' => 4,
            'subtotal' => 480000,
            'status' => 'returned',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        DB::table('rental_addons')->insert([
            'rental_item_id' => $riId1,
            'addon_name' => 'Child Seat',
            'price' => 150000,
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(10),
        ]);

        DB::table('payments')->insert([
            [
                'rental_id' => $rentalId1,
                'payment_type' => 'dp',
                'payment_method' => 'transfer',
                'amount' => 1000000,
                'payment_proof' => 'bukti_dp_1.jpg',
                'status' => 'verified',
                'verified_by' => 1,
                'reject_reason' => null,
                'created_at' => $now->copy()->subDays(10),
                'updated_at' => $now->copy()->subDays(10),
            ],
            [
                'rental_id' => $rentalId1,
                'payment_type' => 'settlement',
                'payment_method' => 'qris',
                'amount' => 830000,
                'payment_proof' => 'bukti_lunas_1.jpg',
                'status' => 'verified',
                'verified_by' => 1,
                'reject_reason' => null,
                'created_at' => $now->copy()->subDays(6),
                'updated_at' => $now->copy()->subDays(6),
            ]
        ]);

        DB::table('returns')->insert([
            [
                'rental_item_id' => $riId1,
                'return_date' => $now->copy()->subDays(6)->toDateString(), // Telat 1 hari
                'late_days' => 1,
                'fine_amount' => 300000,
                'damage_notes' => 'Aman',
                'created_at' => $now->copy()->subDays(6),
                'updated_at' => $now->copy()->subDays(6),
            ],
            [
                'rental_item_id' => $riId2,
                'return_date' => $now->copy()->subDays(7)->toDateString(), // Tepat waktu
                'late_days' => 0,
                'fine_amount' => 0,
                'damage_notes' => null,
                'created_at' => $now->copy()->subDays(7),
                'updated_at' => $now->copy()->subDays(7),
            ]
        ]);

        DB::table('payments')->insert([
            'rental_id' => $rentalId1,
            'payment_type' => 'fine',
            'payment_method' => 'cash',
            'amount' => 300000,
            'payment_proof' => null,
            'status' => 'verified',
            'verified_by' => 1,
            'reject_reason' => null,
            'created_at' => $now->copy()->subDays(6),
            'updated_at' => $now->copy()->subDays(6),
        ]);


        // Scenario 2: Active Rental
        // User 3 rents Vehicle 2 and 6
        $rentalId2 = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-202610-002',
            'user_id' => 3,
            'grand_total' => 3600000, // (300k * 3) + (750k * 3) + 450k = 900000 + 2250000 + 450000 = 3600000
            'status' => 'active',
            'notes' => 'Acara kantor',
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        $riId3 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId2,
            'vehicle_id' => 2, // Xenia
            'start_date' => $now->copy()->subDays(1)->toDateString(),
            'end_date' => $now->copy()->addDays(1)->toDateString(),
            'total_days' => 3,
            'subtotal' => 900000,
            'status' => 'active',
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        $riId4 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId2,
            'vehicle_id' => 6, // CR-V
            'start_date' => $now->copy()->subDays(1)->toDateString(),
            'end_date' => $now->copy()->addDays(1)->toDateString(),
            'total_days' => 3,
            'subtotal' => 2250000,
            'status' => 'active',
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        DB::table('rental_addons')->insert([
            'rental_item_id' => $riId3,
            'addon_name' => 'Jasa Driver Profesional',
            'price' => 450000,
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        DB::table('payments')->insert([
            'rental_id' => $rentalId2,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 1000000,
            'payment_proof' => 'bukti_dp_2.jpg',
            'status' => 'verified',
            'verified_by' => 1,
            'reject_reason' => null,
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);


        // Scenario 3: Approved Rental
        // User 2 rents Vehicle 13
        $rentalId3 = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-202610-003',
            'user_id' => 2,
            'grand_total' => 160000, // 80k * 2
            'status' => 'approved',
            'notes' => 'Cari angin',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('rental_items')->insert([
            'rental_id' => $rentalId3,
            'vehicle_id' => 13, // Vario
            'start_date' => $now->copy()->addDays(2)->toDateString(),
            'end_date' => $now->copy()->addDays(3)->toDateString(),
            'total_days' => 2,
            'subtotal' => 160000,
            'status' => 'pending',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('payments')->insert([
            'rental_id' => $rentalId3,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 160000,
            'payment_proof' => 'bukti_dp_3.jpg',
            'status' => 'verified',
            'verified_by' => 1,
            'reject_reason' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
        
        // Scenario 4: Pending Payment Verification Rental
        // User 3 rents Vehicle 7
        $rentalId4 = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-202610-004',
            'user_id' => 3,
            'grand_total' => 500000, // 250k * 2
            'status' => 'pending',
            'notes' => 'Tunggu acc min',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('rental_items')->insert([
            'rental_id' => $rentalId4,
            'vehicle_id' => 7, // Brio
            'start_date' => $now->copy()->addDays(1)->toDateString(),
            'end_date' => $now->copy()->addDays(2)->toDateString(),
            'total_days' => 2,
            'subtotal' => 500000,
            'status' => 'pending',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('payments')->insert([
            'rental_id' => $rentalId4,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 150000,
            'payment_proof' => 'bukti_dp_4.jpg',
            'status' => 'pending',
            'verified_by' => null,
            'reject_reason' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }
}
