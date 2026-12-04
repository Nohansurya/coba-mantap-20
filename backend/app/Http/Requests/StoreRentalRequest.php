<?php

namespace App\Http\Requests;

use App\Models\RentalItem;
use Carbon\Carbon;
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
     *     { "vehicle_id": 1, "start_date": "2026-12-05 09:00", "end_date": "2026-12-08 09:00", "addons": ["driver"] }
     *   ]
     * }
     */
    public function rules(): array
    {
        $datetimeRegex = '/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?$/';

        return [
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:10'],
            'items.*.vehicle_id' => ['required', 'integer', Rule::exists('vehicles', 'id')->whereNull('deleted_at')],
            'items.*.start_date' => ['required', 'string', 'regex:' . $datetimeRegex, 'date'],
            'items.*.end_date' => ['required', 'string', 'regex:' . $datetimeRegex, 'date'],
            'items.*.addons' => ['nullable', 'array'],
            'items.*.addons.*' => ['string', Rule::in(array_keys(config('rental.addons')))],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Keranjang tidak boleh kosong.',
            'items.*.vehicle_id.exists' => 'Kendaraan tidak ditemukan.',
            'items.*.start_date.regex' => 'Format waktu mulai harus menyertakan tanggal dan jam (YYYY-MM-DD HH:MM).',
            'items.*.end_date.regex' => 'Format waktu selesai harus menyertakan tanggal dan jam (YYYY-MM-DD HH:MM).',
            'items.*.addons.*.in' => 'Add-on tidak dikenali.',
        ];
    }

    /**
     * Validasi aturan datetime WITA:
     * - Jam operasional 07:00 - 21:00 WITA untuk waktu mulai & kembali.
     * - Pemesanan minimal 2 jam dari waktu sekarang (same-day lead time).
     * - end_date harus setelah start_date (boleh < 24 jam).
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $items = $this->input('items');

                if (! is_array($items)) {
                    return;
                }

                $tz = config('app.timezone', 'Asia/Makassar');
                $openMinutes = ((int) config('rental.operating_start_hour', 7)) * 60;
                $closeMinutes = ((int) config('rental.operating_end_hour', 21)) * 60;
                $leadHours = (int) config('rental.min_same_day_lead_hours', 2);
                $maxDays = max(1, (int) config('rental.max_days', 30));
                $maxAdvanceDays = max(1, (int) config('rental.max_advance_days', 365));
                $maxPending = max(1, (int) config('rental.max_pending_per_user', 3));

                $nowTz = now($tz)->startOfMinute();
                $minStart = $nowTz->copy()->addHours($leadHours);
                $maxAdvanceStart = $nowTz->copy()->addDays($maxAdvanceDays);

                if ($this->user() && $this->user()->rentals()->where('status', 'pending')->count() >= $maxPending) {
                    $validator->errors()->add(
                        'items',
                        "Anda memiliki maksimal {$maxPending} pesanan menunggu pembayaran DP. Selesaikan atau batalkan pesanan sebelumnya terlebih dahulu."
                    );
                }

                foreach ($items as $i => $item) {
                    $startRaw = $item['start_date'] ?? null;
                    $endRaw = $item['end_date'] ?? null;

                    $hasStart = is_string($startRaw) && ! $validator->errors()->has("items.$i.start_date");
                    $hasEnd = is_string($endRaw) && ! $validator->errors()->has("items.$i.end_date");

                    $start = null;
                    $end = null;

                    if ($hasStart) {
                        try {
                            $start = Carbon::parse($startRaw, $tz)->setTimezone($tz)->startOfMinute();
                        } catch (\Throwable) {
                            $validator->errors()->add("items.$i.start_date", 'Waktu mulai sewa tidak valid.');
                            $start = null;
                        }
                    }

                    if ($hasEnd) {
                        try {
                            $end = Carbon::parse($endRaw, $tz)->setTimezone($tz)->startOfMinute();
                        } catch (\Throwable) {
                            $validator->errors()->add("items.$i.end_date", 'Waktu selesai sewa tidak valid.');
                            $end = null;
                        }
                    }

                    if ($start) {
                        $startMinutes = ($start->hour * 60) + $start->minute;
                        if ($startMinutes < $openMinutes || $startMinutes > $closeMinutes) {
                            $validator->errors()->add(
                                "items.$i.start_date",
                                'Jam pengambilan armada hanya melayani pukul 07:00 - 21:00 WITA.'
                            );
                        } elseif ($start->lessThan($minStart)) {
                            $validator->errors()->add(
                                "items.$i.start_date",
                                "Waktu pengambilan minimal {$leadHours} jam dari sekarang."
                            );
                        } elseif ($start->greaterThan($maxAdvanceStart)) {
                            $validator->errors()->add(
                                "items.$i.start_date",
                                "Pemesanan hanya dapat dilakukan maksimal {$maxAdvanceDays} hari ke depan."
                            );
                        }
                    }

                    if ($end) {
                        $endMinutes = ($end->hour * 60) + $end->minute;
                        if ($endMinutes < $openMinutes || $endMinutes > $closeMinutes) {
                            $validator->errors()->add(
                                "items.$i.end_date",
                                'Jam pengembalian armada hanya melayani pukul 07:00 - 21:00 WITA.'
                            );
                        }
                    }

                    if ($start && $end && $end->lessThanOrEqualTo($start)) {
                        $validator->errors()->add(
                            "items.$i.end_date",
                            'Waktu selesai sewa harus setelah waktu mulai sewa.'
                        );
                    } elseif ($start && $end && RentalItem::computeBillingDays($start, $end) > $maxDays) {
                        $validator->errors()->add(
                            "items.$i.end_date",
                            "Durasi sewa maksimal {$maxDays} hari."
                        );
                    }
                }
            },
        ];
    }
}
