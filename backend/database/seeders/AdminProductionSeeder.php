<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use InvalidArgumentException;

class AdminProductionSeeder extends Seeder
{
    /**
     * Buat atau perbarui akun admin produksi dari environment variable.
     */
    public function run(): void
    {
        $email = trim((string) env('ADMIN_EMAIL', ''));
        $name = trim((string) env('ADMIN_NAME', ''));
        $password = (string) env('ADMIN_PASSWORD', '');

        if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException(
                'ADMIN_EMAIL wajib diisi dengan alamat email yang valid pada environment production.'
            );
        }

        if ($password === '' || mb_strlen($password) < 12) {
            throw new InvalidArgumentException(
                'ADMIN_PASSWORD wajib diisi minimal 12 karakter pada environment production.'
            );
        }

        User::withTrashed()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name !== '' ? $name : 'Administrator',
                'password' => $password,
                'role' => 'admin',
                'phone' => '000000000000',
                'deleted_at' => null,
            ]
        );
    }
}
