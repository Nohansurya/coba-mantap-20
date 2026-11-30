import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import AdminCancellationModal from "../components/AdminCancellationModal";
import AdminRefundModal from "../components/AdminRefundModal";
import {
  IconAlertTriangle,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconCreditCard,
  IconFileText,
  IconRefresh,
  IconSearch,
  IconShield,
  IconWallet,
  IconX,
  IconXCircle,
} from "../components/AdminIcons";
import { useAuth } from "../context/useAuth";
import api, { extractErrors } from "../services/api";
import { getAdminRentals } from "../services/rentalService";
import { formatDateTime, rupiah } from "../utils/format";

const VALID_TABS = ["requested", "pending_refund", "history"];

export default function AdminCancellations() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = VALID_TABS.includes(tabParam) ? tabParam : "requested";

  const [rentals, setRentals] = useState([]);
  const [meta, setMeta] = useState(null);
  const [requestedCount, setRequestedCount] = useState(0);
  const [pendingRefundCount, setPendingRefundCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const [cancelModal, setCancelModal] = useState(null); // { mode, rental }
  const [refundTargetRental, setRefundTargetRental] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchCancellations = useCallback(
    async (isSilent = false) => {
      let apiStatus = "cancelled";
      let cancellationFilter = "";
      let dpRefundFilter = "";

      if (activeTab === "requested") {
        apiStatus = "approved";
        cancellationFilter = "requested";
      } else if (activeTab === "pending_refund") {
        apiStatus = "cancelled";
        dpRefundFilter = "pending";
      }

      if (isSilent) {
        setIsSyncing(true);
      } else {
        setLoading(true);
      }

      try {
        setError(null);
        const data = await getAdminRentals(
          apiStatus,
          page,
          debouncedSearch,
          null,
          cancellationFilter,
          dpRefundFilter
        );
        setRentals(data.data ?? []);
        setMeta(data);
        setRequestedCount(data.cancellation_requested_count ?? 0);
        setPendingRefundCount(data.pending_refund_count ?? 0);
      } catch (err) {
        setError(extractErrors(err).message);
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    },
    [activeTab, page, debouncedSearch]
  );

  useEffect(() => {
    if (user?.role === "admin") {
      fetchCancellations();
    }
  }, [user, fetchCancellations]);

  useEffect(() => {
    if (!actionSuccess) return;
    const timer = setTimeout(() => setActionSuccess(null), 5000);
    return () => clearTimeout(timer);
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

  const handleTabChange = (tabId) => {
    setPage(1);
    setSearchParams({ tab: tabId });
  };

  const renderStatusPill = (rental) => {
    if (rental.cancellation_status === "requested") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          Menunggu Persetujuan Batal
        </span>
      );
    }

    if (rental.dp_refund_status === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          Menunggu Transfer Refund 50% DP
        </span>
      );
    }

    if (rental.dp_refund_status === "refunded") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          Refund 50% DP Selesai
        </span>
      );
    }

    if (rental.dp_refund_status === "forfeited") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          Dibatalkan &bull; DP Hangus 100%
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10">
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        Dibatalkan (Tanpa DP Verified)
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      <AdminHeader
        title="Pembatalan & Refund DP"
        subtitle="Tinjau alasan pengajuan pembatalan booking, putuskan kelayakan refund 50% DP (>= H-1) vs hangus 100% (< 24 jam), dan unggah bukti transfer pengembalian dana."
        icon={<IconXCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
        onRefresh={() => fetchCancellations(false)}
        isSyncing={isSyncing}
        tabs={[
          {
            id: "requested",
            label: "Ajuan Pembatalan",
            icon: <IconAlertTriangle className="w-4 h-4 text-amber-500" />,
            badge: requestedCount,
          },
          {
            id: "pending_refund",
            label: "Transfer Refund 50% DP",
            icon: <IconWallet className="w-4 h-4 text-emerald-500" />,
            badge: pendingRefundCount,
          },
          {
            id: "history",
            label: "Riwayat Pembatalan",
            icon: <IconFileText className="w-4 h-4 text-slate-500" />,
            badge: activeTab === "history" ? meta?.total : undefined,
          },
        ]}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fade-in">
          <span className="inline-flex items-center gap-2">
            <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 p-1 rounded transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <IconAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchCancellations(false)}
            className="text-xs font-bold underline hover:no-underline text-rose-900 dark:text-rose-200"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Toolbar Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#1E293B] p-4 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)]">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Antrean Aktif:{" "}
          <span className="text-blue-600 dark:text-blue-400 font-extrabold uppercase">
            {activeTab === "requested"
              ? "Persetujuan Pengajuan Pembatalan"
              : activeTab === "pending_refund"
              ? "Menunggu Transfer & Bukti Refund 50% DP"
              : "Semua Transaksi Dibatalkan"}
          </span>
        </div>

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

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          <IconRefresh className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
          <p>Memuat daftar pembatalan &amp; refund...</p>
        </div>
      ) : rentals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 bg-white dark:bg-[#1E293B] p-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
          <IconCheckCircle className="w-10 h-10 text-emerald-500/60 mx-auto mb-2" />
          <p className="font-bold text-slate-800 dark:text-slate-200 text-base">
            {activeTab === "requested"
              ? "Tidak ada pengajuan pembatalan yang menunggu persetujuan"
              : activeTab === "pending_refund"
              ? "Semua transfer refund 50% DP telah diselesaikan"
              : "Belum ada riwayat pembatalan transaksi"}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {search
              ? "Coba ubah kata kunci pencarian kode booking atau nama penyewa."
              : "Pengajuan batal dari penyewa yang sudah membayar DP akan langsung masuk ke antrean ini."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rentals.map((rental) => {
            const grandTotal = Number(rental.grand_total);
            const verifiedDp = (rental.payments ?? [])
              .filter((p) => p.payment_type === "dp" && p.status === "verified")
              .reduce((sum, p) => sum + Number(p.amount), 0);

            return (
              <div
                key={rental.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-4"
              >
                {/* Header Kartu */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 shrink-0">
                      <IconXCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-base">
                          #{rental.booking_code}
                        </span>
                        {renderStatusPill(rental)}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Penyewa:{" "}
                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                          {rental.user?.name ?? "Pelanggan"}
                        </strong>{" "}
                        ({rental.user?.phone ?? rental.user?.email ?? "-"})
                        {rental.cancellation_requested_at && (
                          <> &bull; Diajukan: {formatDateTime(rental.cancellation_requested_at)}</>
                        )}
                        {rental.cancelled_at && (
                          <> &bull; Dibatalkan: {formatDateTime(rental.cancelled_at)}</>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Ringkasan DP & Nilai Refund */}
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[11px] text-slate-400 block">
                      Total Tagihan: {rupiah(grandTotal)}
                    </span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      DP Terverifikasi: {rupiah(verifiedDp)}
                    </span>
                    {Number(rental.dp_refund_amount) > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        <IconCreditCard className="w-3.5 h-3.5" />
                        Refund 50% DP: {rupiah(rental.dp_refund_amount)}
                      </span>
                    ) : verifiedDp > 0 ? (
                      <span className="text-xs font-bold text-rose-600 dark:text-rose-400 block mt-0.5">
                        Kebijakan: DP Hangus 100%
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Armada & Jadwal Terkait */}
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {(rental.items ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 text-xs"
                    >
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
                          <IconClock className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {formatDateTime(item.start_date)} s/d {formatDateTime(item.end_date)}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Detail Alasan, Eligibility >= H-1 vs < 24 Jam, Rekening & Status Refund */}
                {rental.cancellation_status === "requested" && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-700/40 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-extrabold ${
                          rental.refund_eligible
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        <IconAlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {rental.refund_eligible
                            ? `Diajukan >= H-1 (Berhak Refund 50% DP: ${rupiah(rental.dp_refund_amount)})`
                            : "Diajukan < 24 Jam Sebelum Serah Terima (DP Hangus 100%)"}
                        </span>
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-slate-800/70 p-3 rounded-lg border border-amber-200/70 dark:border-amber-800/30 text-slate-800 dark:text-slate-200">
                      <strong className="block text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                        Alasan Penyewa:
                      </strong>
                      &ldquo;{rental.cancellation_reason}&rdquo;
                    </div>

                    {rental.refund_eligible && rental.refund_account_number && (
                      <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 px-3.5 py-2.5 text-emerald-900 dark:text-emerald-200">
                        <strong>Rekening Bank Tujuan Refund 50% DP:</strong>{" "}
                        {rental.refund_bank_name} &bull;{" "}
                        <span className="font-mono font-bold">{rental.refund_account_number}</span>{" "}
                        a.n. <strong>{rental.refund_account_holder}</strong>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCancelModal({ mode: "approve", rental })}
                        className={`px-4 py-2 rounded-lg text-white font-bold text-xs transition shadow-xs ${
                          rental.refund_eligible
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-rose-600 hover:bg-rose-700"
                        }`}
                      >
                        {rental.refund_eligible
                          ? "Setujui & Lanjut Transfer Refund 50%"
                          : "Setujui Pembatalan (DP Hangus 100%)"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelModal({ mode: "reject", rental })}
                        className="px-4 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700 font-bold text-xs transition"
                      >
                        Tolak Ajuan (Alasan Kurang Kuat)
                      </button>
                    </div>
                  </div>
                )}

                {rental.status === "cancelled" && (
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 p-4 text-xs space-y-2.5">
                    {rental.cancellation_reason && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <strong>Alasan Penyewa:</strong> {rental.cancellation_reason}
                      </p>
                    )}
                    {rental.cancellation_admin_note && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <strong>Catatan / Keputusan Admin:</strong> {rental.cancellation_admin_note}
                      </p>
                    )}

                    {rental.dp_refund_status === "pending" && (
                      <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/40 p-3.5 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="font-bold">
                            Menunggu Transfer Refund 50% DP: {rupiah(rental.dp_refund_amount)}
                          </p>
                          <p className="text-[11px]">
                            Rekening Tujuan: <strong>{rental.refund_bank_name}</strong> &bull;{" "}
                            <span className="font-mono font-bold">
                              {rental.refund_account_number}
                            </span>{" "}
                            a.n. <strong>{rental.refund_account_holder}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRefundTargetRental(rental)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 transition shadow-xs"
                        >
                          Upload Bukti Transfer Refund
                        </button>
                      </div>
                    )}

                    {rental.dp_refund_status === "refunded" && (
                      <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/40 p-3.5 text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="font-bold">
                            Refund 50% DP Selesai ({rupiah(rental.dp_refund_amount)})
                          </p>
                          <p className="text-[11px]">
                            Ke: {rental.refund_bank_name} {rental.refund_account_number} a.n.{" "}
                            {rental.refund_account_holder} &bull; Selesai:{" "}
                            {formatDateTime(rental.dp_refunded_at)}
                          </p>
                          {rental.dp_refund_note && (
                            <p className="text-[11px]">Catatan: {rental.dp_refund_note}</p>
                          )}
                        </div>
                        {rental.dp_refund_proof && (
                          <a
                            href={api.storageUrl(rental.dp_refund_proof)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] hover:underline shrink-0"
                          >
                            Lihat Bukti Transfer
                          </a>
                        )}
                      </div>
                    )}

                    {rental.dp_refund_status === "forfeited" && (
                      <p className="font-bold text-rose-700 dark:text-rose-300">
                        Status Dana: DP Hangus 100% (0% Refund).
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {rental.cancellation_status === "admin_cancelled"
                      ? "Tipe: Dibatalkan Paksa oleh Admin"
                      : rental.cancellation_status === "approved"
                      ? "Tipe: Pengajuan Penyewa Disetujui"
                      : rental.cancellation_status === "requested"
                      ? "Tipe: Menunggu Review Admin"
                      : "Tipe: Pembatalan Pending Penyewa"}
                  </span>
                  <Link
                    to={`/rentals/${rental.id}`}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Detail Invoice &rarr;
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Paginasi */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Halaman {meta.current_page} dari {meta.last_page} ({meta.total} transaksi)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 font-semibold disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 font-semibold disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {cancelModal && (
        <AdminCancellationModal
          key={`${cancelModal.mode}-${cancelModal.rental.id}`}
          mode={cancelModal.mode}
          rental={cancelModal.rental}
          onClose={() => setCancelModal(null)}
          onSuccess={(res) => {
            setActionSuccess(res.message || "Status pembatalan berhasil diproses.");
            fetchCancellations(true);
          }}
        />
      )}

      {refundTargetRental && (
        <AdminRefundModal
          key={refundTargetRental.id}
          rental={refundTargetRental}
          onClose={() => setRefundTargetRental(null)}
          onSuccess={(res) => {
            setActionSuccess(res.message || "Bukti transfer refund 50% DP berhasil disimpan.");
            fetchCancellations(true);
          }}
        />
      )}
    </div>
  );
}
