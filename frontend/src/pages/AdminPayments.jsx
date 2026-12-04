import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import { useAuth } from "../context/useAuth";
import {
  IconCreditCard,
  IconClock,
  IconCheckCircle,
  IconXCircle,
  IconCheck,
  IconX,
  IconSearch,
  IconFileText,
  IconShield,
  IconExternalLink,
  IconEye,
  IconCar,
} from "../components/AdminIcons";
import api, { extractErrors } from "../services/api";
import {
  getAdminPayments,
  rejectPayment,
  verifyPayment,
} from "../services/rentalService";
import { rupiah } from "../utils/format";

export default function AdminPayments() {
  const { user, loading: authLoading } = useAuth();
  const [payments, setPayments] = useState([]);
  const [statusTab, setStatusTab] = useState("pending"); // 'all' | 'pending' | 'verified' | 'rejected'
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Modal Preview Bukti
  const [previewProofUrl, setPreviewProofUrl] = useState(null);

  // Modal Tolak
  const [rejectingPayment, setRejectingPayment] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectBusy, setRejectBusy] = useState(false);
  const [rejectError, setRejectError] = useState(null);

  // Action busy state
  const [verifyingId, setVerifyingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchPayments = useCallback(
    async (isSilent = false) => {
      const apiStatus = statusTab === "all" ? "all" : statusTab;
      if (!isSilent) {
        setLoading(true);
      } else {
        setIsSyncing(true);
      }

      try {
        setError(null);
        const data = await getAdminPayments(apiStatus, page, debouncedSearch);
        setPayments(data.data ?? []);
        setMeta(data);
      } catch (err) {
        setError(extractErrors(err).message);
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    },
    [statusTab, page, debouncedSearch]
  );

  useEffect(() => {
    if (user?.role === "admin") {
      fetchPayments();
    }
  }, [user, fetchPayments]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 dark:text-slate-400 text-sm">
        Memverifikasi hak akses admin...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-md mx-auto rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-900/20 p-6 text-center text-rose-900 dark:text-rose-300 space-y-3">
        <IconShield className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold">Akses Terbatas</h2>
        <p className="text-xs text-rose-700 dark:text-rose-400">
          Halaman ini khusus diperuntukkan bagi Administrator untuk verifikasi mutasi pembayaran.
        </p>
        <Link
          to="/"
          className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const handleVerify = async (payment) => {
    if (
      !window.confirm(
        `Verifikasi pembayaran ${payment.payment_type.toUpperCase()} sebesar ${rupiah(
          payment.amount
        )} untuk invoice ${payment.rental?.booking_code}?`
      )
    ) {
      return;
    }

    setVerifyingId(payment.id);
    setActionSuccess(null);
    try {
      await verifyPayment(payment.id);
      setActionSuccess(
        `Pembayaran #${payment.id} (${payment.rental?.booking_code}) berhasil disetujui! Status sewa terkonfirmasi.`
      );
      await fetchPayments();
    } catch (err) {
      alert(extractErrors(err).message);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleOpenReject = (payment) => {
    setRejectingPayment(payment);
    setRejectReason("");
    setRejectError(null);
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      setRejectError("Alasan penolakan wajib diisi.");
      return;
    }

    setRejectBusy(true);
    setRejectError(null);
    try {
      await rejectPayment(rejectingPayment.id, rejectReason.trim());
      setActionSuccess(
        `Pembayaran #${rejectingPayment.id} telah ditolak dengan alasan: "${rejectReason.trim()}".`
      );
      setRejectingPayment(null);
      await fetchPayments();
    } catch (err) {
      setRejectError(extractErrors(err).message);
    } finally {
      setRejectBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Terpadu */}
      <AdminHeader
        title="Verifikasi Mutasi Pembayaran"
        subtitle="Tinjau bukti transfer DP (30%) dan pelunasan sewa armada dari pelanggan untuk persetujuan transaksi."
        icon={<IconCreditCard className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        onRefresh={() => fetchPayments(false)}
        isSyncing={isSyncing}
        tabs={[
          {
            id: "all",
            label: "Semua",
          },
          {
            id: "pending",
            label: "Menunggu Verifikasi (Pending)",
            icon: <IconClock className="w-4 h-4 text-amber-500" />,
            badge: meta?.total !== undefined && statusTab === "pending" ? meta.total : undefined,
          },
          {
            id: "verified",
            label: "Disetujui",
            icon: <IconCheckCircle className="w-4 h-4 text-emerald-500" />,
          },
          {
            id: "rejected",
            label: "Ditolak",
            icon: <IconXCircle className="w-4 h-4 text-rose-500" />,
          },
        ]}
        activeTab={statusTab}
        onTabChange={(tabId) => {
          setStatusTab(tabId);
          setPage(1);
          setActionSuccess(null);
        }}
      />

      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fade-in">
          <span className="inline-flex items-center gap-2">
            <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </span>
          <button
            onClick={() => setActionSuccess(null)}
            className="p-1 rounded text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 p-4 text-xs text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Toolbar Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#1E293B] p-4 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)]">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Status Pembayaran:{" "}
          <span className="text-blue-600 dark:text-blue-400 font-extrabold uppercase">
            {statusTab === "pending"
              ? "Menunggu Verifikasi"
              : statusTab === "verified"
              ? "Disetujui"
              : statusTab === "rejected"
              ? "Ditolak"
              : "Semua Status"}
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
            placeholder="Cari kode booking, penyewa, unit, atau metode..."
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

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <p className="mt-3 text-xs">Memuat antrean pembayaran...</p>
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 bg-white dark:bg-[#1E293B] p-12 text-center">
          <IconCreditCard className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-1" />
          <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100">
            {search ? "Tidak ada pembayaran yang cocok" : "Tidak ada pembayaran di tab ini"}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {search
              ? "Coba ubah kata kunci pencarian kode booking, nama penyewa, atau kendaraan."
              : "Semua pembayaran telah diproses atau antrean verifikasi sedang kosong."}
          </p>
        </div>
      )}

      {!loading && !error && payments.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">ID Booking</th>
                  <th className="px-5 py-3.5">Nama Penyewa & Kontak</th>
                  <th className="px-5 py-3.5">Unit Kendaraan</th>
                  <th className="px-5 py-3.5">Jenis Pembayaran</th>
                  <th className="px-5 py-3.5">Total Nominal</th>
                  <th className="px-5 py-3.5">Bank Pengirim</th>
                  <th className="px-5 py-3.5">Bukti Transfer</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium">
                {payments.map((p) => {
                  const rental = p.rental;
                  const customer = rental?.user;
                  const isPending = p.status === "pending";
                  const unitName = rental?.items?.[0]?.vehicle?.name || "Unit Armada";
                  const unitPlate = rental?.items?.[0]?.vehicle?.license_plate || "";

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      {/* ID Booking */}
                      <td className="px-5 py-4">
                        <Link
                          to={`/rentals/${p.rental_id}`}
                          className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline block"
                        >
                          {rental?.booking_code ?? `#${p.rental_id}`}
                        </Link>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ID Pembayaran #{p.id}
                        </span>
                      </td>

                      {/* Nama Penyewa & Kontak */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                          {customer?.name ?? "Pelanggan"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {customer?.phone ?? customer?.email ?? "-"}
                        </div>
                      </td>

                      {/* Unit Kendaraan */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#1E293B] dark:text-[#F1F5F9]">
                          {unitName}
                        </div>
                        {unitPlate && (
                          <span className="inline-block mt-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {unitPlate}
                          </span>
                        )}
                      </td>

                      {/* Jenis Pembayaran */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            p.payment_type === "dp"
                              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40"
                              : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40"
                          }`}
                        >
                          {p.payment_type === "dp" ? "DP (30%)" : "Pelunasan (100%)"}
                        </span>
                      </td>

                      {/* Total Nominal */}
                      <td className="px-5 py-4 font-bold text-slate-900 dark:text-slate-100 text-sm">
                        {rupiah(p.amount)}
                      </td>

                      {/* Bank Pengirim / Metode */}
                      <td className="px-5 py-4">
                        <div className="font-semibold uppercase text-slate-700 dark:text-slate-300">
                          {p.payment_method || "Transfer Bank"}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(p.created_at).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>

                      {/* Bukti Transfer */}
                      <td className="px-5 py-4">
                        {p.payment_proof ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewProofUrl(api.storageUrl(p.payment_proof))}
                              className="group relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 shrink-0 bg-slate-100 dark:bg-slate-800"
                            >
                              <img
                                src={api.storageUrl(p.payment_proof)}
                                alt="Bukti Struk"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                onError={(e) => {
                                  e.target.style.display = "none";
                                }}
                              />
                              <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                <IconEye className="w-4 h-4 text-white" />
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewProofUrl(api.storageUrl(p.payment_proof))}
                              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Lihat Bukti
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">
                            Tanpa Bukti (Tunai)
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            p.status === "verified"
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40"
                              : p.status === "rejected"
                              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40"
                              : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              p.status === "verified"
                                ? "bg-emerald-500"
                                : p.status === "rejected"
                                ? "bg-rose-500"
                                : "bg-amber-500"
                            }`}
                          />
                          {p.status === "verified"
                            ? "Disetujui"
                            : p.status === "rejected"
                            ? "Ditolak"
                            : "Menunggu"}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="flex items-center justify-end gap-2">
                            {/* Tombol Hijau: Verifikasi & Approve */}
                            <button
                              type="button"
                              onClick={() => handleVerify(p)}
                              disabled={verifyingId === p.id}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 flex items-center gap-1"
                            >
                              <IconCheck className="w-3.5 h-3.5" />
                              <span>{verifyingId === p.id ? "Memproses..." : "Approve"}</span>
                            </button>
                            {/* Tombol Merah: Tolak Pembayaran */}
                            <button
                              type="button"
                              onClick={() => handleOpenReject(p)}
                              className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition flex items-center gap-1"
                            >
                              <IconX className="w-3.5 h-3.5" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">
                            Selesai Diproses
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 dark:border-white/10 px-5 py-3 text-xs bg-slate-50 dark:bg-slate-800/40">
              <span className="text-slate-500 dark:text-slate-400">
                Menampilkan {payments.length} dari {meta.total} transaksi
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                  disabled={page >= meta.last_page}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Preview Bukti Gambar */}
      {previewProofUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in">
          <div className="relative max-w-2xl w-full rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 p-5 shadow-2xl text-[#1E293B] dark:text-[#F1F5F9]">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-white/10">
              <h3 className="font-bold text-base">
                Bukti Mutasi Pembayaran / Struk QRIS
              </h3>
              <button
                onClick={() => setPreviewProofUrl(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg transition"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 max-h-[70vh] overflow-auto flex justify-center bg-slate-100 dark:bg-slate-900 rounded-lg p-3">
              <img
                src={previewProofUrl}
                alt="Bukti Transfer"
                className="max-h-[65vh] object-contain rounded-md"
              />
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Periksa kesesuaian nominal, nomor referensi, dan rekening tujuan.
              </span>
              <a
                href={previewProofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
              >
                <span>Buka Ukuran Penuh</span>
                <IconExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tolak Pembayaran */}
      {rejectingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="relative max-w-md w-full rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-4 text-[#1E293B] dark:text-[#F1F5F9]">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
              <h3 className="font-bold text-base text-rose-600 dark:text-rose-400">
                Tolak Bukti Pembayaran #{rejectingPayment.id}
              </h3>
              <button
                onClick={() => setRejectingPayment(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Invoice #{rejectingPayment.rental?.booking_code} — Nominal: {rupiah(rejectingPayment.amount)}
            </p>

            {rejectError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/40 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {rejectError}
              </div>
            )}

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Alasan Penolakan <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Bukti transfer buram/nominal tidak sesuai dengan tagihan DP..."
                  className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingPayment(null)}
                  disabled={rejectBusy}
                  className="rounded-lg border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={rejectBusy}
                  className="rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50"
                >
                  {rejectBusy ? "Menyimpan..." : "Konfirmasi Tolak"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
