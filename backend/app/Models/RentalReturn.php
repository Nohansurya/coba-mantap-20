<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['rental_item_id', 'return_date', 'late_hours', 'late_days', 'fine_amount', 'damage_notes'])]
class RentalReturn extends Model
{
    /**
     * Nama tabel eksplisit karena 'returns' adalah reserved keyword di PHP.
     */
    protected $table = 'returns';

    protected function casts(): array
    {
        return [
            'return_date' => 'datetime:Y-m-d H:i',
            'late_hours' => 'integer',
            'late_days' => 'integer',
            'fine_amount' => 'decimal:2',
        ];
    }

    public function rentalItem(): BelongsTo
    {
        return $this->belongsTo(RentalItem::class, 'rental_item_id');
    }
}
