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
     * tanggal / tidak valid, ValidationException dilempar dan SELURUH transaksi
     * di-rollback, jadi tidak pernah ada invoice setengah jadi di database.
     *
     * @param  array{notes?: string|null, items: array<int, array<string, mixed>>}  $data
     */
    public function checkout(User $user, array $data): Rental
    {
        return DB::transaction(function () use ($user, $data) {
            $rental = Rental::create([
                'booking_code' => $this->generateBookingCode(),
                'user_id' => $user->id,
                'grand_total' => 0,
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            $grandTotal = 0.0;

            foreach ($data['items'] as $index => $item) {
                $field = "items.$index.vehicle_id";

                // Kunci baris kendaraan: 2 checkout bersamaan untuk unit yang sama
                // dipaksa antre, jadi cek bentrok di bawah ini tidak bisa "kebobolan".
                $vehicle = Vehicle::whereKey($item['vehicle_id'])->lockForUpdate()->firstOrFail();

                if ($vehicle->status === 'maintenance') {
                    throw ValidationException::withMessages([
                        $field => "Kendaraan {$vehicle->name} sedang dalam perawatan.",
                    ]);
                }

                $start = Carbon::parse($item['start_date'])->startOfDay();
                $end = Carbon::parse($item['end_date'])->startOfDay();

                if ($this->hasConflict($vehicle->id, $start, $end)) {
                    throw ValidationException::withMessages([
                        $field => "Kendaraan {$vehicle->name} sudah dipesan pada tanggal tersebut.",
                    ]);
                }

                $days = (int) round(abs($start->diffInDays($end)));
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
                    'start_date' => $start->toDateString(),
                    'end_date' => $end->toDateString(),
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
     * Anti-overlapping: dua rentang tanggal bertumpuk bila
     *   start_lama <= end_baru  DAN  end_lama >= start_baru
     * (menangkap semua jenis tumpang-tindih, termasuk booking lama yang
     * membungkus seluruh rentang baru). Batas tanggal dianggap inklusif.
     *
     * Yang diabaikan: item yang sudah dikembalikan, dan item dari invoice
     * yang dibatalkan. Item dari keranjang yang sedang diproses ikut terhitung
     * karena sudah tersimpan di dalam transaksi yang sama.
     */
    private function hasConflict(int $vehicleId, Carbon $start, Carbon $end): bool
    {
        return RentalItem::query()
            ->where('vehicle_id', $vehicleId)
            ->where('status', '!=', 'returned')
            ->whereHas('rental', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->where('start_date', '<=', $end->toDateString())
            ->where('end_date', '>=', $start->toDateString())
            ->exists();
    }

    /**
     * Format: INV-YYYYMM-NNN (nomor urut per bulan), mis. INV-202610-001.
     * Kolom booking_code bersifat unique sebagai pengaman terakhir.
     */
    private function generateBookingCode(): string
    {
        $prefix = 'INV-'.now()->format('Ym').'-';

        $last = Rental::where('booking_code', 'like', $prefix.'%')->max('booking_code');
        $next = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}
