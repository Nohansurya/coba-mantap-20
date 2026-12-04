<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\Review;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    private const MONTH_LABELS = [
        1 => 'Jan',
        2 => 'Feb',
        3 => 'Mar',
        4 => 'Apr',
        5 => 'Mei',
        6 => 'Jun',
        7 => 'Jul',
        8 => 'Agu',
        9 => 'Sep',
        10 => 'Okt',
        11 => 'Nov',
        12 => 'Des',
    ];

    /**
     * GET /api/public/stats  (publik)
     * Statistik ringkas katalog & ulasan untuk halaman Beranda.
     */
    public function publicStats(): JsonResponse
    {
        Vehicle::syncExpiredInspections();

        $totalVehicles = Vehicle::count();
        $availableVehicles = Vehicle::where('status', 'available')->count();
        $totalReviews = Review::count();
        $averageRating = $totalReviews > 0
            ? round((float) Review::avg('rating'), 1)
            : null;

        return response()->json([
            'status' => 'success',
            'data' => [
                'total_vehicles' => $totalVehicles,
                'available_vehicles' => $availableVehicles,
                'total_reviews' => $totalReviews,
                'average_rating' => $averageRating,
                'dp_percent' => (int) config('rental.dp_percent', 30),
                'operating_start_hour' => (int) config('rental.operating_start_hour', 7),
                'operating_end_hour' => (int) config('rental.operating_end_hour', 21),
            ],
        ]);
    }

    /**
     * GET /api/admin/dashboard  (khusus admin)
     * Agregasi KPI operasional, antrean tindakan, tren pendapatan bulanan (sewa vs denda),
     * dan 5 transaksi sewa terbaru.
     */
    public function adminDashboard(): JsonResponse
    {
        Vehicle::syncExpiredInspections();

        $now = now();
        $year = (int) $now->year;
        $currentMonthStart = $now->copy()->startOfMonth();
        $currentMonthEnd = $now->copy()->endOfMonth();
        $prevMonthStart = $now->copy()->subMonthNoOverflow()->startOfMonth();
        $prevMonthEnd = $now->copy()->subMonthNoOverflow()->endOfMonth();
        $yearStart = $now->copy()->startOfYear();
        $yearEnd = $now->copy()->endOfYear();

        $rangeStart = $prevMonthStart->lessThan($yearStart) ? $prevMonthStart : $yearStart;
        $rangeEnd = $currentMonthEnd->greaterThan($yearEnd) ? $currentMonthEnd : $yearEnd;

        $verifiedPayments = Payment::query()
            ->where('status', 'verified')
            ->whereBetween('created_at', [$rangeStart, $rangeEnd])
            ->get(['payment_type', 'amount', 'created_at']);

        $monthly = [];
        for ($m = 1; $m <= 12; $m++) {
            $monthly[$m] = [
                'month' => $m,
                'label' => self::MONTH_LABELS[$m],
                'rental_revenue' => 0.0,
                'fine_revenue' => 0.0,
                'total_revenue' => 0.0,
            ];
        }

        $currentMonthRental = 0.0;
        $currentMonthFine = 0.0;
        $prevMonthTotal = 0.0;
        $yearTotalRental = 0.0;
        $yearTotalFine = 0.0;

        foreach ($verifiedPayments as $payment) {
            $amount = (float) $payment->amount;
            $createdAt = $payment->created_at;
            if (! $createdAt) {
                continue;
            }

            $isFine = $payment->payment_type === 'fine';

            if ($createdAt->betweenIncluded($currentMonthStart, $currentMonthEnd)) {
                if ($isFine) {
                    $currentMonthFine += $amount;
                } else {
                    $currentMonthRental += $amount;
                }
            }

            if ($createdAt->betweenIncluded($prevMonthStart, $prevMonthEnd)) {
                $prevMonthTotal += $amount;
            }

            if ((int) $createdAt->year === $year) {
                $monthNum = (int) $createdAt->month;
                if ($isFine) {
                    $monthly[$monthNum]['fine_revenue'] += $amount;
                    $yearTotalFine += $amount;
                } else {
                    $monthly[$monthNum]['rental_revenue'] += $amount;
                    $yearTotalRental += $amount;
                }
                $monthly[$monthNum]['total_revenue'] += $amount;
            }
        }

        $currentMonthTotal = round($currentMonthRental + $currentMonthFine, 2);
        $prevMonthTotal = round($prevMonthTotal, 2);
        $growthPercent = $prevMonthTotal > 0
            ? round((($currentMonthTotal - $prevMonthTotal) / $prevMonthTotal) * 100, 1)
            : null;

        $monthlySeries = array_values(array_map(fn (array $row) => [
            'month' => $row['month'],
            'label' => $row['label'],
            'rental_revenue' => round($row['rental_revenue'], 2),
            'fine_revenue' => round($row['fine_revenue'], 2),
            'total_revenue' => round($row['total_revenue'], 2),
        ], $monthly));

        $pendingPaymentsCount = Payment::where('status', 'pending')->count();
        $readyHandoverCount = Rental::where('status', 'approved')
            ->where(function ($q) {
                $q->whereNull('cancellation_status')
                    ->orWhere('cancellation_status', '!=', 'requested');
            })
            ->count();
        $cancellationRequestedCount = Rental::where('status', 'approved')
            ->where('cancellation_status', 'requested')
            ->count();
        $pendingRefundsCount = Rental::where('status', 'cancelled')
            ->where('dp_refund_status', 'pending')
            ->count();
        $inspectionVehiclesCount = Vehicle::where('status', 'inspection')->count();

        $recentRentals = Rental::query()
            ->with([
                'user:id,name,email,phone',
                'items.vehicle',
            ])
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(function (Rental $rental) {
                $items = $rental->items->map(fn ($item) => [
                    'id' => $item->id,
                    'vehicle_name' => $item->vehicle?->name ?? 'Unit Tidak Tersedia',
                    'license_plate' => $item->vehicle?->license_plate ?? '-',
                    'start_date' => $item->start_date?->format('Y-m-d H:i'),
                    'end_date' => $item->end_date?->format('Y-m-d H:i'),
                    'status' => $item->status,
                ])->values()->all();

                return [
                    'id' => $rental->id,
                    'booking_code' => $rental->booking_code,
                    'status' => $rental->status,
                    'cancellation_status' => $rental->cancellation_status,
                    'dp_refund_status' => $rental->dp_refund_status,
                    'grand_total' => (float) $rental->grand_total,
                    'created_at' => $rental->created_at?->toIso8601String(),
                    'user' => [
                        'id' => $rental->user?->id,
                        'name' => $rental->user?->name ?? 'Pelanggan',
                        'phone' => $rental->user?->phone ?? '-',
                        'email' => $rental->user?->email ?? '-',
                    ],
                    'items' => $items,
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'status' => 'success',
            'data' => [
                'queues' => [
                    'pending_payments' => $pendingPaymentsCount,
                    'ready_handover' => $readyHandoverCount,
                    'cancellation_requested' => $cancellationRequestedCount,
                    'pending_refunds' => $pendingRefundsCount,
                    'inspection_vehicles' => $inspectionVehiclesCount,
                ],
                'revenue' => [
                    'year' => $year,
                    'current_month_total' => $currentMonthTotal,
                    'current_month_rental' => round($currentMonthRental, 2),
                    'current_month_fine' => round($currentMonthFine, 2),
                    'previous_month_total' => $prevMonthTotal,
                    'growth_percent' => $growthPercent,
                    'year_total_rental' => round($yearTotalRental, 2),
                    'year_total_fine' => round($yearTotalFine, 2),
                    'monthly' => $monthlySeries,
                ],
                'recent_rentals' => $recentRentals,
            ],
        ]);
    }
}
