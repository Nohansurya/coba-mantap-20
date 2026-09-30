<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        DB::table('users')->insert([
            [
                'id' => 1,
                'name' => 'Admin Utama',
                'email' => 'admin@rental.com',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'phone' => '08111111111',
                'id_card_number' => '1234567890123456',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 2,
                'name' => 'Budi Santoso',
                'email' => 'budi@gmail.com',
                'password' => Hash::make('password'),
                'role' => 'customer',
                'phone' => '081234567890',
                'id_card_number' => '3201012345678901',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 3,
                'name' => 'Siti Aminah',
                'email' => 'siti@gmail.com',
                'password' => Hash::make('password'),
                'role' => 'customer',
                'phone' => '081333333333',
                'id_card_number' => '3201013333333333',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
