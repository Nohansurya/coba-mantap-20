<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['category_id', 'name', 'license_plate', 'daily_rate', 'status', 'image_url'])]
class Vehicle extends Model
{
    protected function casts(): array
    {
        return [
            'daily_rate' => 'decimal:2',
        ];
    }

    /**
     * Kolom image_url di database boleh berisi:
     *  - URL penuh (https://...)            -> dipakai apa adanya
     *  - nama file (mis. "avanza.jpg")      -> dicari di public/images/vehicles/
     *  - kosong / file tidak ditemukan      -> gambar placeholder (tidak pernah "gambar rusak")
     * Nilai mentah di database tidak berubah; yang berubah hanya yang dikirim ke API.
     */
    protected function imageUrl(): Attribute
    {
        return Attribute::get(function (?string $value) {
            $placeholder = asset('images/vehicles/placeholder.svg');

            if (! $value) {
                return $placeholder;
            }

            if (str_starts_with($value, 'http://') || str_starts_with($value, 'https://')) {
                return $value;
            }

            $path = 'images/vehicles/'.ltrim($value, '/');

            return file_exists(public_path($path)) ? asset($path) : $placeholder;
        });
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function rentalItems(): HasMany
    {
        return $this->hasMany(RentalItem::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}