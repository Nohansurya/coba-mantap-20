<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable(['category_id', 'name', 'license_plate', 'daily_rate', 'status', 'ready_at', 'image_url'])]
class Vehicle extends Model
{
    use SoftDeletes;

    public const POST_RETURN_INSPECTION_HOURS = 24;

    protected function casts(): array
    {
        return [
            'daily_rate' => 'decimal:2',
            'ready_at' => 'datetime:Y-m-d\TH:i:sP',
        ];
    }

    /**
     * Aktifkan kembali secara otomatis unit berstatus 'inspection' yang sudah
     * melewati batas konfirmasi 24 jam tanpa perubahan ke 'maintenance'.
     */
    public static function syncExpiredInspections(): int
    {
        return static::query()
            ->where('status', 'inspection')
            ->whereNotNull('ready_at')
            ->where('ready_at', '<=', now())
            ->update([
                'status' => 'available',
                'ready_at' => null,
            ]);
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