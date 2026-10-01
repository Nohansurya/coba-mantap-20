<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreRentalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route sudah dilindungi auth:sanctum
    }

    /**
     * Contoh body:
     * {
     *   "notes": "Jemput di bandara",
     *   "items": [
     *     { "vehicle_id": 1, "start_date": "2026-10-05", "end_date": "2026-10-08", "addons": ["driver"] }
     *   ]
     * }
     */
    public function rules(): array
    {
        return [
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:10'],
            'items.*.vehicle_id' => ['required', 'integer', 'exists:vehicles,id'],
            'items.*.start_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'items.*.end_date' => ['required', 'date_format:Y-m-d'],
            'items.*.addons' => ['nullable', 'array'],
            'items.*.addons.*' => ['string', Rule::in(array_keys(config('rental.addons')))],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Keranjang tidak boleh kosong.',
            'items.*.vehicle_id.exists' => 'Kendaraan tidak ditemukan.',
            'items.*.start_date.after_or_equal' => 'Tanggal mulai tidak boleh sebelum hari ini.',
            'items.*.addons.*.in' => 'Add-on tidak dikenali.',
        ];
    }

    /**
     * end_date harus SETELAH start_date (minimal sewa 1 hari).
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $items = $this->input('items');

                if (! is_array($items)) {
                    return;
                }

                foreach ($items as $i => $item) {
                    $start = $item['start_date'] ?? null;
                    $end = $item['end_date'] ?? null;

                    if (
                        is_string($start) && is_string($end)
                        && ! $validator->errors()->has("items.$i.start_date")
                        && ! $validator->errors()->has("items.$i.end_date")
                        && $end <= $start
                    ) {
                        $validator->errors()->add("items.$i.end_date", 'Tanggal selesai harus setelah tanggal mulai.');
                    }
                }
            },
        ];
    }
}
