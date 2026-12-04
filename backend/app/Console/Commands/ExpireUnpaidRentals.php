<?php

namespace App\Console\Commands;

use App\Models\Rental;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUnpaidRentals extends Command
{
    protected $signature = 'rentals:expire-unpaid';

    protected $description = 'Batalkan otomatis pesanan sewa pending yang melewati batas waktu pembayaran DP';

    public function handle(): int
    {
        $expiryMinutes = max(1, (int) config('rental.dp_expiry_minutes', 120));
        $cutoff = now()->subMinutes($expiryMinutes);

        $candidateIds = Rental::query()
            ->where('status', 'pending')
            ->where('created_at', '<=', $cutoff)
            ->whereDoesntHave('payments', function ($query) {
                $query->whereIn('status', ['pending', 'verified']);
            })
            ->pluck('id');

        $cancelledCount = 0;

        foreach ($candidateIds as $rentalId) {
            $cancelled = DB::transaction(function () use ($rentalId, $expiryMinutes) {
                $rental = Rental::query()->lockForUpdate()->find($rentalId);

                if (! $rental || $rental->status !== 'pending') {
                    return false;
                }

                if ($rental->created_at->greaterThan(now()->subMinutes($expiryMinutes))) {
                    return false;
                }

                if ($rental->payments()->whereIn('status', ['pending', 'verified'])->exists()) {
                    return false;
                }

                $rental->update([
                    'status' => 'cancelled',
                    'cancellation_reason' => 'Dibatalkan otomatis: DP tidak dibayar',
                    'dp_refund_status' => 'none',
                    'dp_refund_amount' => 0,
                    'cancelled_at' => now(),
                ]);

                return true;
            });

            if ($cancelled) {
                $cancelledCount++;
            }
        }

        $this->info("Cancelled {$cancelledCount} unpaid pending rental(s).");

        return self::SUCCESS;
    }
}
