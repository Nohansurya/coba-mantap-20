import { useState } from "react";
import { submitPayment } from "../services/rentalService";
import { extractErrors } from "../services/api";
import { rupiah } from "../utils/format";
import TermsAndConditionsModal from "./TermsAndConditionsModal";

export default function PaymentModal({
  isOpen,
  onClose,
  rental,
  paymentType = "dp", // 'dp' | 'settlement'
  suggestedAmount = 0,
  onSuccess,
}) {
  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  if (!isOpen || !rental) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (selected.size > 2 * 1024 * 1024) {
      setError({ message: "Ukuran berkas maksimal 2 MB." });
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    setError(null);
    setFile(selected);

    if (selected.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!termsAgreed) {
      setError({ message: "Anda wajib menyetujui Syarat & Ketentuan sewa sebelum mengirim pembayaran." });
      return;
    }

    if (paymentMethod !== "cash" && !file) {
      setError({ message: "Silakan unggah bukti transfer / pembayaran." });
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("rental_id", rental.id);
      formData.append("payment_type", paymentType);
      formData.append("payment_method", paymentMethod);
      if (file && paymentMethod !== "cash") {
        formData.append("payment_proof", file);
      }

      const res = await submitPayment(formData);
      if (onSuccess) {
        onSuccess(res);
      }
      onClose();
    } catch (err) {
      setError(extractErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const isDp = paymentType === "dp";

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
        <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/10">
          {/* Header Modal */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/75 px-6 py-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {isDp ? "💳 Pembayaran Uang Muka (DP)" : "💳 Pembayaran Pelunasan"}
              </h3>
              <p className="text-xs text-slate-500">
                Invoice #{rental.booking_code}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
            >
              <span className="sr-only">Tutup</span>
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
                <p className="font-semibold">{error.message}</p>
                {error.errors && (
                  <ul className="mt-1 list-inside list-disc text-xs text-red-700">
                    {Object.values(error.errors).flat().map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Rincian Tagihan */}
            <div className="rounded-2xl bg-teal-50/70 p-4 border border-teal-100">
              <div className="flex items-center justify-between text-sm text-teal-900">
                <span>{isDp ? "Nominal DP (30%)" : "Sisa Tagihan Pelunasan"}</span>
                <span className="text-xl font-black text-teal-800">
                  {rupiah(suggestedAmount)}
                </span>
              </div>
              <p className="mt-1 text-xs text-teal-700">
                {isDp
                  ? "DP 30% diperlukan agar pesanan disetujui & unit diamankan dari jadwal pemesan lain."
                  : "Pelunasan dapat dibayarkan sebelum serah terima unit kendaraan."}
              </p>
            </div>

            {/* Pilihan Metode Pembayaran */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Pilih Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: "transfer", label: "Transfer Bank", icon: "🏦" },
                  { id: "qris", label: "QRIS Instant", icon: "📱" },
                  { id: "cash", label: "Tunai / Cash", icon: "💵" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition ${
                      paymentMethod === m.id
                        ? "border-teal-700 bg-teal-50/50 text-teal-900 shadow-sm ring-1 ring-teal-600"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-2xl mb-1">{m.icon}</span>
                    <span className="text-xs font-semibold">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Instruksi Pembayaran */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2 text-slate-700">
              {paymentMethod === "transfer" && (
                <div>
                  <p className="font-semibold text-slate-900 mb-1.5">
                    Rekening Resmi Rental Bali:
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-200">
                      <div>
                        <p className="font-bold text-slate-800">Bank BCA</p>
                        <p className="font-mono text-teal-800 font-semibold">
                          7720-123-456
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400">a.n. PT Rental Bali Sukses</span>
                    </div>
                    <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-200">
                      <div>
                        <p className="font-bold text-slate-800">Bank Mandiri</p>
                        <p className="font-mono text-teal-800 font-semibold">
                          145-00-9876543
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400">a.n. PT Rental Bali Sukses</span>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === "qris" && (
                <div className="text-center py-2 space-y-2">
                  <p className="font-semibold text-slate-900">
                    Scan QRIS untuk Pembayaran Cepat
                  </p>
                  <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-dashed border-teal-500 bg-white p-2">
                    <div className="flex flex-col items-center">
                      <span className="text-4xl">🏁</span>
                      <span className="mt-1 font-mono text-[10px] font-bold text-slate-600">
                        QRIS RENTAL BALI
                      </span>
                      <span className="text-[9px] text-slate-400">NMID: ID1020003456</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Mendukung GoPay, OVO, Dana, ShopeePay, BCA Mobile, Livin, dll.
                  </p>
                </div>
              )}

              {paymentMethod === "cash" && (
                <div className="py-1">
                  <p className="font-semibold text-slate-900">
                    Pembayaran Tunai di Lokasi
                  </p>
                  <p className="text-slate-600 mt-1">
                    Anda dapat membayar langsung di kantor kami saat pengambilan kendaraan atau kepada supir kami saat serah terima unit di Bandara/Hotel.
                  </p>
                </div>
              )}
            </div>

            {/* Upload Bukti Pembayaran (Wajib jika Transfer atau QRIS) */}
            {paymentMethod !== "cash" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Unggah Bukti Transfer / Pembayaran <span className="text-red-600">*</span>
                </label>
                <div className="relative mt-1 flex justify-center rounded-2xl border-2 border-dashed border-slate-300 px-6 pt-5 pb-6 transition hover:border-teal-600">
                  <div className="space-y-1 text-center">
                    {previewUrl ? (
                      <div className="mx-auto mb-2 max-h-36 overflow-hidden rounded-xl border border-slate-200">
                        <img
                          src={previewUrl}
                          alt="Preview Bukti"
                          className="mx-auto max-h-36 object-contain"
                        />
                      </div>
                    ) : (
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 text-xl">
                        🧾
                      </div>
                    )}

                    <div className="flex text-xs text-slate-600 justify-center">
                      <label
                        htmlFor="payment_proof"
                        className="relative cursor-pointer rounded-md font-semibold text-teal-800 hover:text-teal-900 focus-within:outline-none"
                      >
                        <span>Pilih berkas bukti</span>
                        <input
                          id="payment_proof"
                          name="payment_proof"
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,application/pdf"
                          onChange={handleFileChange}
                          className="sr-only"
                          required={paymentMethod !== "cash"}
                        />
                      </label>
                      <p className="pl-1">atau tarik ke sini</p>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      PNG, JPG, atau PDF maksimal 2 MB
                    </p>
                    {file && (
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        ✓ Terpilih: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Checkbox Persetujuan Syarat & Ketentuan Sewa */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-teal-800 focus:ring-teal-700 cursor-pointer"
                  required
                />
                <span className="text-xs text-slate-700 leading-normal">
                  Saya menyetujui seluruh{" "}
                  <button
                    type="button"
                    onClick={() => setIsTermsOpen(true)}
                    className="font-bold text-teal-800 underline hover:text-teal-950 inline"
                  >
                    Syarat & Ketentuan Sewa
                  </button>{" "}
                  (termasuk formula denda keterlambatan 10%/jam s.d. 6 jam & tarif harian jika &gt; 6 jam, serta kewajiban dokumen).
                </span>
              </label>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy || !termsAgreed}
                className="rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-900 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {busy ? (
                  <>
                    <span className="animate-spin text-sm">⏳</span>
                    <span>Mengirim Bukti...</span>
                  </>
                ) : (
                  <>
                    <span>Kirim Pembayaran</span>
                    <span>→</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Modal Pratinjau Syarat & Ketentuan */}
      <TermsAndConditionsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        showAcceptButton={false}
      />
    </>
  );
}
