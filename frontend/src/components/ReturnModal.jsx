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
  IconClock,
  IconGasPump,
} from "./AdminIcons";
import { rupiah } from "../utils/format";

export default function ReturnModal({ isOpen, onClose, rentalItem, onSuccess }) {
  const today = new Date().toISOString().split("T")[0];
  const currentTime = new Date().toTimeString().slice(0, 5);

  const [returnDate, setReturnDate] = useState(today);
  const [returnTime, setReturnTime] = useState(currentTime);
  const [isManualHours, setIsManualHours] = useState(false);
  const [manualHours, setManualHours] = useState(0);
  const [damageNotes, setDamageNotes] = useState("");
  const [damageFine, setDamageFine] = useState(0);
  const [fuelFine, setFuelFine] = useState(0);
  const [securityDeposit, setSecurityDeposit] = useState(500000); // Deposit Rp 500.000
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [calcPreview, setCalcPreview] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Kalkulasi preview denda setiap input berubah
  useEffect(() => {
    if (!isOpen || !rentalItem?.id) return;

    let isCancelled = false;

    const fetchPreview = async () => {
      setIsCalculating(true);
      setErrorMsg("");

      try {
        const totalDamageAndFuel = (Number(damageFine) || 0) + (Number(fuelFine) || 0);
        const payload = {
          rental_item_id: rentalItem.id,
          return_date: returnDate,
          return_time: returnTime,
          damage_fine: totalDamageAndFuel,
        };

        if (isManualHours) {
          payload.late_hours = Number(manualHours) || 0;
        }

        const res = await returnService.calculateFine(payload);
        if (!isCancelled && res.data) {
          setCalcPreview({
            ...res.data,
            cached: res.cached,
          });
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
    fuelFine,
  ]);

  if (!isOpen || !rentalItem) return null;

  const vehicle = rentalItem.vehicle || {};
  const rental = rentalItem.rental || {};

  const totalDamageAndFuel = (Number(damageFine) || 0) + (Number(fuelFine) || 0);
  const totalFineCalculated = (calcPreview?.total_fine || 0);
  const remainingDeposit = Math.max(0, securityDeposit - totalFineCalculated);
  const excessToPay = Math.max(0, totalFineCalculated - securityDeposit);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        rental_item_id: rentalItem.id,
        return_date: returnDate,
        return_time: returnTime,
        damage_notes: damageNotes,
        damage_fine: totalDamageAndFuel,
        fine_payment_method: paymentMethod,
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
                Inspeksi Pengembalian & Denda (Check-Out)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kalkulasi denda keterlambatan, inspeksi fisik bodi & selisih bahan bakar
              </p>
            </div>
          </div>
          <button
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
              <span className="text-[11px] text-slate-400 block">Jadwal Perjanjian Kembali:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {rentalItem.end_date} (Pukul 23:59)
              </span>
              {rental.booking_code && (
                <span className="block text-xs text-blue-600 dark:text-blue-400 font-mono mt-0.5 font-bold">
                  #{rental.booking_code}
                </span>
              )}
            </div>
          </div>

          {/* Form Input Waktu Pengembalian Aktual */}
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
                Jam Aktual Kembali <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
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

          {/* Denda BBM & Kerusakan Fisik */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <IconGasPump className="w-4 h-4 text-amber-500" />
                <span>Denda Selisih BBM (Rp)</span>
              </label>
              <input
                type="number"
                min="0"
                step="5000"
                value={fuelFine}
                onChange={(e) => setFuelFine(e.target.value)}
                placeholder="Contoh: 50000"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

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

          {/* KALKULATOR DENDA OTOMATIS & PENGURANGAN DEPOSIT */}
          <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-800/40">
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <IconSparkles className="w-3.5 h-3.5 text-blue-500" />
                <span>Kalkulator Denda Otomatis & Rekonsiliasi Deposit</span>
              </span>
              {isCalculating && (
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold animate-pulse">
                  Menghitung Denda...
                </span>
              )}
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>Durasi Keterlambatan:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {calcPreview ? `${calcPreview.late_hours} Jam` : "-"}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>Denda Keterlambatan ({calcPreview?.tier_description || "Tepat Waktu"}):</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {rupiah(calcPreview?.late_fine || 0)}
                </span>
              </div>

              {Number(fuelFine) > 0 && (
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Denda Selisih BBM:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {rupiah(fuelFine)}
                  </span>
                </div>
              )}

              {Number(damageFine) > 0 && (
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Biaya Kerusakan Fisik:</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    {rupiah(damageFine)}
                  </span>
                </div>
              )}

              {/* Total Denda */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex justify-between items-center font-bold">
                <span>Total Akumulasi Denda:</span>
                <span className="text-sm font-black text-rose-600 dark:text-rose-400">
                  {rupiah(totalFineCalculated)}
                </span>
              </div>

              {/* Rekonsiliasi Deposit Jaminan */}
              <div className="pt-2 border-t border-dashed border-slate-200 dark:border-white/10 space-y-1.5">
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Uang Jaminan / Deposit Penyewa:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {rupiah(securityDeposit)}
                  </span>
                </div>

                <div className="flex justify-between items-center font-bold text-xs">
                  <span>
                    {totalFineCalculated > securityDeposit
                      ? "Sisa Tagihan Denda yang Wajib Dibayar Penyewa:"
                      : "Sisa Deposit yang Dikembalikan ke Penyewa:"}
                  </span>
                  <span
                    className={`font-black text-sm px-2 py-0.5 rounded-lg ${
                      totalFineCalculated > securityDeposit
                        ? "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400"
                        : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {totalFineCalculated > securityDeposit
                      ? rupiah(excessToPay)
                      : rupiah(remainingDeposit)}
                  </span>
                </div>
              </div>
            </div>
          </div>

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
              {/* Tutup Booking & Set Unit ke Status 'Tersedia' */}
              <button
                type="submit"
                disabled={isSubmitting || isCalculating}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <IconCheck className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? "Menyimpan Check-out..."
                    : "Tutup Booking & Set Unit 'Tersedia'"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
