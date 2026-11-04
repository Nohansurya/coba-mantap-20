<?php

namespace App\Models;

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
    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'subtotal' => 'decimal:2',
            'handed_over_at' => 'datetime',
            'handover_checklist' => 'array',
        ];
    }

    public function rental(): BelongsTo
    {
        return $this->belongsTo(Rental::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function handedOverBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handed_over_by');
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