<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Pengaman: test yang memakai RefreshDatabase menjalankan "migrate:fresh".
     * Di dalam container Docker, variabel DB_CONNECTION=mysql dari docker-compose
     * menimpa phpunit.xml, sehingga tanpa pengaman ini test akan MENGHAPUS database dev.
     * Test hanya boleh berjalan di SQLite.
     */
    protected function refreshApplication(): void
    {
        parent::refreshApplication();

        if (config('database.default') !== 'sqlite') {
            throw new RuntimeException(
                "Test dihentikan: koneksi database '".config('database.default')."' bukan SQLite, ".
                "database dev bisa terhapus.\n".
                'Jalankan: docker compose exec -e DB_CONNECTION=sqlite -e DB_DATABASE=:memory: backend php artisan test'
            );
        }
    }
}