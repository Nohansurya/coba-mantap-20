<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function registerPayload(array $override = []): array
    {
        return array_merge([
            'name' => 'Budi Santoso',
            'email' => 'budi@gmail.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'phone' => '081234567890',
        ], $override);
    }

    public function test_register_membuat_customer_dan_mengembalikan_token(): void
    {
        $response = $this->postJson('/api/register', $this->registerPayload());

        $response->assertCreated()
            ->assertJsonStructure(['user' => ['id', 'name', 'email', 'role'], 'token'])
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonMissingPath('user.password');

        $this->assertDatabaseHas('users', ['email' => 'budi@gmail.com', 'role' => 'customer']);
    }

    public function test_register_tidak_bisa_membuat_admin_lewat_request(): void
    {
        $this->postJson('/api/register', $this->registerPayload(['role' => 'admin']))
            ->assertCreated()
            ->assertJsonPath('user.role', 'customer');
    }

    public function test_register_menolak_email_duplikat_dan_password_pendek(): void
    {
        User::factory()->create(['email' => 'budi@gmail.com']);

        $this->postJson('/api/register', $this->registerPayload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->postJson('/api/register', $this->registerPayload([
            'email' => 'lain@gmail.com',
            'password' => 'pendek',
            'password_confirmation' => 'pendek',
        ]))->assertUnprocessable()->assertJsonValidationErrors(['password']);
    }

    public function test_login_berhasil_dan_gagal(): void
    {
        User::factory()->create(['email' => 'budi@gmail.com', 'password' => 'rahasia123']);

        $this->postJson('/api/login', ['email' => 'budi@gmail.com', 'password' => 'rahasia123'])
            ->assertOk()
            ->assertJsonStructure(['user', 'token']);

        $this->postJson('/api/login', ['email' => 'budi@gmail.com', 'password' => 'salah-total'])
            ->assertUnauthorized();
    }

    public function test_me_butuh_token_dan_logout_menghapus_token(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();

        User::factory()->create(['email' => 'budi@gmail.com', 'password' => 'rahasia123']);
        $token = $this->postJson('/api/login', ['email' => 'budi@gmail.com', 'password' => 'rahasia123'])
            ->json('token');

        $this->withToken($token)->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'budi@gmail.com');

        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}