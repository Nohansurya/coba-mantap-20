<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * POST /api/register
     * Field "role" sengaja TIDAK diterima dari request: akun baru selalu "customer".
     */
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'phone' => ['required', 'string', 'max:20'],
            'id_card_number' => ['nullable', 'string', 'max:30'],
        ]);

        $user = User::create([...$data, 'role' => 'customer']);

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('api')->plainTextToken,
        ], 201);
    }

    /**
     * POST /api/login
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Email atau password salah.'], 401);
        }

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('api')->plainTextToken,
        ]);
    }

    /**
     * GET /api/me
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    /**
     * GET /api/me/profile
     * Profil lengkap akun beserta ringkasan aktivitas sewa & kelayakan hapus akun.
     */
    public function profile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $totalRentals = $user->rentals()->count();
        $pendingRentals = $user->rentals()->where('status', 'pending')->count();
        $approvedRentals = $user->rentals()->where('status', 'approved')->count();
        $activeRentals = $user->rentals()->where('status', 'active')->count();
        $completedRentals = $user->rentals()->where('status', 'completed')->count();
        $pendingRefunds = $user->rentals()
            ->where('status', 'cancelled')
            ->where('dp_refund_status', 'pending')
            ->count();

        $deleteBlockReason = $this->resolveDeleteBlockReason(
            $user,
            $pendingRentals + $approvedRentals + $activeRentals,
            $pendingRefunds
        );

        return response()->json([
            'user' => $user,
            'stats' => [
                'total_rentals' => $totalRentals,
                'pending_rentals' => $pendingRentals,
                'approved_rentals' => $approvedRentals,
                'active_rentals' => $activeRentals,
                'ongoing_rentals' => $pendingRentals + $approvedRentals + $activeRentals,
                'completed_rentals' => $completedRentals,
                'pending_refunds' => $pendingRefunds,
                'can_delete_account' => $deleteBlockReason === null,
                'delete_block_reason' => $deleteBlockReason,
            ],
        ]);
    }

    /**
     * PUT /api/me
     * Perbarui informasi akun (nama, nomor HP/WA, dan NIK sekali isi).
     * Email bersifat read-only dan tidak dapat diubah melalui endpoint ini.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'phone' => ['required', 'string', 'min:8', 'max:20'],
            'id_card_number' => ['nullable', 'string', 'min:6', 'max:30'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.min' => 'Nama lengkap minimal 2 karakter.',
            'phone.required' => 'Nomor HP/WhatsApp wajib diisi.',
            'phone.min' => 'Nomor HP/WhatsApp minimal 8 karakter.',
            'id_card_number.min' => 'Nomor KTP / Identitas minimal 6 karakter.',
            'id_card_number.max' => 'Nomor KTP / Identitas maksimal 30 karakter.',
        ]);

        $existingNik = trim((string) ($user->id_card_number ?? ''));
        $hasSubmittedNik = $request->has('id_card_number');
        $incomingNik = trim((string) ($validated['id_card_number'] ?? ''));

        // Kebijakan 3C: No. KTP/NIK hanya boleh diisi satu kali; terkunci setelah terisi.
        if ($existingNik !== '') {
            if ($hasSubmittedNik && $incomingNik !== $existingNik) {
                throw ValidationException::withMessages([
                    'id_card_number' => 'Nomor KTP (NIK) hanya dapat diisi satu kali dan sudah terkunci untuk keamanan data.',
                ]);
            }
            $finalNik = $existingNik;
        } else {
            $finalNik = $incomingNik !== '' ? $incomingNik : null;
        }

        $user->update([
            'name' => trim($validated['name']),
            'phone' => trim($validated['phone']),
            'id_card_number' => $finalNik,
        ]);

        return response()->json([
            'message' => 'Informasi akun berhasil diperbarui.',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * DELETE /api/me
     * Hapus akun sendiri dengan metode Soft Delete (deleted_at) agar integritas relasi
     * tabel transaksi/ulasan tetap terjaga. Wajib konfirmasi password.
     */
    public function destroyAccount(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'password' => ['required', 'string'],
        ], [
            'password.required' => 'Kata sandi wajib diisi untuk konfirmasi penghapusan akun.',
        ]);

        if (! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => 'Kata sandi yang Anda masukkan salah.',
            ]);
        }

        DB::transaction(function () use ($user) {
            $locked = User::lockForUpdate()->findOrFail($user->id);

            $ongoingCount = $locked->rentals()
                ->whereIn('status', ['pending', 'approved', 'active'])
                ->count();
            $pendingRefundCount = $locked->rentals()
                ->where('status', 'cancelled')
                ->where('dp_refund_status', 'pending')
                ->count();

            $blockReason = $this->resolveDeleteBlockReason($locked, $ongoingCount, $pendingRefundCount);
            if ($blockReason !== null) {
                throw ValidationException::withMessages([
                    'account' => $blockReason,
                ]);
            }

            // Cabut seluruh token akses Sanctum sebelum soft delete
            $locked->tokens()->delete();
            $locked->delete();
        });

        return response()->json([
            'message' => 'Akun Anda berhasil dihapus secara aman. Terima kasih telah menggunakan JimbaranDrive.',
        ]);
    }

    /**
     * POST /api/logout  (hapus token yang sedang dipakai)
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil logout.']);
    }

    private function resolveDeleteBlockReason(User $user, int $ongoingRentals, int $pendingRefunds): ?string
    {
        if ($user->isAdmin()) {
            return 'Akun Administrator tidak dapat dihapus melalui halaman profil.';
        }

        if ($ongoingRentals > 0) {
            return 'Akun tidak dapat dihapus karena masih memiliki pesanan sewa yang sedang aktif, disetujui, atau menunggu pembayaran DP.';
        }

        if ($pendingRefunds > 0) {
            return 'Akun tidak dapat dihapus karena masih terdapat proses pengembalian dana (refund DP) yang belum selesai.';
        }

        return null;
    }
}
