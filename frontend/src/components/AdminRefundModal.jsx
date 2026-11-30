import { useState } from "react";
import { IconX } from "./AdminIcons";
import { extractErrors } from "../services/api";
import { completeRentalRefund } from "../services/rentalService";
import { rupiah } from "../utils/format";

/**
 * Modal Tahap 2 Admin: Unggah bukti transfer pengembalian 50% DP ke rekening penyewa.
 */
export default function AdminRefundModal({ rental, onClose, onSuccess }) {
  const [proofFile, setProofFile] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      setError("Harap pilih file bukti transfer pengembalian DP (JPG/PNG/PDF).");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("refund_proof", proofFile);
      if (note.trim()) {
        formData.append("refund_note", note.trim());
      }
      const res = await completeRentalRefund(rental.id, formData);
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
            <h3 className="text-base font-bold">Selesaikan Transfer Refund 50% DP</h3>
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

        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
          <p className="font-bold">Nominal Transfer: {rupiah(rental.dp_refund_amount)}</p>
          <p>
            Bank Tujuan: <strong>{rental.refund_bank_name}</strong> &bull;{" "}
            <span className="font-mono font-bold">{rental.refund_account_number}</span>
          </p>
          <p>
            Atas Nama: <strong>{rental.refund_account_holder}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">
              Bukti Transfer Bank (JPG / PNG / PDF, maks 2 MB) *
            </label>
            <input
              type="file"
              accept="image/*,.pdf"
              required
              onChange={(e) => setProofFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-700"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Catatan Refund (Opsional)</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Misal: Transfer BCA berhasil pada..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-3 outline-none focus:ring-2 focus:ring-emerald-500"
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
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition disabled:opacity-50"
            >
              {busy ? "Mengunggah..." : "Konfirmasi Refund Selesai"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
