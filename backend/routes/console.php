<?php

use App\Models\Vehicle;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('vehicles:release-inspections', function () {
    $released = Vehicle::syncExpiredInspections();
    $this->info("Released {$released} vehicle(s) from 24h post-return inspection.");
})->purpose('Otomatis aktifkan kembali unit armada setelah melewati masa konfirmasi 24 jam');

Schedule::command('vehicles:release-inspections')->everyMinute();
Schedule::command('rentals:expire-unpaid')->everyMinute()->withoutOverlapping();
