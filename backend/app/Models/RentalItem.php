<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'rental_id', 'vehicle_id', 'start_date', 'end_date', 'total_days', 'subtotal', 'status',
    'handed_over_at', 'handed_over_by', 'handover_checklist',
])]
class RentalItem extends Model
{
    public const BUFFER_HOURS = 24;

    protected function casts(): array
    {
        return [
            'start_date' => 'datetime:Y-m-d H:i',
            'end_date' => 'datetime:Y-m-d H:i',
            'subtotal' => 'decimal:2',
            'handed_over_at' => 'datetime',
            'handover_checklist' => 'array',
        ];
    }

    /**
     * Hitung jumlah hari tagihan: durasi < 24 jam dibulatkan menjadi 1 hari,
     * durasi > 24 jam dibulatkan ke atas per 24 jam.
     */
    public static function computeBillingDays(CarbonInterface $start, CarbonInterface $end): int
    {
        $minutes = max(0, (int) $start->diffInMinutes($end, false));

        return max(1, (int) ceil($minutes / 1440));
    }

    /**
     * Batas waktu sewa efektif sesuai tarif hari yang dibayar (Opsi 2):
     * max(end_date, start_date + total_days * 24 jam).
     */
    public static function computeEffectiveEnd(CarbonInterface $start, CarbonInterface $end, ?int $totalDays = null): Carbon
    {
        $days = max(1, $totalDays ?? self::computeBillingDays($start, $end));
        $paidUntil = Carbon::instance($start)->addDays($days);
        $endAt = Carbon::instance($end);

        return $endAt->greaterThan($paidUntil) ? $endAt : $paidUntil;
    }

    public function effectiveEndAt(): Carbon
    {
        return self::computeEffectiveEnd($this->start_date, $this->end_date, (int) $this->total_days);
    }

    /**
     * Waktu blokir kalender termasuk buffer 24 jam setelah sewa berakhir efektif.
     */
    public function blockedUntil(): Carbon
    {
        return $this->effectiveEndAt()->copy()->addHours(self::BUFFER_HOURS);
    }

    public function rental(): BelongsTo
    {
        return $this->belongsTo(Rental::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class)->withTrashed();
    }

    public function handedOverBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handed_over_by')->withTrashed();
    }

    public function addons(): HasMany
    {
        return $this->hasMany(RentalAddon::class);
    }

    public function returnRecord(): HasOne
    {
        return $this->hasOne(RentalReturn::class, 'rental_item_id');
    }

    public function review(): HasOne
    {
        return $this->hasOne(Review::class, 'rental_item_id');
    }
}