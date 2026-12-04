<?php

return [

    /*
    | Persentase uang muka (DP) dari grand_total invoice.
    */
    'dp_percent' => 30,

    /*
    | Aturan operasional berbasis datetime (WITA / Asia/Makassar):
    | - Jam buka & tutup pemesanan/pengembalian customer: 07:00 - 21:00
    | - Pemesanan hari yang sama minimal 2 jam sebelum pengambilan
    | - Toleransi keterlambatan pengembalian: 15 menit (lewat dibulatkan ke jam)
    | - Buffer jeda antar booking & masa konfirmasi pasca-kembali: 24 jam
    */
    'operating_start_hour' => 7,
    'operating_end_hour' => 21,
    'min_same_day_lead_hours' => 2,
    'grace_period_minutes' => 15,
    'buffer_hours' => 24,
    'cancellation_refund_percent' => 50,
    'cancellation_refund_min_hours' => 24,

    /*
    | Batas waktu pembayaran DP (menit) & pembatasan booking anti-monopoli jadwal.
    */
    'dp_expiry_minutes' => (int) env('RENTAL_DP_EXPIRY_MINUTES', 120),
    'max_days' => (int) env('RENTAL_MAX_DAYS', 30),
    'max_advance_days' => (int) env('RENTAL_MAX_ADVANCE_DAYS', 365),
    'max_pending_per_user' => (int) env('RENTAL_MAX_PENDING_PER_USER', 3),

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
