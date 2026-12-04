<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'booking_code',
    'user_id',
    'grand_total',
    'status',
    'cancellation_status',
    'cancellation_reason',
    'cancellation_admin_note',
    'cancellation_requested_at',
    'refund_eligible',
    'dp_refund_status',
    'dp_refund_amount',
    'refund_bank_name',
    'refund_account_number',
    'refund_account_holder',
    'dp_refund_proof',
    'dp_refund_note',
    'dp_refunded_by',
    'dp_refunded_at',
    'cancelled_by',
    'cancelled_at',
    'notes',
])]
class Rental extends Model
{
    protected function casts(): array
    {
        return [
            'grand_total' => 'decimal:2',
            'refund_eligible' => 'boolean',
            'dp_refund_amount' => 'decimal:2',
            'cancellation_requested_at' => 'datetime:Y-m-d H:i',
            'dp_refunded_at' => 'datetime:Y-m-d H:i',
            'cancelled_at' => 'datetime:Y-m-d H:i',
        ];
    }

    public function earliestStartAt(): ?Carbon
    {
        $items = $this->relationLoaded('items') ? $this->items : $this->items()->get(['id', 'start_date']);
        $earliest = $items->pluck('start_date')->filter()->sortBy(fn ($d) => $d->getTimestamp())->first();

        return $earliest ? Carbon::instance($earliest) : null;
    }

    /**
     * Refund 50% DP berlaku bila pengajuan pembatalan dilakukan maksimal H-1 (24 jam)
     * sebelum jadwal mulai sewa paling awal pada pesanan ini.
     */
    public function isRefundEligibleAt(CarbonInterface $requestedAt): bool
    {
        $earliest = $this->earliestStartAt();
        if (! $earliest) {
            return false;
        }

        $minHours = (int) config('rental.cancellation_refund_min_hours', 24);

        return Carbon::instance($requestedAt)->lessThanOrEqualTo($earliest->copy()->subHours($minHours));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by')->withTrashed();
    }

    public function dpRefundedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dp_refunded_by')->withTrashed();
    }

    public function items(): HasMany
    {
        return $this->hasMany(RentalItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
