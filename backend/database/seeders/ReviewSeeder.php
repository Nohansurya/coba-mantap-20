<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        // Assumption based on RentalSeeder:
        // riId1 = 1, vehicle_id = 1
        // riId2 = 2, vehicle_id = 14
        
        DB::table('reviews')->insert([
            [
                'rental_item_id' => 1,
                'user_id' => 2,
                'vehicle_id' => 1,
                'rating' => 5,
                'comment' => 'Mobilnya bersih dan nyaman banget buat keluarga. Tarikan mesin juga masih oke.',
                'created_at' => $now->copy()->subDays(5),
                'updated_at' => $now->copy()->subDays(5),
            ],
            [
                'rental_item_id' => 2,
                'user_id' => 2,
                'vehicle_id' => 14,
                'rating' => 4,
                'comment' => 'Motor mantap, bensin irit. Sedikit kotor waktu serah terima tapi overall puas.',
                'created_at' => $now->copy()->subDays(6),
                'updated_at' => $now->copy()->subDays(6),
            ]
        ]);
    }
}
