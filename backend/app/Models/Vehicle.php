<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/*
 * STUB SEMENTARA - jangan di-commit kalau Anggota 1 sudah punya Vehicle.php.
 * Hanya agar kode checkout bisa dijalankan sebelum PR model Vehicle ter-merge.
 */
#[Fillable(['category_id', 'name', 'license_plate', 'daily_rate', 'status', 'image_url'])]
class Vehicle extends Model
{
    protected function casts(): array
    {
        return [
            'daily_rate' => 'decimal:2',
        ];
    }

    public function rentalItems(): HasMany
    {
        return $this->hasMany(RentalItem::class);
    }
}