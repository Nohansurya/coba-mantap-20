import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getRentals } from "../services/rentalService";
import { formatDateTime, rupiah } from "../utils/format";
import { IconCar, IconPlus } from "../components/Icons";

export default function Rentals() {
  const { user: _user } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getRentals(page)
      .then((data) => {
        if (!active) return;
        setRentals(data.data ?? []);
        setMeta(data);
      })
      .catch(() => {
        if (active) {
          setError("Gagal memuat riwayat pesanan. Silakan muat ulang halaman.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  const renderStatus = (status) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Menunggu DP
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            DP Disetujui
          </span>
        );
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-900/30 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
            Sedang Berjalan
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
            Selesai
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 px-3 py-1 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
            Dibatalkan
          </span>
        );
      default:
        return <span className="text-xs font-medium uppercase text-slate-500">{status}</span>;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 dark:border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Riwayat Pesanan Sewa
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola dan pantau status pemesanan kendaraan, pembayaran DP, serta jadwal armada Anda.
          </p>
        </div>
        <Link
          to="/vehicles"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/25 transition self-start sm:self-auto"
        >
          <IconPlus className="w-4 h-4" />
          <span>Sewa Kendaraan Baru</span>
        </Link>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <p className="mt-3 text-sm">Memuat riwayat pemesanan...</p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && rentals.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/20 bg-white dark:bg-[#1E293B] p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
            <IconCar className="w-7 h-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Belum Ada Pesanan Sewa</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Anda belum pernah membuat pemesanan sewa armada. Cari kendaraan favorit Anda di Bali dan pesan sekarang.
          </p>
          <Link
            to="/vehicles"
            className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition"
          >
            Jelajahi Katalog Armada
          </Link>
        </div>
      )}

      {!loading && !error && rentals.length > 0 && (
        <div className="space-y-4">
          {rentals.map((rental) => {
            const items = rental.items ?? [];
            return (
              <div
                key={rental.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-sm transition hover:shadow-md hover:border-slate-300 dark:hover:border-white/20"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/60 px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                      {rental.booking_code}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span>
                      {new Date(rental.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {rental.status !== "cancelled" && rental.cancellation_status === "requested" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        {rental.refund_eligible
                          ? "Ajuan Batal (Berhak Refund 50% DP)"
                          : "Ajuan Batal Menunggu Admin"}
                      </span>
                    )}
                    {rental.status !== "cancelled" && rental.cancellation_status === "rejected" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-700/40 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        Ajuan Batal Ditolak
                      </span>
                    )}
                    {rental.status === "cancelled" && rental.dp_refund_status === "pending" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        Refund 50% DP Diproses
                      </span>
                    )}
                    {rental.status === "cancelled" && rental.dp_refund_status === "refunded" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        Refund 50% DP Selesai
                      </span>
                    )}
                    {rental.status === "cancelled" && rental.dp_refund_status === "forfeited" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-700/40 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        DP Hangus 100%
                      </span>
                    )}
                    {renderStatus(rental.status)}
                  </div>
                </div>

                <div className="p-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Rincian Unit Sewa ({items.length} Kendaraan)
                      </p>
                      <ul className="divide-y divide-slate-100 dark:divide-white/10">
                        {items.map((item) => (
                          <li key={item.id} className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm">
                            <div>
                              <p className="font-bold text-slate-800 dark:text-slate-100">
                                {item.vehicle?.name ?? "Unit Kendaraan"}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formatDateTime(item.start_date)} s/d {formatDateTime(item.end_date)} ({item.total_days} hari)
                                {item.addons?.length > 0 && (
                                  <span className="text-blue-600 dark:text-blue-400 ml-1 font-medium">
                                    • {item.addons.map((a) => a.addon_name).join(", ")}
                                  </span>
                                )}
                              </p>
                            </div>
                            <span className="font-medium text-slate-700 dark:text-slate-300 text-xs whitespace-nowrap">
                              {rupiah(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {rental.notes && (
                        <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-100 dark:border-white/10">
                          Catatan: &ldquo;{rental.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col justify-between rounded-xl bg-slate-50/80 dark:bg-slate-800/60 p-4 border border-slate-100 dark:border-white/10 sm:text-right">
                      <div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 block">Total Biaya Invoice</span>
                        <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                          {rupiah(rental.grand_total)}
                        </span>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10">
                        <Link
                          to={`/rentals/${rental.id}`}
                          className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-500/25 transition"
                        >
                          Lihat Invoice & Pembayaran →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Halaman {meta.current_page} dari {meta.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                disabled={page >= meta.last_page}
                className="rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40"
              >
                Selanjutnya
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}