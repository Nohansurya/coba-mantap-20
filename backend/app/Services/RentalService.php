<?php

namespace App\Services;

use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RentalService
{
    /**
     * Checkout keranjang: 1 invoice (rentals) berisi banyak unit (rental_items).
     *
     * Semua langkah berjalan di dalam SATU transaksi. Kalau ada item yang bentrok
     * jadwal / tidak valid, ValidationException dilempar dan SELURUH transaksi
     * di-rollback, jadi tidak pernah ada invoice setengah jadi di database.
     *
     * @param  array{notes?: string|null, items: array<int, array<string, mixed>>}  $data
     */
    public function checkout(User $user, array $data): Rental
    {
        return DB::transaction(function () use ($user, $data) {
            Vehicle::syncExpiredInspections();

            $rental = Rental::create([
                'booking_code' => $this->generateBookingCode(),
                'user_id' => $user->id,
                'grand_total' => 0,
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            $tz = config('app.timezone', 'Asia/Makassar');
            $grandTotal = 0.0;

            foreach ($data['items'] as $index => $item) {
                $field = "items.$index.vehicle_id";

                // Kunci baris kendaraan: 2 checkout bersamaan untuk unit yang sama
                // dipaksa antre, jadi cek bentrok di bawah ini tidak bisa "kebobolan".
                $vehicle = Vehicle::whereKey($item['vehicle_id'])->lockForUpdate()->firstOrFail();

                if ($vehicle->status === 'inspection' && $vehicle->ready_at && $vehicle->ready_at->lessThanOrEqualTo(now())) {
                    $vehicle->update(['status' => 'available', 'ready_at' => null]);
                }

                if ($vehicle->status === 'maintenance') {
                    throw ValidationException::withMessages([
                        $field => "Kendaraan {$vehicle->name} sedang dalam perawatan.",
                    ]);
                }

                $start = Carbon::parse($item['start_date'], $tz)->setTimezone($tz)->startOfMinute();
                $end = Carbon::parse($item['end_date'], $tz)->setTimezone($tz)->startOfMinute();

                if ($vehicle->status === 'inspection' && $vehicle->ready_at && $start->lessThan($vehicle->ready_at)) {
                    throw ValidationException::withMessages([
                        $field => "Kendaraan {$vehicle->name} baru dikembalikan dan baru siap disewa mulai {$vehicle->ready_at->format('d/m/Y H:i')} WITA (atau setelah dikonfirmasi admin).",
                    ]);
                }

                $days = RentalItem::computeBillingDays($start, $end);

                if ($this->hasConflict($vehicle->id, $start, $end, $days)) {
                    throw ValidationException::withMessages([
                        $field => "Kendaraan {$vehicle->name} sudah dipesan atau masih dalam masa jeda 24 jam pada jadwal tersebut.",
                    ]);
                }

                $subtotal = (float) $vehicle->daily_rate * $days;

                // Hitung add-on dari config (harga tidak pernah dipercaya dari client).
                $addonRows = [];
                foreach (array_unique($item['addons'] ?? []) as $code) {
                    $addon = config("rental.addons.$code");
                    $price = (float) $addon['price_per_day'] * $days;

                    $addonRows[] = ['addon_name' => $addon['name'], 'price' => $price];
                    $subtotal += $price;
                }

                $rentalItem = $rental->items()->create([
                    'vehicle_id' => $vehicle->id,
                    'start_date' => $start->format('Y-m-d H:i:s'),
                    'end_date' => $end->format('Y-m-d H:i:s'),
                    'total_days' => $days,
                    'subtotal' => $subtotal,
                    'status' => 'pending',
                ]);

                foreach ($addonRows as $row) {
                    $rentalItem->addons()->create($row);
                }

                $grandTotal += $subtotal;
            }

            $rental->update(['grand_total' => $grandTotal]);

            return $rental->load('items.vehicle', 'items.addons');
        });
    }

    /**
     * Anti-overlapping berbasis datetime dengan buffer 24 jam setelah sewa berakhir efektif:
     *   start_lama < effective_end_baru + 24h  DAN  effective_end_lama + 24h > start_baru
     *
     * Yang diabaikan: item yang sudah dikembalikan, dan item dari invoice
     * yang dibatalkan. Item dari keranjang yang sedang diproses ikut terhitung
     * karena sudah tersimpan di dalam transaksi yang sama.
     */
    private function hasConflict(int $vehicleId, Carbon $start, Carbon $end, int $days): bool
    {
        $bufferHours = (int) config('rental.buffer_hours', 24);
        $newEffectiveEnd = RentalItem::computeEffectiveEnd($start, $end, $days);
        $newBlockedUntil = $newEffectiveEnd->copy()->addHours($bufferHours);

        $activeItems = RentalItem::query()
            ->where('vehicle_id', $vehicleId)
            ->where('status', '!=', 'returned')
            ->whereHas('rental', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->get(['id', 'start_date', 'end_date', 'total_days']);

        foreach ($activeItems as $existing) {
            $existingStart = $existing->start_date;
            $existingBlockedUntil = $existing->effectiveEndAt()->copy()->addHours($bufferHours);

            if ($existingStart->lessThan($newBlockedUntil) && $existingBlockedUntil->greaterThan($start)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Format: INV-YYYYMM-NNN (nomor urut per bulan), mis. INV-202610-001.
     * Kolom booking_code bersifat unique sebagai pengaman terakhir.
     */
    private function generateBookingCode(): string
    {
        $prefix = 'INV-'.now()->format('Ym').'-';

        $last = Rental::where('booking_code', 'like', $prefix.'%')
            ->orderByDesc('booking_code')
            ->value('booking_code');

        $next = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}
