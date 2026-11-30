import { useState } from "react";
import { IconX } from "./AdminIcons";
import { extractErrors } from "../services/api";
import { forceCancelRental, reviewRentalCancellation } from "../services/rentalService";
import { rupiah } from "../utils/format";

/**
 * Modal terpadu untuk aksi pembatalan oleh Admin:
 * - mode: 'approve' | 'reject' | 'force_cancel'
 */
export default function AdminCancellationModal({ mode, rental, onClose, onSuccess }) {
  const defaultNote =
    mode === "approve"
      ? rental.refund_eligible
        ? "Pengajuan pembatalan disetujui (>= H-1). Refund 50% DP menunggu proses transfer oleh admin."
        : "Pengajuan pembatalan disetujui (< 24 jam sebelum serah terima). DP hangus 100%."
      : "";

  const [note, setNote] = useState(defaultNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if ((mode === "reject" || mode === "force_cancel") && note.trim().length < 5) {
      setError("Harap isi catatan/alasan minimal 5 karakter.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res =
        mode === "force_cancel"
          ? await forceCancelRental(rental.id, note.trim())
          : await reviewRentalCancellation(rental.id, mode, note.trim());

      onSuccess?.(res);
      onClose();
    } catch (err) {
      setError(extractErrors(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-2xl space-y-4 text-[#1E293B] dark:text-[#F1F5F9]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">
              {mode === "approve"
                ? "Setujui Pembatalan Booking"
                : mode === "reject"
                ? "Tolak Pengajuan Pembatalan"
                : "Batalkan Transaksi oleh Admin"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Invoice #{rental.booking_code} &bull; {rental.user?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>

        {mode === "approve" && (
          <div
            className={`rounded-xl border p-3 text-xs space-y-1 ${
              rental.refund_eligible
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200"
                : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-200"
            }`}
          >
            {rental.refund_eligible ? (
              <>
                <p className="font-bold">
                  Berhak Refund 50% DP ({rupiah(rental.dp_refund_amount)})
                </p>
                <p>
                  Diajukan &ge; H-1. Setelah disetujui, jadwal unit dilepas dan status masuk ke tab{" "}
                  <strong>Transfer Refund 50% DP</strong> ke rekening{" "}
                  <strong>
                    {rental.refund_bank_name} {rental.refund_account_number}
                  </strong>{" "}
                  a.n. <strong>{rental.refund_account_holder}</strong>.
                </p>
              </>
            ) : (
              <p>
                Pengajuan dilakukan <strong>&lt; 24 jam</strong> sebelum serah terima. Jadwal unit
                akan dilepaskan dan <strong>DP hangus 100%</strong>.
              </p>
            )}
          </div>
        )}

        {mode === "force_cancel" && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 p-3 text-xs text-amber-900 dark:text-amber-200">
            Gunakan fitur ini untuk membatalkan transaksi secara langsung tanpa pengajuan penyewa
            (misalnya transaksi tidak sah atau bukti pembayaran fiktif). Pembatalan ini berlaku{" "}
            <strong>0% refund DP</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">
              {mode === "force_cancel"
                ? "Alasan Pembatalan Transaksi *"
                : mode === "reject"
                ? "Alasan Penolakan (Ditampilkan ke Penyewa) *"
                : "Catatan Admin (Opsional)"}
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required={mode !== "approve"}
              placeholder={
                mode === "force_cancel"
                  ? "Contoh: Transaksi tidak sah / bukti pembayaran tidak sesuai mutasi bank..."
                  : mode === "reject"
                  ? "Contoh: Alasan kurang kuat dan unit sudah disiapkan untuk jadwal sewa..."
                  : "Catatan tambahan persetujuan..."
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && <p className="text-rose-600 dark:text-rose-400 font-semibold">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`px-4 py-2 rounded-lg text-white font-bold transition disabled:opacity-50 ${
                mode === "reject"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : mode === "approve" && rental.refund_eligible
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {busy
                ? "Memproses..."
                : mode === "approve"
                ? "Konfirmasi Setujui Batal"
                : mode === "reject"
                ? "Tolak Ajuan Batal"
                : "Batalkan Transaksi Sekarang"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
