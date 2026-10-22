import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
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
  const [statusTab, setStatusTab] = useState("pending"); // 'pending' | 'verified' | 'rejected'
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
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

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminPayments(statusTab, page);
      setPayments(data.data ?? []);
      setMeta(data);
    } catch (err) {
      setError(extractErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, [statusTab, page]);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchPayments();
    }
  }, [user, fetchPayments]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 text-sm">
        Memverifikasi hak akses admin...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-md mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900 space-y-3">
        <span className="text-3xl">🚫</span>
        <h2 className="text-lg font-bold">Akses Terbatas</h2>
        <p className="text-xs text-rose-700">
          Halaman ini khusus diperuntukkan bagi Administrator untuk verifikasi mutasi pembayaran.
        </p>
        <Link
          to="/"
          className="inline-block rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 transition"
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
        `Pembayaran #${payment.id} (${payment.rental?.booking_code}) berhasil disetujui!`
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
        `Pembayaran #${rejectingPayment.id} telah ditolak dengan alasan tersimpan.`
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
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🛡️</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Panel Verifikasi Pembayaran
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Tinjau mutasi pembayaran DP (30%) dan pelunasan sewa armada dari pelanggan.
          </p>
        </div>

        {/* Tab Filter Status */}
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold self-start sm:self-auto">
          {[
            { id: "pending", label: "Antrean Masuk (Pending)" },
            { id: "verified", label: "Disetujui" },
            { id: "rejected", label: "Ditolak" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusTab(tab.id);
                setPage(1);
                setActionSuccess(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                statusTab === tab.id
                  ? "bg-white text-slate-900 shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>✓ {actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-600 hover:text-emerald-900">✕</button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
          <p className="mt-3 text-xs">Memuat antrean pembayaran...</p>
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <span className="text-3xl">📭</span>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            Tidak ada pembayaran berstatus &ldquo;{statusTab}&rdquo;
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Semua pembayaran di tab ini telah diproses.
          </p>
        </div>
      )}

      {!loading && !error && payments.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Invoice & Pemesan</th>
                  <th className="px-5 py-3.5">Jenis & Metode</th>
                  <th className="px-5 py-3.5">Nominal</th>
                  <th className="px-5 py-3.5">Bukti Transfer</th>
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const rental = p.rental;
                  const customer = rental?.user;
                  const isPending = p.status === "pending";

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4">
                        <Link
                          to={`/rentals/${p.rental_id}`}
                          className="font-mono font-bold text-teal-800 hover:underline block"
                        >
                          {rental?.booking_code ?? `#${p.rental_id}`}
                        </Link>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {customer?.name ?? "Pelanggan"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {customer?.phone ?? customer?.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            p.payment_type === "dp"
                              ? "bg-teal-100 text-teal-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {p.payment_type === "dp" ? "DP (30%)" : "Pelunasan"}
                        </span>
                        <p className="capitalize text-slate-600 mt-1">
                          Metode: {p.payment_method}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-black text-slate-900 text-sm">
                        {rupiah(p.amount)}
                      </td>

                      <td className="px-5 py-4">
                        {p.payment_proof ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewProofUrl(api.storageUrl(p.payment_proof))
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-slate-50 shadow-2xs"
                          >
                            <span>🧾</span>
                            <span>Lihat Bukti</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 italic">
                            Tanpa berkas (Cash)
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-500 text-[11px]">
                        {new Date(p.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleVerify(p)}
                              disabled={verifyingId === p.id}
                              className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-teal-900 transition disabled:opacity-50"
                            >
                              {verifyingId === p.id ? "Memproses..." : "Setujui"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenReject(p)}
                              className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 transition shadow-2xs"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                              p.status === "verified"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {p.status}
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
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs">
              <span className="text-slate-500">
                Menampilkan {payments.length} dari {meta.total} data
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded border border-slate-300 px-3 py-1 text-slate-700 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                  disabled={page >= meta.last_page}
                  className="rounded border border-slate-300 px-3 py-1 text-slate-700 disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="relative max-w-2xl w-full rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-800">
                Bukti Pembayaran / Transfer
              </h3>
              <button
                onClick={() => setPreviewProofUrl(null)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1"
              >
                ✕
              </button>
            </div>
            <div className="mt-3 max-h-[75vh] overflow-auto flex justify-center bg-slate-100 rounded-xl p-2">
              <img
                src={previewProofUrl}
                alt="Bukti Transfer"
                className="max-h-[70vh] object-contain rounded-lg"
              />
            </div>
            <div className="mt-3 text-right">
              <a
                href={previewProofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900"
              >
                Buka di Tab Baru ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tolak Pembayaran */}
      {rejectingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative max-w-md w-full rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Tolak Pembayaran #{rejectingPayment.id}
            </h3>
            <p className="text-xs text-slate-500">
              Invoice #{rejectingPayment.rental?.booking_code} — Nominal: {rupiah(rejectingPayment.amount)}
            </p>

            {rejectError && (
              <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                {rejectError}
              </div>
            )}

            <form onSubmit={handleConfirmReject} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alasan Penolakan <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Misal: Bukti transfer buram/tidak terbaca, nominal kurang, atau nomor referensi tidak valid..."
                  required
                  maxLength={500}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingPayment(null)}
                  disabled={rejectBusy}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={rejectBusy}
                  className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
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
