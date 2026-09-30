<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        DB::table('categories')->insert([
            ['id' => 1, 'name' => 'MPV', 'slug' => 'mpv', 'description' => 'Multi-Purpose Vehicle, cocok untuk keluarga', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'name' => 'SUV', 'slug' => 'suv', 'description' => 'Sport Utility Vehicle, tangguh di berbagai medan', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'name' => 'City Car', 'slug' => 'city-car', 'description' => 'Mobil perkotaan yang hemat bahan bakar', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 4, 'name' => 'Sedan', 'slug' => 'sedan', 'description' => 'Mobil dengan kenyamanan ekstra dan elegan', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'name' => 'Motor', 'slug' => 'motor', 'description' => 'Kendaraan roda dua yang lincah', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }
}
