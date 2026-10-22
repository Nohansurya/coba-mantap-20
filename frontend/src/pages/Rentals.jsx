import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getRentals } from "../services/rentalService";
import { rupiah } from "../utils/format";

export default function Rentals() {
  const { user } = useAuth();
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
        if (active) setError("Gagal memuat riwayat pesanan. Silakan muat ulang halaman.");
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Menunggu DP
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            DP Disetujui
          </span>
        );
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 border border-blue-200">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Sedang Berjalan
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
            Selesai
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
            Dibatalkan
          </span>
        );
      default:
        return <span className="text-xs font-medium uppercase text-slate-500">{status}</span>;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Riwayat Pesanan Sewa
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola dan pantau status pemesanan kendaraan, pembayaran DP, serta jadwal armada Anda.
          </p>
        </div>
        <Link
          to="/vehicles"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-900 transition self-start sm:self-auto"
        >
          <span>+</span>
          <span>Sewa Kendaraan Baru</span>
        </Link>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
          <p className="mt-3 text-sm">Memuat riwayat pemesanan...</p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && rentals.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-800">
            🚘
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">Belum Ada Pesanan Sewa</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Anda belum pernah membuat pemesanan sewa armada. Cari kendaraan favorit Anda di Bali dan pesan sekarang.
          </p>
          <Link
            to="/vehicles"
            className="mt-6 inline-flex rounded-xl bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 transition shadow-sm"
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
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md hover:border-slate-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs text-slate-600">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900 text-sm">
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
                  <div>{renderStatus(rental.status)}</div>
                </div>

                <div className="p-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Rincian Unit Sewa ({items.length} Kendaraan)
                      </p>
                      <ul className="divide-y divide-slate-100">
                        {items.map((item) => (
                          <li key={item.id} className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm">
                            <div>
                              <p className="font-bold text-slate-800">
                                {item.vehicle?.name ?? "Unit Kendaraan"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {item.start_date} s/d {item.end_date} ({item.total_days} hari)
                                {item.addons?.length > 0 && (
                                  <span className="text-teal-700 ml-1">
                                    • {item.addons.map((a) => a.addon_name).join(", ")}
                                  </span>
                                )}
                              </p>
                            </div>
                            <span className="font-medium text-slate-700 text-xs whitespace-nowrap">
                              {rupiah(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {rental.notes && (
                        <p className="mt-2 text-xs italic text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          Catatan: &ldquo;{rental.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col justify-between rounded-xl bg-slate-50/80 p-4 border border-slate-100 sm:text-right">
                      <div>
                        <span className="text-xs text-slate-500 block">Total Biaya Invoice</span>
                        <span className="text-xl font-black text-teal-800">
                          {rupiah(rental.grand_total)}
                        </span>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200/60">
                        <Link
                          to={`/rentals/${rental.id}`}
                          className="inline-flex w-full items-center justify-center rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-900 transition"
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
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-slate-600 font-medium">
                Halaman {meta.current_page} dari {meta.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                disabled={page >= meta.last_page}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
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
