<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HandoverRentalRequest;
use App\Http\Requests\StoreRentalRequest;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\Vehicle;
use App\Services\RentalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class RentalController extends Controller
{
    private const RENTAL_RELATIONS = [
        'items.vehicle',
        'items.addons',
        'items.returnRecord',
        'payments',
        'cancelledBy:id,name',
        'dpRefundedBy:id,name',
    ];

    /**
     * GET /api/addons  (publik) - daftar add-on + persentase DP untuk frontend.
     */
    public function addons(): JsonResponse
    {
        $addons = collect(config('rental.addons'))
            ->map(fn (array $addon, string $code) => [
                'code' => $code,
                'name' => $addon['name'],
                'price_per_day' => $addon['price_per_day'],
            ])
            ->values()
            ->all();

        return response()->json([
            'data' => $addons,
            'dp_percent' => config('rental.dp_percent'),
        ]);
    }

    /**
     * GET /api/rentals - riwayat sewa milik user yang login.
     */
    public function index(Request $request): JsonResponse
    {
        $rentals = $request->user()
            ->rentals()
            ->with(self::RENTAL_RELATIONS)
            ->latest('id')
            ->paginate(10);

        return response()->json($rentals);
    }

    /**
     * POST /api/rentals - checkout keranjang.
     */
    public function store(StoreRentalRequest $request, RentalService $service): JsonResponse
    {
        $rental = $service->checkout($request->user(), $request->validated());

        return response()->json($rental, 201);
    }

    /**
     * GET /api/rentals/{rental}
     * Customer hanya boleh melihat miliknya (selain itu 404). Admin boleh semua.
     */
    public function show(Request $request, Rental $rental): JsonResponse
    {
        $this->ensureCanAccess($request, $rental);

        return response()->json(
            $rental->load(array_merge(['user', 'items.review'], self::RENTAL_RELATIONS))
        );
    }

    /**
     * PUT /api/rentals/{rental}/cancel - hanya milik sendiri & masih pending (belum verifikasi DP).
     */
    public function cancel(Request $request, Rental $rental): JsonResponse
    {
        abort_unless($rental->user_id === $request->user()->id, 404);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($request, $rental, $data) {
            $locked = Rental::lockForUpdate()->findOrFail($rental->id);

            if ($locked->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya sewa berstatus pending yang bisa dibatalkan langsung. Untuk booking yang DP-nya sudah terverifikasi, silakan ajukan permohonan pembatalan ke admin.',
                ]);
            }

            $locked->update([
                'status' => 'cancelled',
                'cancellation_reason' => $data['reason'] ?? 'Dibatalkan langsung oleh penyewa sebelum verifikasi DP.',
                'dp_refund_status' => 'none',
                'dp_refund_amount' => 0,
                'cancelled_by' => $request->user()->id,
                'cancelled_at' => now(),
            ]);
        });

        return response()->json($rental->fresh()->load(self::RENTAL_RELATIONS));
    }

    /**
     * POST /api/rentals/{rental}/cancel-request
     * Customer mengajukan pembatalan untuk booking berstatus 'approved' (DP sudah terverifikasi).
     * Aturan DP saat pengajuan disetujui admin:
     * - Diajukan >= 24 jam (H-1) sebelum waktu serah terima paling awal: refund 50% DP (wajib isi rekening bank).
     * - Diajukan < 24 jam sebelum serah terima: DP hangus 100%.
     */
    public function requestCancellation(Request $request, Rental $rental): JsonResponse
    {
        abort_unless($rental->user_id === $request->user()->id, 404);

        $request->validate([
            'reason' => ['required', 'string', 'min:10', 'max:500'],
            'accept_dp_forfeiture' => ['required', 'accepted'],
        ], [
            'reason.required' => 'Alasan pengajuan pembatalan wajib diisi.',
            'reason.min' => 'Jelaskan alasan pembatalan minimal 10 karakter agar dapat dipertimbangkan admin.',
            'accept_dp_forfeiture.required' => 'Anda wajib menyetujui ketentuan pengembalian DP pembatalan.',
            'accept_dp_forfeiture.accepted' => 'Anda wajib menyetujui ketentuan pengembalian DP pembatalan.',
        ]);

        $updatedRental = DB::transaction(function () use ($request, $rental) {
            $locked = Rental::with(['items', 'payments'])->lockForUpdate()->findOrFail($rental->id);

            if ($locked->status === 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan masih menunggu DP dan dapat langsung dibatalkan tanpa pengajuan.',
                ]);
            }

            if ($locked->status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => 'Pengajuan pembatalan hanya dapat dilakukan sebelum kendaraan diserahterimakan.',
                ]);
            }

            if ($locked->cancellation_status === 'requested') {
                throw ValidationException::withMessages([
                    'cancellation_status' => 'Pengajuan pembatalan untuk pesanan ini sedang menunggu tinjauan admin.',
                ]);
            }

            $requestedAt = now();
            $verifiedDp = (float) $locked->payments
                ->where('payment_type', 'dp')
                ->where('status', 'verified')
                ->sum('amount');

            $isEligible = $verifiedDp > 0 && $locked->isRefundEligibleAt($requestedAt);
            $refundPercent = (int) config('rental.cancellation_refund_percent', 50);
            $refundAmount = $isEligible ? round($verifiedDp * $refundPercent / 100, 2) : 0.0;

            $bankData = [
                'refund_bank_name' => null,
                'refund_account_number' => null,
                'refund_account_holder' => null,
            ];

            if ($isEligible) {
                $bankValidated = $request->validate([
                    'refund_bank_name' => ['required', 'string', 'min:2', 'max:80'],
                    'refund_account_number' => ['required', 'string', 'regex:/^[0-9\-\s]{6,30}$/'],
                    'refund_account_holder' => ['required', 'string', 'min:3', 'max:120'],
                ], [
                    'refund_bank_name.required' => 'Nama bank tujuan refund wajib diisi karena pembatalan diajukan >= H-1.',
                    'refund_account_number.required' => 'Nomor rekening bank wajib diisi.',
                    'refund_account_number.regex' => 'Nomor rekening bank harus terdiri dari 6-30 digit angka.',
                    'refund_account_holder.required' => 'Nama pemilik rekening bank wajib diisi.',
                ]);

                $bankData = [
                    'refund_bank_name' => trim($bankValidated['refund_bank_name']),
                    'refund_account_number' => trim($bankValidated['refund_account_number']),
                    'refund_account_holder' => trim($bankValidated['refund_account_holder']),
                ];
            }

            $locked->update([
                'cancellation_status' => 'requested',
                'cancellation_reason' => trim((string) $request->input('reason')),
                'cancellation_admin_note' => null,
                'cancellation_requested_at' => $requestedAt,
                'refund_eligible' => $isEligible,
                'dp_refund_status' => 'none',
                'dp_refund_amount' => $refundAmount,
                'refund_bank_name' => $bankData['refund_bank_name'],
                'refund_account_number' => $bankData['refund_account_number'],
                'refund_account_holder' => $bankData['refund_account_holder'],
            ]);

            return $locked->fresh();
        });

        $msg = $updatedRental->refund_eligible
            ? 'Pengajuan pembatalan (>= H-1) berhasil dikirim. Jika disetujui admin, 50% DP akan direfund ke rekening Anda.'
            : 'Pengajuan pembatalan (< 24 jam sebelum serah terima) berhasil dikirim. Jika disetujui admin, DP hangus 100%.';

        return response()->json([
            'message' => $msg,
            'data' => $updatedRental->load(array_merge(['user'], self::RENTAL_RELATIONS)),
        ]);
    }

    // =========================================================================
    // KHUSUS OPERASIONAL ADMINISTRATOR
    // =========================================================================

    /**
     * GET /api/admin/rentals  (khusus admin)
     * Menampilkan semua transaksi sewa dengan filter status, pengajuan batal, refund pending, & paginasi.
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $cancellationStatus = $request->query('cancellation_status');
        $dpRefundStatus = $request->query('dp_refund_status');
        $search = $request->query('q');
        $perPage = (int) $request->query('per_page', 10);

        $query = Rental::query()
            ->with(array_merge(['user'], self::RENTAL_RELATIONS))
            ->latest('id');

        if (! empty($status)) {
            $query->where('status', $status);
        }

        if (! empty($cancellationStatus)) {
            $query->where('cancellation_status', $cancellationStatus);
        } elseif ($request->boolean('exclude_cancellation_requested')) {
            $query->where(function ($q) {
                $q->whereNull('cancellation_status')
                  ->orWhere('cancellation_status', '!=', 'requested');
            });
        }

        if (! empty($dpRefundStatus)) {
            $query->where('dp_refund_status', $dpRefundStatus);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_code', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        $paginated = $query->paginate($perPage);
        $requestedCount = Rental::where('status', 'approved')
            ->where('cancellation_status', 'requested')
            ->count();
        $pendingRefundCount = Rental::where('status', 'cancelled')
            ->where('dp_refund_status', 'pending')
            ->count();

        return response()->json(array_merge($paginated->toArray(), [
            'cancellation_requested_count' => $requestedCount,
            'pending_refund_count' => $pendingRefundCount,
        ]));
    }

    /**
     * PUT /api/admin/rentals/{rental}/cancellation-decision (khusus admin)
     * Admin menyetujui atau menolak pengajuan pembatalan dari penyewa.
     * Bila disetujui dan memenuhi syarat >= H-1 saat diajukan, status refund menjadi 'pending'
     * untuk dilanjutkan pada tahap transfer refund 50% DP.
     */
    public function reviewCancellation(Request $request, Rental $rental): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'admin_note' => [
                Rule::requiredIf($request->input('decision') === 'reject'),
                'nullable',
                'string',
                'min:5',
                'max:500',
            ],
        ], [
            'admin_note.required' => 'Alasan penolakan pembatalan wajib diisi untuk penyewa.',
            'admin_note.min' => 'Catatan admin minimal 5 karakter.',
        ]);

        $updated = DB::transaction(function () use ($request, $rental, $data) {
            $locked = Rental::with('payments')->lockForUpdate()->findOrFail($rental->id);

            if ($locked->status !== 'approved' || $locked->cancellation_status !== 'requested') {
                throw ValidationException::withMessages([
                    'cancellation_status' => 'Tidak ada pengajuan pembatalan aktif yang menunggu persetujuan pada pesanan ini.',
                ]);
            }

            if ($data['decision'] === 'approve') {
                $verifiedDp = (float) $locked->payments
                    ->where('payment_type', 'dp')
                    ->where('status', 'verified')
                    ->sum('amount');

                $shouldRefund = $locked->refund_eligible && (float) $locked->dp_refund_amount > 0 && $verifiedDp > 0;
                $dpRefundStatus = $shouldRefund ? 'pending' : ($verifiedDp > 0 ? 'forfeited' : 'none');

                $defaultNote = $shouldRefund
                    ? 'Pengajuan pembatalan disetujui (>= H-1). Refund 50% DP menunggu proses transfer oleh admin.'
                    : 'Pengajuan pembatalan disetujui (< 24 jam sebelum serah terima). DP hangus 100%.';

                $locked->update([
                    'status' => 'cancelled',
                    'cancellation_status' => 'approved',
                    'cancellation_admin_note' => ! empty($data['admin_note']) ? trim($data['admin_note']) : $defaultNote,
                    'dp_refund_status' => $dpRefundStatus,
                    'dp_refund_amount' => $shouldRefund ? $locked->dp_refund_amount : 0,
                    'cancelled_by' => $request->user()->id,
                    'cancelled_at' => now(),
                ]);

                Payment::where('rental_id', $locked->id)
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'rejected',
                        'verified_by' => $request->user()->id,
                        'reject_reason' => 'Pembayaran ditolak otomatis karena pembatalan booking disetujui.',
                    ]);
            } else {
                $locked->update([
                    'cancellation_status' => 'rejected',
                    'cancellation_admin_note' => trim($data['admin_note']),
                    'refund_eligible' => false,
                    'dp_refund_status' => 'none',
                    'dp_refund_amount' => 0,
                ]);
            }

            return $locked->fresh();
        });

        $message = $data['decision'] === 'reject'
            ? 'Pengajuan pembatalan ditolak. Pesanan tetap berjalan sesuai jadwal.'
            : ($updated->dp_refund_status === 'pending'
                ? 'Pengajuan pembatalan disetujui. Silakan transfer refund 50% DP dan unggah bukti transfer.'
                : 'Pengajuan pembatalan disetujui. Jadwal unit dibebaskan dan DP hangus 100%.');

        return response()->json([
            'message' => $message,
            'data' => $updated->load(array_merge(['user'], self::RENTAL_RELATIONS)),
        ]);
    }

    /**
     * POST /api/admin/rentals/{rental}/complete-refund (khusus admin, Tahap 2)
     * Admin mengunggah bukti transfer pengembalian 50% DP dan menandai refund selesai.
     */
    public function completeRefund(Request $request, Rental $rental): JsonResponse
    {
        $data = $request->validate([
            'refund_proof' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
            'refund_note' => ['nullable', 'string', 'max:500'],
        ], [
            'refund_proof.required' => 'Bukti transfer pengembalian DP wajib diunggah.',
            'refund_proof.mimes' => 'Bukti transfer harus berformat JPG, PNG, atau PDF.',
            'refund_proof.max' => 'Ukuran file maksimal 2 MB.',
        ]);

        $updated = DB::transaction(function () use ($request, $rental, $data) {
            $locked = Rental::lockForUpdate()->findOrFail($rental->id);

            if ($locked->status !== 'cancelled' || $locked->dp_refund_status !== 'pending') {
                throw ValidationException::withMessages([
                    'dp_refund_status' => 'Pesanan ini tidak sedang menunggu penyelesaian transfer refund DP.',
                ]);
            }

            $proofPath = $request->file('refund_proof')->store('refund-proofs', 'public');

            $locked->update([
                'dp_refund_status' => 'refunded',
                'dp_refund_proof' => $proofPath,
                'dp_refund_note' => ! empty($data['refund_note'])
                    ? trim($data['refund_note'])
                    : 'Refund 50% DP telah ditransfer ke rekening bank penyewa.',
                'dp_refunded_by' => $request->user()->id,
                'dp_refunded_at' => now(),
            ]);

            return $locked->fresh();
        });

        return response()->json([
            'message' => 'Bukti transfer refund 50% DP berhasil disimpan dan pengembalian dana selesai.',
            'data' => $updated->load(array_merge(['user'], self::RENTAL_RELATIONS)),
        ]);
    }

    /**
     * PUT /api/admin/rentals/{rental}/force-cancel (khusus admin)
     * Admin membatalkan transaksi secara langsung tanpa pengajuan user (misal transaksi tidak sah) -> 0% refund.
     */
    public function adminCancel(Request $request, Rental $rental): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ], [
            'reason.required' => 'Alasan pembatalan oleh admin wajib diisi.',
            'reason.min' => 'Alasan pembatalan minimal 5 karakter.',
        ]);

        DB::transaction(function () use ($request, $rental, $data) {
            $locked = Rental::with('payments')->lockForUpdate()->findOrFail($rental->id);

            if (! in_array($locked->status, ['pending', 'approved'], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya transaksi yang belum serah terima (pending/approved) yang dapat dibatalkan langsung oleh admin. Untuk unit yang sedang disewa, catat pengembalian fisik terlebih dahulu.',
                ]);
            }

            $verifiedDp = (float) $locked->payments
                ->where('payment_type', 'dp')
                ->where('status', 'verified')
                ->sum('amount');

            $reason = trim($data['reason']);

            $locked->update([
                'status' => 'cancelled',
                'cancellation_status' => 'admin_cancelled',
                'cancellation_admin_note' => $reason,
                'refund_eligible' => false,
                'dp_refund_status' => $verifiedDp > 0 ? 'forfeited' : 'none',
                'dp_refund_amount' => 0,
                'cancelled_by' => $request->user()->id,
                'cancelled_at' => now(),
            ]);

            Payment::where('rental_id', $locked->id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'rejected',
                    'verified_by' => $request->user()->id,
                    'reject_reason' => 'Dibatalkan oleh admin: ' . $reason,
                ]);
        });

        return response()->json([
            'message' => 'Transaksi berhasil dibatalkan oleh admin (0% refund) dan jadwal armada telah dibebaskan.',
            'data' => $rental->fresh()->load(array_merge(['user'], self::RENTAL_RELATIONS)),
        ]);
    }

    /**
     * PUT /api/admin/rentals/{rental}/handover  (khusus admin)
     * Serah terima armada fisik dengan checklist per unit:
     * - Hanya boleh setelah memasuki waktu mulai sewa (start_date <= now)
     * - Tidak boleh jika ada pengajuan pembatalan menunggu tinjauan admin
     */
    public function handover(HandoverRentalRequest $request, Rental $rental): JsonResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($request, $rental, $data) {
            $locked = Rental::lockForUpdate()->findOrFail($rental->id);

            if ($locked->status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya pesanan sewa berstatus disetujui (approved) dengan pembayaran DP terverifikasi yang dapat diserahterimakan.',
                ]);
            }

            if ($locked->cancellation_status === 'requested') {
                throw ValidationException::withMessages([
                    'cancellation_status' => 'Terdapat pengajuan pembatalan dari penyewa yang menunggu tinjauan admin. Tinjau pengajuan terlebih dahulu sebelum melakukan serah terima.',
                ]);
            }

            $items = $locked->items()->get()->keyBy('id');

            $dikirim = collect($data['items'])
                ->pluck('rental_item_id')->map(fn ($id) => (int) $id)->sort()->values()->all();
            $seharusnya = $items->keys()->map(fn ($id) => (int) $id)->sort()->values()->all();

            if ($dikirim !== $seharusnya) {
                throw ValidationException::withMessages([
                    'items' => 'Checklist serah terima harus diisi untuk semua unit pada pesanan ini.',
                ]);
            }

            $notYetDue = $items->first(fn ($item) => $item->start_date && $item->start_date->greaterThan(now()));
            if ($notYetDue) {
                throw ValidationException::withMessages([
                    'start_date' => "Serah terima belum dapat dilakukan sebelum waktu mulai sewa ({$notYetDue->start_date->format('d/m/Y H:i')} WITA).",
                ]);
            }

            foreach ($data['items'] as $row) {
                $items[(int) $row['rental_item_id']]->update([
                    'status' => 'active',
                    'handed_over_at' => now(),
                    'handed_over_by' => $request->user()->id,
                    'handover_checklist' => $row['checklist'],
                ]);
            }

            $locked->update(['status' => 'active']);

            Vehicle::whereIn('id', $items->pluck('vehicle_id'))->update([
                'status' => 'rented',
                'ready_at' => null,
            ]);
        });

        return response()->json([
            'message' => 'Serah terima armada berhasil. Status pesanan kini aktif.',
            'data' => $rental->fresh(array_merge(['user'], self::RENTAL_RELATIONS)),
        ]);
    }

    private function ensureCanAccess(Request $request, Rental $rental): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || $rental->user_id === $user->id, 404);
    }
}
