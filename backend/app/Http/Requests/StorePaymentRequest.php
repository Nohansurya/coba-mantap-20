<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route sudah dilindungi auth:sanctum
    }

    /**
     * Dikirim sebagai multipart/form-data.
     * Field "amount" sengaja tidak ada: nominal dihitung server.
     */
    public function rules(): array
    {
        return [
            // hanya boleh membayar invoice milik sendiri
            'rental_id' => [
                'required',
                'integer',
                Rule::exists('rentals', 'id')->where('user_id', $this->user()->id),
            ],
            'payment_type' => ['required', Rule::in(['dp', 'settlement'])],
            'payment_method' => ['required', Rule::in(['transfer', 'qris', 'cash'])],
            // bukti wajib kecuali pembayaran tunai
            'payment_proof' => ['required_unless:payment_method,cash', 'nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'rental_id.exists' => 'Invoice tidak ditemukan.',
            'payment_proof.required_unless' => 'Bukti pembayaran wajib diunggah (kecuali pembayaran tunai).',
            'payment_proof.max' => 'Ukuran bukti pembayaran maksimal 2 MB.',
            'payment_proof.mimes' => 'Bukti pembayaran harus berformat JPG, PNG, atau PDF.',
        ];
    }
}
