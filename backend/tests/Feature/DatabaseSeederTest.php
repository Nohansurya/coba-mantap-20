<?php

namespace Tests\Feature;

use App\Models\Rental;
use App\Models\User;
use App\Models\Vehicle;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use InvalidArgumentException;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        $this->setAdminEnv(null, null, null);
        parent::tearDown();
    }

    private function setAdminEnv(?string $email, ?string $name, ?string $password): void
    {
        $vars = [
            'ADMIN_EMAIL' => $email,
            'ADMIN_NAME' => $name,
            'ADMIN_PASSWORD' => $password,
        ];

        foreach ($vars as $key => $value) {
            if ($value === null) {
                putenv($key);
                unset($_ENV[$key], $_SERVER[$key]);
            } else {
                putenv("{$key}={$value}");
                $_ENV[$key] = $value;
                $_SERVER[$key] = $value;
            }
        }
    }

    public function test_non_production_environment_tetap_membuat_admin_dan_data_demo(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseHas('users', [
            'email' => 'admin@rental.com',
            'role' => 'admin',
        ]);
        $this->assertGreaterThan(0, Vehicle::count());
        $this->assertGreaterThan(0, Rental::count());
    }

    public function test_production_tanpa_admin_env_melempar_exception_dan_users_kosong(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        $this->setAdminEnv(null, null, null);

        try {
            $this->artisan('db:seed', ['--force' => true]);
            $this->fail('Seharusnya melempar InvalidArgumentException saat ADMIN_* kosong di production.');
        } catch (InvalidArgumentException $e) {
            $this->assertStringContainsString('ADMIN_EMAIL', $e->getMessage());
        }

        $this->assertSame(0, User::count());
        $this->assertSame(0, Vehicle::count());
        $this->assertSame(0, Rental::count());
    }

    public function test_production_dengan_admin_env_valid_membuat_satu_admin_tanpa_data_demo(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        $this->setAdminEnv('prod-admin@example.com', 'Admin Produksi', 'SuperAmanPassword123!');

        $this->artisan('db:seed', ['--force' => true])->assertExitCode(0);

        $this->assertSame(1, User::count());
        $admin = User::first();
        $this->assertSame('prod-admin@example.com', $admin->email);
        $this->assertSame('Admin Produksi', $admin->name);
        $this->assertSame('admin', $admin->role);
        $this->assertTrue(Hash::check('SuperAmanPassword123!', $admin->password));

        $this->assertSame(0, Vehicle::count());
        $this->assertSame(0, Rental::count());
    }

    public function test_production_dengan_password_pendek_ditolak_dan_users_kosong(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        $this->setAdminEnv('prod-admin@example.com', 'Admin Produksi', 'pendek123');

        try {
            $this->artisan('db:seed', ['--force' => true]);
            $this->fail('Seharusnya melempar InvalidArgumentException saat ADMIN_PASSWORD < 12 karakter.');
        } catch (InvalidArgumentException $e) {
            $this->assertStringContainsString('12 karakter', $e->getMessage());
        }

        $this->assertSame(0, User::count());
    }
}
