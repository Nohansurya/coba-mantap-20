import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import { useAuth } from "../context/useAuth";
import {
  IconKeyRound,
  IconCar,
  IconClock,
  IconCheckCircle,
  IconFileText,
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconSearch,
  IconRefresh,
  IconRotateCcw,
  IconShield,
} from "../components/AdminIcons";
import { extractErrors } from "../services/api";
import { getAdminRentals, getCachedAdminRentals } from "../services/rentalService";
import HandoverChecklistSummary from "../components/HandoverChecklistSummary";
import HandoverModal from "../components/HandoverModal";
import ReturnModal from "../components/ReturnModal";
import { rupiah } from "../utils/format";

export default function AdminRentals() {
  const { user, loading: authLoading } = useAuth();
  const initialCached = getCachedAdminRentals("approved", 1, "");
  const [rentals, setRentals] = useState(() => initialCached?.data ?? []);
  const [meta, setMeta] = useState(() => initialCached ?? null);
  const [page, setPage] = useState(1);
  const [statusTab, setStatusTab] = useState("approved"); // 'today' | 'approved' | 'active' | 'late' | ''
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(() => !initialCached);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Modal Handover (Serah Kunci)
  const [handoverTarget, setHandoverTarget] = useState(null);

  // Modal Return Unit
  const [returnTargetItem, setReturnTargetItem] = useState(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchRentals = useCallback(
    async (isSilent = false) => {
      // Map UI tab to backend status
      let apiStatus = statusTab;
      if (statusTab === "today" || statusTab === "late") {
        apiStatus = "approved"; // filter locally or via backend
      }

      const cached = getCachedAdminRentals(apiStatus, page, debouncedSearch);
      if (cached) {
        setRentals(cached.data ?? []);
        setMeta(cached);
        setLoading(false);
        setIsSyncing(true);
      } else if (!isSilent) {
        setLoading(true);
      }

      try {
        setError(null);
        const data = await getAdminRentals(apiStatus, page, debouncedSearch);
        setRentals(data.data ?? []);
        setMeta(data);
      } catch (err) {
        if (!cached) {
          setError(extractErrors(err).message);
        }
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    },
    [statusTab, page, debouncedSearch]
  );

  useEffect(() => {
    if (user?.role === "admin") {
      fetchRentals();
    }
  }, [user, fetchRentals]);

  // Auto-dismiss alert
  useEffect(() => {
    if (actionSuccess) {
      const timer = setTimeout(() => setActionSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 dark:text-slate-400 text-sm">
        Memverifikasi data administrator...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-md mx-auto p-6 bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-white/10 shadow-lg text-center">
        <div className="w-16 h-16 bg-rose-50 dark:bg-rose-900/30 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <IconShield className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Akses Dibatasi</h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
          Halaman ini khusus untuk Administrator operasional rental.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const renderStatusBadge = (status) => {
    const badges = {
      pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40",
      approved: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/40",
      active: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40",
      completed: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10",
      cancelled: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40",
    };

    const labels = {
      pending: "Menunggu DP",
      approved: "Siap Serah Terima",
      active: "Selesai Diserahkan (Di Jalan)",
      completed: "Selesai",
      cancelled: "Dibatalkan",
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
          badges[status] ?? "bg-slate-100 text-slate-800"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {labels[status] ?? status}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Terpadu */}
      <AdminHeader
        title="Serah Terima Unit Kendaraan (Check-In)"
        subtitle="Verifikasi identitas penyewa, catat odometer awal, cek level bahan bakar & kelengkapan kendaraan sebelum penyerahan kunci fisik."
        icon={<IconKeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        onRefresh={() => fetchRentals(false)}
        isSyncing={isSyncing}
        tabs={[
          {
            id: "approved",
            label: "Jadwal Hari Ini (Siap Ambil)",
            icon: <IconKeyRound className="w-4 h-4 text-amber-500" />,
            badge: statusTab === "approved" ? meta?.total : undefined,
          },
          {
            id: "active",
            label: "Selesai Diserahkan",
            icon: <IconCar className="w-4 h-4 text-emerald-500" />,
            badge: statusTab === "active" ? meta?.total : undefined,
          },
          {
            id: "late",
            label: "Terlambat Ambil",
            icon: <IconClock className="w-4 h-4 text-rose-500" />,
          },
          {
            id: "",
            label: "Semua Transaksi",
            icon: <IconFileText className="w-4 h-4 text-blue-500" />,
          },
        ]}
        activeTab={statusTab}
        onTabChange={(tabId) => {
          setStatusTab(tabId);
          setPage(1);
        }}
      />

      {/* Alert Notifikasi Sukses */}
      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fade-in">
          <span className="inline-flex items-center gap-2">
            <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </span>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 p-1 rounded transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Alert Notifikasi Error */}
      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <IconAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchRentals}
            className="text-xs font-bold underline hover:no-underline text-rose-900 dark:text-rose-200"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Toolbar Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#1E293B] p-4 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)]">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Status Alur:{" "}
          <span className="text-blue-600 dark:text-blue-400 font-extrabold uppercase">
            {statusTab === "approved"
              ? "Jadwal Hari Ini"
              : statusTab === "active"
              ? "Selesai Diserahkan"
              : statusTab === "late"
              ? "Terlambat Ambil"
              : "Semua Status"}
          </span>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <IconSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode booking atau nama penyewa..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <IconX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Konten Daftar Transaksi Serah Terima (Workflow Cards) */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          <IconRefresh className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
          <p>Memuat antrean serah terima unit...</p>
        </div>
      ) : rentals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 bg-white dark:bg-[#1E293B] p-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
          <IconFileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="font-bold text-slate-800 dark:text-slate-200 text-base">
            Tidak ada transaksi sewa pada kategori ini
          </p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {search
              ? "Coba gunakan kata kunci pencarian kode booking atau nama yang lain."
              : "Semua pesanan sewa telah melalui tahap serah kunci atau tidak ada antrean jadwal."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rentals.map((rental) => {
            const grandTotal = Number(rental.grand_total);
            const verifiedPaid = (rental.payments ?? [])
              .filter((p) => p.status === "verified")
              .reduce((sum, p) => sum + Number(p.amount), 0);
            const remaining = Math.max(0, grandTotal - verifiedPaid);
            const isReadyForHandover = rental.status === "approved";

            return (
              <div
                key={rental.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-4 transition"
              >
                {/* Baris Atas: Info Booking, Pelanggan, Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0">
                      <IconKeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-base">
                          #{rental.booking_code}
                        </span>
                        {renderStatusBadge(rental.status)}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Penyewa:{" "}
                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                          {rental.user?.name ?? "Pelanggan"}
                        </strong>{" "}
                        ({rental.user?.phone ?? rental.user?.email ?? "-"}) &bull; Booking:{" "}
                        {new Date(rental.created_at).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                  </div>

                  {/* Finansial Ringkas */}
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-slate-400 block">Total Tagihan</span>
                    <span className="text-lg font-black text-blue-600 dark:text-blue-400">
                      {rupiah(grandTotal)}
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Terbayar:{" "}
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {rupiah(verifiedPaid)}
                      </span>{" "}
                      {remaining > 0 && `(Sisa: ${rupiah(remaining)})`}
                    </p>
                  </div>
                </div>

                {/* Baris Tengah: Rincian Unit Kendaraan */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Armada Dipesan ({rental.items?.length ?? 0} Unit):
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {rental.items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between p-3 rounded-lg border border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 text-xs space-y-2"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.vehicle?.image_url}
                            alt={item.vehicle?.name}
                            className="h-12 w-16 rounded-md object-cover border border-slate-200 dark:border-white/10 shrink-0"
                          />
                          <div className="overflow-hidden">
                            <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                              {item.vehicle?.name ?? "Kendaraan"}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              Plat: {item.vehicle?.license_plate ?? "-"}
                            </p>
                            <p className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 font-semibold mt-0.5">
                              <IconClock className="w-3 h-3" />
                              <span>{item.start_date} s/d {item.end_date}</span>
                            </p>
                          </div>
                        </div>

                        {/* Status Unit & Tombol Pengembalian Parsial */}
                        <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between">
                          {item.status === "returned" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                              <IconCheck className="w-3 h-3" />
                              <span>Sudah Kembali</span>
                            </span>
                          ) : item.status === "active" ? (
                            <div className="flex items-center justify-between w-full">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40">
                                <IconCar className="w-3 h-3" />
                                <span>Sedang Di Jalan</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setReturnTargetItem({ ...item, rental })}
                                className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold transition flex items-center gap-1 shadow-xs"
                              >
                                <IconRotateCcw className="w-3 h-3" />
                                <span>Check-Out</span>
                              </button>
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 capitalize">
                              Status: {item.status}
                            </span>
                          )}
                        </div>

                        {item.handover_checklist && (
                          <details className="text-[11px] pt-1">
                            <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600">
                              Lihat Catatan Serah Terima
                            </summary>
                            <div className="mt-2">
                              <HandoverChecklistSummary item={item} />
                            </div>
                          </details>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Baris Bawah: Tombol Aksi Serah Terima Kunci */}
                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Alur operasional: Verifikasi identitas asli & checklist fisik sebelum serah kunci.
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/rentals/${rental.id}`}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      Detail Booking
                    </Link>

                    {/* Tombol Utama: Formulir Serah Kunci */}
                    {isReadyForHandover && (
                      <button
                        type="button"
                        onClick={() => setHandoverTarget(rental)}
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition flex items-center gap-2"
                      >
                        <IconKeyRound className="w-4 h-4" />
                        <span>Formulir Serah Kunci</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Handover (Formulir Serah Kunci) */}
      {handoverTarget && (
        <HandoverModal
          key={handoverTarget.id}
          rental={handoverTarget}
          onClose={() => setHandoverTarget(null)}
          onSuccess={(res) => {
            setActionSuccess(
              `Armada pesanan #${handoverTarget.booking_code} berhasil diserahterimakan! Status unit kini "Disewa".`
            );
            fetchRentals(true);
          }}
        />
      )}

      {/* Modal Return Parsial dari Card */}
      {returnTargetItem && (
        <ReturnModal
          isOpen={Boolean(returnTargetItem)}
          onClose={() => setReturnTargetItem(null)}
          rentalItem={returnTargetItem}
          onSuccess={() => {
            setActionSuccess(`Unit ${returnTargetItem.vehicle?.name} berhasil dikembalikan!`);
            fetchRentals(true);
          }}
        />
      )}
    </div>
  );
}
