<?php

return [

    /*
    | Persentase uang muka (DP) dari grand_total invoice.
    */
    'dp_percent' => 30,

    /*
    | Daftar add-on. Client hanya mengirim KODE-nya (mis. "driver"),
    | harga selalu dihitung server supaya tidak bisa dimanipulasi dari frontend.
    | Biaya add-on = price_per_day x jumlah hari sewa.
    */
    'addons' => [
        'driver' => ['name' => 'Jasa Driver Profesional', 'price_per_day' => 150000],
        'child_seat' => ['name' => 'Car Seat Anak', 'price_per_day' => 50000],
        'gps' => ['name' => 'GPS Tracker', 'price_per_day' => 25000],
    ],

];
