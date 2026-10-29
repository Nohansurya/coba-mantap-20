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
            [
                'id' => 1,
                'category_id' => 1,
                'name' => 'Toyota Avanza',
                'license_plate' => 'DK 1234 ABC',
                'daily_rate' => 300000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 2,
                'category_id' => 1,
                'name' => 'Daihatsu Xenia',
                'license_plate' => 'DK 1235 ABC',
                'daily_rate' => 300000,
                'status' => 'rented',
                'image_url' => 'https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 3,
                'category_id' => 1,
                'name' => 'Mitsubishi Xpander',
                'license_plate' => 'DK 1236 ABC',
                'daily_rate' => 450000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            
            // SUV (Category 2)
            [
                'id' => 4,
                'category_id' => 2,
                'name' => 'Toyota Fortuner',
                'license_plate' => 'DK 2234 DEF',
                'daily_rate' => 800000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 5,
                'category_id' => 2,
                'name' => 'Mitsubishi Pajero',
                'license_plate' => 'DK 2235 DEF',
                'daily_rate' => 850000,
                'status' => 'maintenance',
                'image_url' => 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 6,
                'category_id' => 2,
                'name' => 'Honda CR-V',
                'license_plate' => 'DK 2236 DEF',
                'daily_rate' => 750000,
                'status' => 'rented',
                'image_url' => 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            
            // City Car (Category 3)
            [
                'id' => 7,
                'category_id' => 3,
                'name' => 'Honda Brio',
                'license_plate' => 'DK 3234 GHI',
                'daily_rate' => 250000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 8,
                'category_id' => 3,
                'name' => 'Toyota Agya',
                'license_plate' => 'DK 3235 GHI',
                'daily_rate' => 250000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 9,
                'category_id' => 3,
                'name' => 'Daihatsu Ayla',
                'license_plate' => 'DK 3236 GHI',
                'daily_rate' => 240000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            
            // Sedan (Category 4)
            [
                'id' => 10,
                'category_id' => 4,
                'name' => 'Honda Civic',
                'license_plate' => 'DK 4234 JKL',
                'daily_rate' => 1000000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 11,
                'category_id' => 4,
                'name' => 'Toyota Camry',
                'license_plate' => 'DK 4235 JKL',
                'daily_rate' => 1200000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 12,
                'category_id' => 4,
                'name' => 'Mazda 3',
                'license_plate' => 'DK 4236 JKL',
                'daily_rate' => 900000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            
            // Motor (Category 5)
            [
                'id' => 13,
                'category_id' => 5,
                'name' => 'Honda Vario',
                'license_plate' => 'DK 5234 MNO',
                'daily_rate' => 80000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 14,
                'category_id' => 5,
                'name' => 'Yamaha NMAX',
                'license_plate' => 'DK 5235 MNO',
                'daily_rate' => 120000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 15,
                'category_id' => 5,
                'name' => 'Honda PCX',
                'license_plate' => 'DK 5236 MNO',
                'daily_rate' => 130000,
                'status' => 'available',
                'image_url' => 'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=800&q=80',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
