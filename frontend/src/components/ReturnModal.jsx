import React, { useState, useEffect } from 'react';
import { returnService } from '../services/returnService';

export default function ReturnModal({ isOpen, onClose, rentalItem, onSuccess }) {
  const today = new Date().toISOString().split('T')[0];
  const currentTime = new Date().toTimeString().slice(0, 5);

  const [returnDate, setReturnDate] = useState(today);
  const [returnTime, setReturnTime] = useState(currentTime);
  const [isManualHours, setIsManualHours] = useState(false);
  const [manualHours, setManualHours] = useState(0);
  const [damageNotes, setDamageNotes] = useState('');
  const [damageFine, setDamageFine] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const [calcPreview, setCalcPreview] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  // Kalkulasi preview denda setiap input berubah
  useEffect(() => {
    if (!isOpen || !rentalItem?.id) return;

    let isCancelled = false;

    const fetchPreview = async () => {
      setIsCalculating(true);
      setErrorMsg('');

      try {
        const payload = {
          rental_item_id: rentalItem.id,
          return_date: returnDate,
          return_time: returnTime,
          damage_fine: Number(damageFine) || 0,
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
          console.error('Gagal kalkulasi denda:', err);
          setErrorMsg(err.response?.data?.message || 'Gagal menghitung simulasi denda.');
        }
      } finally {
        if (!isCancelled) setIsCalculating(false);
      }
    };

    fetchPreview();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, rentalItem?.id, returnDate, returnTime, isManualHours, manualHours, damageFine]);

  if (!isOpen || !rentalItem) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        rental_item_id: rentalItem.id,
        return_date: returnDate,
        return_time: returnTime,
        damage_notes: damageNotes,
        damage_fine: Number(damageFine) || 0,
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
      console.error('Gagal proses pengembalian:', err);
      setErrorMsg(
        err.response?.data?.message ||
          err.response?.data?.errors?.rental_item_id?.[0] ||
          'Terjadi kesalahan saat memproses pengembalian unit.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const vehicle = rentalItem.vehicle || {};
  const rental = rentalItem.rental || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-100">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="p-2 bg-white/10 rounded-xl text-xl">🔄</span>
            <div>
              <h3 className="text-lg font-bold">Pemeriksaan & Pengembalian Unit</h3>
              <p className="text-xs text-emerald-100">Kalkulasi Denda Keterlambatan & Kondisi Armada Fisik</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-sm">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Info Kendaraan & Booking */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="w-16 h-12 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <div className="w-16 h-12 bg-slate-200 rounded-lg flex items-center justify-center text-xl">🚗</div>
              )}
              <div>
                <h4 className="font-bold text-slate-900 text-base">{vehicle.name}</h4>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded font-mono font-medium">
                    {vehicle.license_plate}
                  </span>
                  <span>•</span>
                  <span>Tarif: {formatRupiah(vehicle.daily_rate)}/hari</span>
                </div>
              </div>
            </div>

            <div className="text-right sm:border-l sm:pl-4 border-slate-200 w-full sm:w-auto">
              <span className="text-xs text-slate-400 block">Jadwal Selesai Sewa</span>
              <span className="font-semibold text-slate-800 text-xs sm:text-sm">
                {rentalItem.end_date} (Pukul 23:59)
              </span>
              {rental.booking_code && (
                <span className="block text-xs text-indigo-600 font-mono mt-0.5">
                  Ref: {rental.booking_code}
                </span>
              )}
            </div>
          </div>

          {/* Form Input Waktu Pengembalian */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Pengembalian Aktual <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Waktu Pengembalian Aktual
              </label>
              <input
                type="time"
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {/* Toggle Manual Hours Override */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isManualHours}
                  onChange={(e) => setIsManualHours(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span>Input Jam Keterlambatan Manual (Override Otomatis)</span>
              </label>
            </div>
            {isManualHours && (
              <div className="pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={manualHours}
                    onChange={(e) => setManualHours(e.target.value)}
                    placeholder="0"
                    className="w-32 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  <span className="text-xs text-slate-500">Jam terlambat dari batas waktu sewa</span>
                </div>
              </div>
            )}
          </div>

          {/* Catatan Kerusakan & Biaya Fisik */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Kondisi Fisik Armada & BBM
              </label>
              <textarea
                rows={2}
                value={damageNotes}
                onChange={(e) => setDamageNotes(e.target.value)}
                placeholder="Misal: Kondisi bodi mulus, bbm sesuai posisi awal. Atau: Lecet pada bemper depan kanan..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Biaya Kerusakan Fisik / Selisih BBM (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={damageFine}
                  onChange={(e) => setDamageFine(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              {calcPreview && calcPreview.total_fine > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Metode Pelunasan Denda
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="cash">💵 Tunai / Kas di Tempat</option>
                    <option value="transfer">🏦 Transfer Bank</option>
                    <option value="qris">📱 QRIS Instan</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Live Fine Calculation Preview Card */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
            <div className="bg-slate-100/80 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <span>⚡</span> Rincian Kalkulasi Denda Realtime
                </span>
                {calcPreview?.cached && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded font-mono">
                    ⚡ Server Cache Hit
                  </span>
                )}
              </div>
              {isCalculating && (
                <span className="text-[11px] text-emerald-600 animate-pulse font-medium">Menghitung...</span>
              )}
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Durasi Keterlambatan:</span>
                <span className="font-semibold text-slate-800">
                  {calcPreview ? `${calcPreview.late_hours} Jam` : '-'}
                  {calcPreview && calcPreview.late_days > 0 && ` (${calcPreview.late_days} Hari Penuh)`}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span>Skema Perhitungan:</span>
                <span className="font-medium text-slate-700 text-right">
                  {calcPreview?.tier_description || 'Tepat Waktu'}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span>Denda Keterlambatan:</span>
                <span className="font-semibold text-slate-900">
                  {formatRupiah(calcPreview?.late_fine)}
                </span>
              </div>

              {Number(damageFine) > 0 && (
                <div className="flex justify-between items-center text-slate-600">
                  <span>Biaya Kerusakan / BBM:</span>
                  <span className="font-semibold text-amber-700">
                    {formatRupiah(calcPreview?.damage_fine)}
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-800">Total Denda Yang Harus Dibayar:</span>
                <span
                  className={`font-black text-base px-2.5 py-1 rounded-lg ${
                    calcPreview && calcPreview.total_fine > 0
                      ? 'bg-red-100 text-red-700'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {formatRupiah(calcPreview?.total_fine)}
                </span>
              </div>
            </div>

            {/* Aturan Formula Ringkas */}
            <div className="bg-amber-50/70 border-t border-amber-100 px-4 py-2 text-[11px] text-amber-800 flex items-start gap-2">
              <span className="text-amber-500 font-bold">ℹ️</span>
              <span>
                <strong>Aturan S&K:</strong> Keterlambatan 1–6 jam dihitung <strong>10%/jam</strong> dari tarif harian.
                Keterlambatan &gt; 6 jam dibulatkan ke atas menjadi <strong>tarif harian penuh</strong> (misal telat 1 hari 4 jam dihitung 2 hari).
              </span>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-slate-600 hover:text-slate-800 font-medium text-xs rounded-xl hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCalculating}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  <span>Menyimpan Pengembalian...</span>
                </>
              ) : (
                <>
                  <span>✓ Konfirmasi Pengembalian Unit</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
