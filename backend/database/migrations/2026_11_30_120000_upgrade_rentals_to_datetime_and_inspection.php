<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ubah sistem tanggal sewa/kembali menjadi datetime serta tambahkan status
     * 'inspection' + kolom ready_at pada kendaraan untuk konfirmasi pasca-kembali
     * (otomatis tersedia kembali setelah > 24 jam).
     */
    public function up(): void
    {
        Schema::table('rental_items', function (Blueprint $table) {
            $table->dateTime('start_date')->change();
            $table->dateTime('end_date')->change();
        });

        DB::table('rental_items')
            ->select(['id', 'start_date', 'end_date'])
            ->orderBy('id')
            ->each(function (object $row) {
                $start = (string) $row->start_date;
                $end = (string) $row->end_date;

                $updatedStart = strlen($start) === 10 || str_ends_with($start, '00:00:00')
                    ? substr($start, 0, 10) . ' 08:00:00'
                    : $start;
                $updatedEnd = strlen($end) === 10 || str_ends_with($end, '00:00:00')
                    ? substr($end, 0, 10) . ' 23:59:59'
                    : $end;

                if ($updatedStart !== $start || $updatedEnd !== $end) {
                    DB::table('rental_items')
                        ->where('id', $row->id)
                        ->update([
                            'start_date' => $updatedStart,
                            'end_date' => $updatedEnd,
                        ]);
                }
            });

        Schema::table('vehicles', function (Blueprint $table) {
            $table->enum('status', ['available', 'rented', 'inspection', 'maintenance'])
                ->default('available')
                ->change();
            $table->timestamp('ready_at')->nullable()->after('status');
            $table->index(['status', 'ready_at']);
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->dateTime('return_date')->change();
            $table->unsignedSmallInteger('late_hours')->default(0)->after('return_date');
        });
    }

    public function down(): void
    {
        Schema::table('returns', function (Blueprint $table) {
            $table->dropColumn('late_hours');
            $table->date('return_date')->change();
        });

        DB::table('vehicles')
            ->where('status', 'inspection')
            ->update(['status' => 'maintenance']);

        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropIndex(['status', 'ready_at']);
            $table->dropColumn('ready_at');
            $table->enum('status', ['available', 'rented', 'maintenance'])
                ->default('available')
                ->change();
        });

        Schema::table('rental_items', function (Blueprint $table) {
            $table->date('start_date')->change();
            $table->date('end_date')->change();
        });
    }
};
