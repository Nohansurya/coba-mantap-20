<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

/**
 * Pusat invalidasi cache katalog kendaraan (cache versioning).
 *
 * Pembaca versi memakai Cache::get('vehicles_cache_version', 1). Pada driver cache
 * 'database' (CACHE_STORE di .env/docker), Cache::increment() mengembalikan false dan
 * TIDAK membuat key bila key belum ada, sehingga versi tidak pernah berubah dan katalog
 * tetap basi sampai TTL habis. add() membuat key lebih dulu (no-op jika sudah ada).
 */
class VehicleCache
{
    public const VERSION_KEY = 'vehicles_cache_version';

    public static function bump(): void
    {
        Cache::add(self::VERSION_KEY, 1);
        Cache::increment(self::VERSION_KEY);
    }
}