<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Vehicle */
class VehicleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'license_plate' => $this->license_plate,
            'daily_rate' => (float) $this->daily_rate,
            'status' => $this->status,
            'ready_at' => $this->ready_at?->format('Y-m-d\TH:i:sP'),
            'image_url' => $this->image_url,
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            // null bila kendaraan belum punya ulasan
            'average_rating' => isset($attributes['average_rating'])
                ? round((float) $attributes['average_rating'], 1)
                : null,
            'reviews_count' => (int) ($attributes['reviews_count'] ?? 0),
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
        ];
    }
}