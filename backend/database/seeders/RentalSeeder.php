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
            'grand_total' => 1410000, // item1 (300k*3 + 150k child seat) + item2 (120k*3) = 1050000 + 360000
            'status' => 'completed',
            'notes' => 'Liburan keluarga',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        $riId1 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId1,
            'vehicle_id' => 1, // Avanza
            'start_date' => $now->copy()->subDays(10)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->subDays(7)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => 3,
            'subtotal' => 1050000, // 300k * 3 + add-on 150k (subtotal sudah termasuk add-on)
            'status' => 'returned',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        $riId2 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId1,
            'vehicle_id' => 14, // NMAX
            'start_date' => $now->copy()->subDays(10)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->subDays(7)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => 3,
            'subtotal' => 360000, // 120k * 3
            'status' => 'returned',
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(6),
        ]);

        DB::table('rental_addons')->insert([
            'rental_item_id' => $riId1,
            'addon_name' => 'Car Seat Anak',
            'price' => 150000, // 50k * 3 hari
            'created_at' => $now->copy()->subDays(10),
            'updated_at' => $now->copy()->subDays(10),
        ]);

        DB::table('payments')->insert([
            [
                'rental_id' => $rentalId1,
                'payment_type' => 'dp',
                'payment_method' => 'transfer',
                'amount' => 423000, // 30% dari 1.410.000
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
                'amount' => 987000, // sisa: 1.410.000 - DP 423.000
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
                'return_date' => $now->copy()->subDays(6)->setTime(19, 0)->format('Y-m-d H:i:s'), // Telat 10 jam -> 1 hari penuh
                'late_hours' => 10,
                'late_days' => 1,
                'fine_amount' => 300000,
                'damage_notes' => 'Aman',
                'created_at' => $now->copy()->subDays(6),
                'updated_at' => $now->copy()->subDays(6),
            ],
            [
                'rental_item_id' => $riId2,
                'return_date' => $now->copy()->subDays(7)->setTime(9, 0)->format('Y-m-d H:i:s'), // Tepat waktu
                'late_hours' => 0,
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
            'grand_total' => 3600000, // item3 (300k*3 + driver 450k) + item4 (750k*3) = 1350000 + 2250000
            'status' => 'active',
            'notes' => 'Acara kantor',
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        $riId3 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId2,
            'vehicle_id' => 2, // Xenia
            'start_date' => $now->copy()->subDays(1)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->addDays(2)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => 3,
            'subtotal' => 1350000, // 300k * 3 + driver 450k
            'status' => 'active',
            'handed_over_at' => $now->copy()->subDays(1),
            'handed_over_by' => 1,
            'handover_checklist' => json_encode([
                'fuel_level' => 'full',
                'body_condition' => 'baik',
                'accessories_complete' => true,
                'documents_complete' => true,
                'notes' => null,
            ]),
            'created_at' => $now->copy()->subDays(1),
            'updated_at' => $now->copy()->subDays(1),
        ]);

        $riId4 = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId2,
            'vehicle_id' => 6, // CR-V
            'start_date' => $now->copy()->subDays(1)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->addDays(2)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'total_days' => 3,
            'subtotal' => 2250000,
            'status' => 'active',
            'handed_over_at' => $now->copy()->subDays(1),
            'handed_over_by' => 1,
            'handover_checklist' => json_encode([
                'fuel_level' => 'full',
                'body_condition' => 'baik',
                'accessories_complete' => true,
                'documents_complete' => true,
                'notes' => null,
            ]),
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
            'amount' => 1080000, // 30% dari 3.600.000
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
            'start_date' => $now->copy()->addDays(2)->setTime(9, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->addDays(4)->setTime(9, 0)->format('Y-m-d H:i:s'),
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
            'amount' => 48000, // 30% dari 160.000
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
            'start_date' => $now->copy()->addDays(1)->setTime(10, 0)->format('Y-m-d H:i:s'),
            'end_date' => $now->copy()->addDays(3)->setTime(10, 0)->format('Y-m-d H:i:s'),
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