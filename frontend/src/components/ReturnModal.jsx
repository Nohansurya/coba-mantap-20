import { useState, useEffect } from "react";
import { returnService } from "../services/returnService";
import {
  IconRotateCcw,
  IconCar,
  IconAlertTriangle,
  IconCheck,
  IconX,
  IconPrinter,
  IconSparkles,
  IconWallet,
  IconBanknote,
  IconBuilding,
  IconQrCode,
} from "./AdminIcons";
import { formatDateTime, nowWitaParts, rupiah } from "../utils/format";

export default function ReturnModal({ isOpen, onClose, rentalItem, onSuccess }) {
  const initialWita = nowWitaParts();
  const today = initialWita.date;
  const currentTime = initialWita.time;

  const [returnDate, setReturnDate] = useState(today);
  const [returnTime, setReturnTime] = useState(currentTime);
  const [isManualHours, setIsManualHours] = useState(false);
  const [manualHours, setManualHours] = useState(0);
  const [damageNotes, setDamageNotes] = useState("");
  const [damageFine, setDamageFine] = useState(0);
  const [collectSettlement, setCollectSettlement] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  const [calcPreview, setCalcPreview] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Kalkulasi preview denda & rekonsiliasi sisa tagihan setiap input berubah
  useEffect(() => {
    if (!isOpen || !rentalItem?.id) return;

    let isCancelled = false;

    const fetchPreview = async () => {
      setIsCalculating(true);
      setErrorMsg("");

      try {
        const payload = {
          rental_item_id: rentalItem.id,
          return_date: returnDate,
          return_time: returnTime,
          damage_fine: Number(damageFine) || 0,
          collect_settlement: collectSettlement,
        };

        if (isManualHours) {
          payload.late_hours = Number(manualHours) || 0;
        }

        const res = await returnService.calculateFine(payload);
        if (!isCancelled && res.data) {
          setCalcPreview(res.data);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Gagal kalkulasi denda:", err);
          setErrorMsg(err.response?.data?.message || "Gagal menghitung simulasi denda.");
        }
      } finally {
        if (!isCancelled) setIsCalculating(false);
      }
    };

    fetchPreview();

    return () => {
      isCancelled = true;
    };
  }, [
    isOpen,
    rentalItem?.id,
    returnDate,
    returnTime,
    isManualHours,
    manualHours,
    damageFine,
    collectSettlement,
  ]);

  if (!isOpen || !rentalItem) return null;

  const vehicle = rentalItem.vehicle || {};
  const rental = rentalItem.rental || {};
  const rentalPayments = rental.payments || [];

  const fallbackGrandTotal = Number(rental.grand_total) || 0;
  const fallbackPaidPrincipal = rentalPayments
    .filter((p) => p.status === "verified" && ["dp", "settlement"].includes(p.payment_type))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const fallbackRemainingBalance = Math.max(0, fallbackGrandTotal - fallbackPaidPrincipal);
  const fallbackRemainingActive = Array.isArray(rental.items)
    ? rental.items.filter((it) => it.status !== "returned" && it.id !== rentalItem.id).length
    : 0;

  const grandTotal = Number(calcPreview?.grand_total ?? fallbackGrandTotal);
  const paidPrincipal = Number(calcPreview?.paid_principal ?? fallbackPaidPrincipal);
  const remainingRentalBalance = Number(
    calcPreview?.remaining_rental_balance ?? fallbackRemainingBalance
  );
  const remainingActiveAfterThis = Number(
    calcPreview?.remaining_active_after_this ?? fallbackRemainingActive
  );
  const isFinalUnit = calcPreview?.is_final_unit ?? remainingActiveAfterThis === 0;
  const settlementDue = Number(
    calcPreview?.settlement_due ??
      (remainingRentalBalance > 0 && (isFinalUnit || collectSettlement)
        ? remainingRentalBalance
        : 0)
  );

  const totalFineCalculated = Number(calcPreview?.total_fine ?? 0);
  const totalDueNow = Number(
    calcPreview?.total_payment_due ?? settlementDue + totalFineCalculated
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (totalDueNow > 0 && !paymentConfirmed) {
      setErrorMsg("Harap centang konfirmasi bahwa pembayaran pelunasan & denda telah diterima di lokasi.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        rental_item_id: rentalItem.id,
        return_date: returnDate,
        return_time: returnTime,
        damage_notes: damageNotes,
        damage_fine: Number(damageFine) || 0,
        payment_method: paymentMethod,
        fine_payment_method: paymentMethod,
        collect_settlement: collectSettlement,
        confirm_payment: totalDueNow > 0 ? paymentConfirmed : true,
      };

      if (isManualHours) {
        payload.late_hours = Number(manualHours) || 0;
      }

      const response = await returnService.submitReturn(payload);
      if (onSuccess) {
        onSuccess(response);
      }
      onClose();
    } catch (err) {
      console.error("Gagal proses pengembalian:", err);
      setErrorMsg(
        err.response?.data?.message ||
          err.response?.data?.errors?.rental_item_id?.[0] ||
          err.response?.data?.errors?.confirm_payment?.[0] ||
          "Terjadi kesalahan saat memproses pengembalian unit."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-[#1E293B] rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-white/10 text-[#1E293B] dark:text-[#F1F5F9]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <IconRotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Inspeksi Pengembalian, Denda & Pelunasan (Check-Out)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kalkulasi pelunasan sewa, denda keterlambatan, dan inspeksi fisik bodi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg transition"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs font-medium">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 rounded-lg flex items-center gap-2">
              <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Info Sewa: Tgl & Jam Perjanjian Kembali vs Tgl & Jam Aktual */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="w-16 h-12 object-cover rounded-lg border border-slate-200 dark:border-white/10"
                />
              ) : (
                <div className="w-16 h-12 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center text-slate-500">
                  <IconCar className="w-6 h-6" />
                </div>
              )}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{vehicle.name}</h4>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded font-mono font-bold">
                    {vehicle.license_plate}
                  </span>
                  <span>•</span>
                  <span>Tarif: {rupiah(vehicle.daily_rate)}/hari</span>
                </div>
              </div>
            </div>

            <div className="text-right sm:border-l sm:pl-4 border-slate-200 dark:border-white/10 w-full sm:w-auto">
              <span className="text-[11px] text-slate-400 block">Jadwal Kembali &amp; Batas Bebas Denda:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                {formatDateTime(calcPreview?.effective_end_date || rentalItem.end_date)}
              </span>
              {calcPreview?.grace_deadline && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                  Toleransi s/d {formatDateTime(calcPreview.grace_deadline)}
                </span>
              )}
              {rental.booking_code && (
                <span className="block text-xs text-blue-600 dark:text-blue-400 font-mono mt-0.5 font-bold">
                  #{rental.booking_code}
                </span>
              )}
            </div>
          </div>

          {/* Form Input Waktu Pengembalian Aktual */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Aktual Kembali <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Jam Aktual Kembali (WITA) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Admin bebas menginput jam kembali di luar 07:00–21:00 WITA (misal telat malam). Toleransi keterlambatan 15 menit. Setelah selesai, unit masuk status <strong>Menunggu Konfirmasi</strong> (otomatis aktif kembali dalam 24 jam).
            </p>
          </div>

          {/* Toggle Manual Hours Override */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-white/10 space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isManualHours}
                onChange={(e) => setIsManualHours(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <span>Atur Jam Keterlambatan Secara Manual (Override Sistem)</span>
            </label>
            {isManualHours && (
              <div className="pt-2 flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={manualHours}
                  onChange={(e) => setManualHours(e.target.value)}
                  placeholder="0"
                  className="w-28 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Jam terlambat dari batas waktu sewa
                </span>
              </div>
            )}
          </div>

          {/* Denda Kerusakan Fisik */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Denda Kerusakan Fisik / Baret Baru (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="5000"
              value={damageFine}
              onChange={(e) => setDamageFine(e.target.value)}
              placeholder="Contoh: 150000"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Catatan Kondisi Fisik Armada */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Kondisi Fisik Akhir Armada
            </label>
            <textarea
              rows={2}
              value={damageNotes}
              onChange={(e) => setDamageNotes(e.target.value)}
              placeholder="Catatan inspeksi akhir bodi, kelengkapan kunci, toolkit, dan kebersihan unit..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            />
          </div>

          {/* KALKULATOR PELUNASAN SEWA & DENDA PENGEMBALIAN */}
          <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-800/40">
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <IconSparkles className="w-3.5 h-3.5 text-blue-500" />
                <span>Rekonsiliasi Pelunasan & Denda Pengembalian</span>
              </span>
              {isCalculating && (
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold animate-pulse">
                  Menghitung...
                </span>
              )}
            </div>

            <div className="p-4 space-y-3 text-xs">
              {/* Rincian Pokok Sewa */}
              <div className="space-y-1.5 pb-2.5 border-b border-dashed border-slate-200 dark:border-white/10">
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Total Invoice Sewa:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {rupiah(grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Sudah Dibayar (DP / Terverifikasi):</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    - {rupiah(paidPrincipal)}
                  </span>
                </div>
                <div className="flex justify-between items-center font-bold text-slate-700 dark:text-slate-200">
                  <span>Sisa Tagihan Sewa:</span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {rupiah(remainingRentalBalance)}
                  </span>
                </div>
              </div>

              {/* Opsi/Info Partial Return */}
              {!isFinalUnit && remainingRentalBalance > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 space-y-2 text-[11px] text-amber-900 dark:text-amber-200">
                  <p>
                    Masih terdapat <strong>{remainingActiveAfterThis} unit lain</strong> yang aktif pada invoice ini. Pelunasan penuh wajib diselesaikan saat unit terakhir kembali.
                  </p>
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collectSettlement}
                      onChange={(e) => setCollectSettlement(e.target.checked)}
                      className="rounded text-blue-600 h-3.5 w-3.5"
                    />
                    <span>Sekalian lunasi sisa tagihan sewa sekarang ({rupiah(remainingRentalBalance)})</span>
                  </label>
                </div>
              )}

              {isFinalUnit && remainingRentalBalance > 0 && (
                <div className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40 text-[11px] font-semibold text-blue-800 dark:text-blue-300">
                  Unit terakhir pada invoice ini: pelunasan sisa tagihan sewa wajib dibayar saat pengembalian.
                </div>
              )}

              {/* Rincian Denda */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Durasi Keterlambatan:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {calcPreview
                      ? calcPreview.within_grace_period
                        ? `0 Jam (telat ${calcPreview.late_minutes} mnt — toleransi 15 mnt)`
                        : `${calcPreview.late_hours} Jam${calcPreview.late_minutes > 0 ? ` (${calcPreview.late_minutes} mnt)` : ""}`
                      : "-"}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Denda Keterlambatan ({calcPreview?.tier_description || "Tepat Waktu"}):</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {rupiah(calcPreview?.late_fine || 0)}
                  </span>
                </div>


                {Number(damageFine) > 0 && (
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                    <span>Biaya Kerusakan Fisik:</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      {rupiah(damageFine)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center font-bold text-slate-700 dark:text-slate-200">
                  <span>Total Akumulasi Denda:</span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {rupiah(totalFineCalculated)}
                  </span>
                </div>
              </div>

              {/* Total Wajib Dibayar Saat Ini */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 flex justify-between items-center font-bold">
                <span className="text-slate-900 dark:text-white flex items-center gap-1.5">
                  <IconWallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Total Wajib Dibayar Saat Pengembalian:</span>
                </span>
                <span
                  className={`font-black text-sm px-2.5 py-1 rounded-lg ${
                    totalDueNow > 0
                      ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                      : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {rupiah(totalDueNow)}
                </span>
              </div>
            </div>
          </div>

          {/* Metode Pembayaran & Konfirmasi Pelunasan di Lokasi */}
          {totalDueNow > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Metode Pembayaran Pelunasan & Denda di Lokasi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "cash", label: "Cash / Tunai", icon: IconBanknote },
                    { id: "transfer", label: "Transfer Bank", icon: IconBuilding },
                    { id: "qris", label: "QRIS", icon: IconQrCode },
                  ].map((m) => {
                    const MethodIcon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-bold transition cursor-pointer ${
                          active
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                            : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <MethodIcon className="w-4 h-4 shrink-0" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentConfirmed}
                  onChange={(e) => setPaymentConfirmed(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                />
                <span className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  Saya mengonfirmasi total pembayaran sebesar{" "}
                  <strong>{rupiah(totalDueNow)}</strong> telah diterima dari penyewa di lokasi pengembalian.
                </span>
              </label>
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
            {/* Tombol Cetak Invoice Pengembalian */}
            <button
              type="button"
              onClick={handlePrintInvoice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              <IconPrinter className="w-4 h-4 text-slate-500" />
              <span>Cetak Invoice Pengembalian</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isCalculating || (totalDueNow > 0 && !paymentConfirmed)}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <IconCheck className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? "Menyimpan Check-out..."
                    : isFinalUnit
                    ? "Lunasi & Selesaikan Booking"
                    : "Simpan Pengembalian Parsial"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
