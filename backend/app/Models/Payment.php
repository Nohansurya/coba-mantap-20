<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable([
    'rental_id', 'payment_type', 'payment_method', 'amount',
    'payment_proof', 'status', 'verified_by', 'reject_reason',
])]
class Payment extends Model
{
    /**
     * Ikut ditampilkan di JSON: URL publik bukti pembayaran.
     */
    protected $appends = ['proof_url'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
        ];
    }

    protected function proofUrl(): Attribute
    {
        return Attribute::get(
            fn () => $this->payment_proof ? Storage::disk('public')->url($this->payment_proof) : null
        );
    }

    public function rental(): BelongsTo
    {
        return $this->belongsTo(Rental::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by')->withTrashed();
    }
}
