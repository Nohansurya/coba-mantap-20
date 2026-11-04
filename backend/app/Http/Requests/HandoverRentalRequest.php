<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Body untuk PUT /api/admin/rentals/{rental}/handover
 * {
 *   "items": [
 *     { "rental_item_id": 1,
 *       "checklist": { "fuel_level": "full", "body_condition": "baik",
 *                      "accessories_complete": true, "documents_complete": true,
 *                      "notes": "Helm 2 buah" } }
 *   ]
 * }
 */
class HandoverRentalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // akses admin sudah dijaga middleware 'admin' di routes
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.rental_item_id' => ['required', 'integer', 'distinct'],
            'items.*.checklist' => ['required', 'array'],
            'items.*.checklist.fuel_level' => ['required', Rule::in(['empty', 'quarter', 'half', 'three_quarter', 'full'])],
            'items.*.checklist.body_condition' => ['required', Rule::in(['baik', 'lecet', 'rusak'])],
            'items.*.checklist.accessories_complete' => ['required', 'boolean'],
            'items.*.checklist.documents_complete' => ['required', 'boolean'],
            'items.*.checklist.notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Checklist serah terima wajib diisi untuk setiap unit.',
            'items.*.rental_item_id.distinct' => 'Satu unit tidak boleh dikirim dua kali.',
            'items.*.checklist.fuel_level.required' => 'Level BBM wajib diisi.',
            'items.*.checklist.fuel_level.in' => 'Level BBM tidak valid.',
            'items.*.checklist.body_condition.required' => 'Kondisi bodi wajib diisi.',
            'items.*.checklist.body_condition.in' => 'Kondisi bodi harus baik, lecet, atau rusak.',
            'items.*.checklist.accessories_complete.required' => 'Kelengkapan aksesori wajib dikonfirmasi.',
            'items.*.checklist.documents_complete.required' => 'Kelengkapan dokumen wajib dikonfirmasi.',
            'items.*.checklist.notes.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}