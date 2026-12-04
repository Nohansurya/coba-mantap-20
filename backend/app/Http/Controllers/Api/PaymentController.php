<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePaymentRequest;
use App\Models\Payment;
use App\Models\Rental;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentController extends Controller
{
    /**
     * POST /api/payments - customer mengirim pembayaran (DP / pelunasan).
     *
     * Aturan:
     *  - dp         : nominal = grand_total x dp_percent%. Hanya boleh 1 DP aktif (pending/verified).
     *  - settlement : nominal = grand_total - total pembayaran yang sudah verified.
     *                 Butuh DP verified & tidak boleh ada pelunasan pending.
     *  - Invoice cancelled / completed tidak bisa dibayar.
     */
    public function store(StorePaymentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $payment = DB::transaction(function () use ($request, $data) {
            // Kunci baris invoice supaya dua request bersamaan tidak lolos cek duplikat.
            $rental = Rental::where('user_id', $request->user()->id)
                ->whereKey($data['rental_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($rental->status, ['cancelled', 'completed'], true)) {
                $this->fail('rental_id', 'Invoice ini sudah '.($rental->status === 'cancelled' ? 'dibatalkan' : 'selesai').' dan tidak bisa dibayar.');
            }

            $existing = $rental->payments()->get();
            $amount = $data['payment_type'] === 'dp'
                ? $this->dpAmount($rental, $existing)
                : $this->settlementAmount($rental, $existing);

            $proofPath = $request->hasFile('payment_proof')
                ? $request->file('payment_proof')->store('payment-proofs', 'public')
                : null;

            return $rental->payments()->create([
                'payment_type' => $data['payment_type'],
                'payment_method' => $data['payment_method'],
                'amount' => $amount,
                'payment_proof' => $proofPath,
                'status' => 'pending',
            ]);
        });

        return response()->json($payment, 201);
    }

    /**
     * GET /api/admin/payments?status=pending&q=...  - antrean verifikasi (default: pending).
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', 'in:all,pending,verified,rejected'],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $status = $request->has('status')
            ? (string) $request->query('status')
            : 'pending';
        $search = trim((string) $request->query('q', ''));

        $query = Payment::with(['rental.user', 'rental.items.vehicle'])
            ->oldest('id');

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($sub) use ($search) {
                $sub->where('payment_method', 'like', "%{$search}%")
                    ->orWhere('payment_type', 'like', "%{$search}%")
                    ->orWhereHas('rental', function ($rq) use ($search) {
                        $rq->where('booking_code', 'like', "%{$search}%")
                            ->orWhereHas('user', function ($uq) use ($search) {
                                $uq->where('name', 'like', "%{$search}%")
                                    ->orWhere('email', 'like', "%{$search}%")
                                    ->orWhere('phone', 'like', "%{$search}%");
                            })
                            ->orWhereHas('items.vehicle', function ($vq) use ($search) {
                                $vq->where('name', 'like', "%{$search}%")
                                    ->orWhere('license_plate', 'like', "%{$search}%");
                            });
                    });
            });
        }

        return response()->json($query->paginate(15));
    }

    /**
     * PUT /api/admin/payments/{payment}/verify
     * DP yang terverifikasi otomatis menyetujui invoice (pending -> approved).
     */
    public function verify(Request $request, Payment $payment): JsonResponse
    {
        DB::transaction(function () use ($request, $payment) {
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            $this->ensurePending($payment);

            // Invoice bisa dibatalkan customer saat DP masih menunggu verifikasi.
            // Memverifikasi pembayarannya akan mencatat uang masuk untuk invoice yang sudah batal.
            $rental = Rental::whereKey($payment->rental_id)->lockForUpdate()->firstOrFail();
            if ($rental->status === 'cancelled') {
                $this->fail('status', 'Invoice sudah dibatalkan. Tolak pembayaran ini, jangan diverifikasi.');
            }

            $payment->update([
                'status' => 'verified',
                'verified_by' => $request->user()->id,
                'reject_reason' => null,
            ]);

            if ($payment->payment_type === 'dp') {
                Rental::where('id', $payment->rental_id)
                    ->where('status', 'pending')
                    ->update(['status' => 'approved']);
            }
        });

        return response()->json($payment->fresh()->load('rental'));
    }

    /**
     * PUT /api/admin/payments/{payment}/reject  (alasan wajib)
     */
    public function reject(Request $request, Payment $payment): JsonResponse
    {
        $data = $request->validate(['reject_reason' => ['required', 'string', 'max:500']]);

        DB::transaction(function () use ($request, $payment, $data) {
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            $this->ensurePending($payment);

            $payment->update([
                'status' => 'rejected',
                'verified_by' => $request->user()->id,
                'reject_reason' => $data['reject_reason'],
            ]);
        });

        return response()->json($payment->fresh()->load('rental'));
    }

    // ---------------------------------------------------------------- helpers

    private function dpAmount(Rental $rental, $existing): float
    {
        $hasActiveDp = $existing
            ->where('payment_type', 'dp')
            ->whereIn('status', ['pending', 'verified'])
            ->isNotEmpty();

        if ($hasActiveDp) {
            $this->fail('payment_type', 'DP untuk invoice ini sudah pernah diajukan.');
        }

        return round((float) $rental->grand_total * config('rental.dp_percent') / 100, 2);
    }

    private function settlementAmount(Rental $rental, $existing): float
    {
        $dpVerified = $existing
            ->where('payment_type', 'dp')
            ->where('status', 'verified')
            ->isNotEmpty();

        if (! $dpVerified) {
            $this->fail('payment_type', 'Pelunasan baru bisa diajukan setelah DP terverifikasi.');
        }

        if (in_array($rental->status, ['approved', 'active'], true)) {
            $this->fail(
                'payment_type',
                'Pelunasan tidak dapat dilakukan saat armada belum dikembalikan. Pelunasan wajib dilakukan di lokasi pengembalian bersama perhitungan denda (jika ada).'
            );
        }

        if ($existing->where('payment_type', 'settlement')->where('status', 'pending')->isNotEmpty()) {
            $this->fail('payment_type', 'Masih ada pelunasan yang menunggu verifikasi.');
        }

        $paid = (float) $existing
            ->whereIn('payment_type', ['dp', 'settlement'])
            ->where('status', 'verified')
            ->sum('amount');

        $remaining = round((float) $rental->grand_total - $paid, 2);

        if ($remaining <= 0) {
            $this->fail('payment_type', 'Invoice ini sudah lunas.');
        }

        return $remaining;
    }

    private function ensurePending(Payment $payment): void
    {
        if ($payment->status !== 'pending') {
            $this->fail('status', 'Pembayaran ini sudah diproses sebelumnya.');
        }
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}