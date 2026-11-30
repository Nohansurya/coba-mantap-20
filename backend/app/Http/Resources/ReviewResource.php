<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Review */
class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'vehicle_id' => (int) $this->vehicle_id,
            'user_id' => (int) $this->user_id,
            'user_name' => $this->user?->name ?? 'Pengguna RentalBali',
            'rating' => (int) $this->rating,
            'comment' => $this->comment,
            'rental_item_id' => $this->rental_item_id ? (int) $this->rental_item_id : null,
            'is_verified' => ! is_null($this->rental_item_id),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
