<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class VehicleSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        DB::table('vehicles')->insert([
            // MPV (Category 1)
            ['id' => 1, 'category_id' => 1, 'name' => 'Toyota Avanza', 'license_plate' => 'B 1234 ABC', 'daily_rate' => 300000, 'status' => 'available', 'image_url' => 'avanza.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'category_id' => 1, 'name' => 'Daihatsu Xenia', 'license_plate' => 'B 1235 ABC', 'daily_rate' => 300000, 'status' => 'rented', 'image_url' => 'xenia.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'category_id' => 1, 'name' => 'Mitsubishi Xpander', 'license_plate' => 'B 1236 ABC', 'daily_rate' => 450000, 'status' => 'available', 'image_url' => 'xpander.jpg', 'created_at' => $now, 'updated_at' => $now],
            
            // SUV (Category 2)
            ['id' => 4, 'category_id' => 2, 'name' => 'Toyota Fortuner', 'license_plate' => 'B 2234 DEF', 'daily_rate' => 800000, 'status' => 'available', 'image_url' => 'fortuner.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'category_id' => 2, 'name' => 'Mitsubishi Pajero', 'license_plate' => 'B 2235 DEF', 'daily_rate' => 850000, 'status' => 'maintenance', 'image_url' => 'pajero.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 6, 'category_id' => 2, 'name' => 'Honda CR-V', 'license_plate' => 'B 2236 DEF', 'daily_rate' => 750000, 'status' => 'rented', 'image_url' => 'crv.jpg', 'created_at' => $now, 'updated_at' => $now],
            
            // City Car (Category 3)
            ['id' => 7, 'category_id' => 3, 'name' => 'Honda Brio', 'license_plate' => 'B 3234 GHI', 'daily_rate' => 250000, 'status' => 'available', 'image_url' => 'brio.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 8, 'category_id' => 3, 'name' => 'Toyota Agya', 'license_plate' => 'B 3235 GHI', 'daily_rate' => 250000, 'status' => 'available', 'image_url' => 'agya.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 9, 'category_id' => 3, 'name' => 'Daihatsu Ayla', 'license_plate' => 'B 3236 GHI', 'daily_rate' => 240000, 'status' => 'available', 'image_url' => 'ayla.jpg', 'created_at' => $now, 'updated_at' => $now],
            
            // Sedan (Category 4)
            ['id' => 10, 'category_id' => 4, 'name' => 'Honda Civic', 'license_plate' => 'B 4234 JKL', 'daily_rate' => 1000000, 'status' => 'available', 'image_url' => 'civic.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 11, 'category_id' => 4, 'name' => 'Toyota Camry', 'license_plate' => 'B 4235 JKL', 'daily_rate' => 1200000, 'status' => 'available', 'image_url' => 'camry.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 12, 'category_id' => 4, 'name' => 'Mazda 3', 'license_plate' => 'B 4236 JKL', 'daily_rate' => 900000, 'status' => 'available', 'image_url' => 'mazda3.jpg', 'created_at' => $now, 'updated_at' => $now],
            
            // Motor (Category 5)
            ['id' => 13, 'category_id' => 5, 'name' => 'Honda Vario', 'license_plate' => 'B 5234 MNO', 'daily_rate' => 80000, 'status' => 'available', 'image_url' => 'vario.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 14, 'category_id' => 5, 'name' => 'Yamaha NMAX', 'license_plate' => 'B 5235 MNO', 'daily_rate' => 120000, 'status' => 'available', 'image_url' => 'nmax.jpg', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 15, 'category_id' => 5, 'name' => 'Honda PCX', 'license_plate' => 'B 5236 MNO', 'daily_rate' => 130000, 'status' => 'available', 'image_url' => 'pcx.jpg', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }
}
