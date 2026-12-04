<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (app()->environment('production')) {
            $this->call([
                AdminProductionSeeder::class,
            ]);

            return;
        }

        $this->call([
            UserSeeder::class,
            CategorySeeder::class,
            VehicleSeeder::class,
            RentalSeeder::class,
            ReviewSeeder::class,
        ]);
    }
}
