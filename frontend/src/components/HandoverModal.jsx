import { useEffect, useState } from "react";
import { extractErrors } from "../services/api";
import { handoverRental } from "../services/rentalService";
import { formatDateTime, parseAppDateTime } from "../utils/format";
import {
  BODY_CONDITIONS,
  FUEL_LEVELS,
  createInitialState,
  toPayload,
  validateChecklists,
} from "../utils/handoverChecklist";
import { IconX, IconKeyRound, IconGasPump, IconSpeedometer, IconCheck } from "./AdminIcons";

function errorMessage(err) {
  const { message, errors } = extractErrors(err);
  const firstValidation = Object.values(errors).flat()[0];
  return firstValidation || message || "Terjadi kesalahan saat memproses serah terima.";
}

/**
 * Modal Formulir Serah Kunci & Inspeksi Check-in Unit Rental
 */
export default function HandoverModal({ rental, onClose, onSuccess }) {
  const items = rental.items ?? [];

  const [checklists, setChecklists] = useState(() => createInitialState(items));
  const [odometerValues, setOdometerValues] = useState(() =>
    Object.fromEntries(items.map((it) => [it.id, "15.420"]))
  );
  const [equipmentChecks, setEquipmentChecks] = useState(() =>
    Object.fromEntries(
      items.map((it) => [
        it.id,
        {
          stnk: true,
          kunci_cadangan: true,
          ban_serep: true,
          toolkit: true,
          dongkrak: true,
        },
      ])
    )
  );

  const [identityVerified, setIdentityVerified] = useState(false);
  const [keysDelivered, setKeysDelivered] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nowMs] = useState(() => Date.now());

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSubmitting, onClose]);

  const update = (itemId, patch) => {
    setChecklists((prev) => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } }));
    setErrors((prev) => {
      if (!prev[itemId]) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const upcomingItems = items
    .map((it) => ({ item: it, startAt: parseAppDateTime(it.start_date) }))
    .filter(({ startAt }) => startAt && startAt.getTime() > nowMs)
    .sort((a, b) => b.startAt.getTime() - a.startAt.getTime());

  const notYetDueTarget = upcomingItems[0] || null;
  const isBeforeSchedule = Boolean(notYetDueTarget);
  const hasPendingCancellation = rental.cancellation_status === "requested";
  const notApproved = rental.status !== "approved";
  const canSubmit =
    !notApproved &&
    !isBeforeSchedule &&
    !hasPendingCancellation &&
    identityVerified &&
    keysDelivered &&
    !isSubmitting;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const found = validateChecklists(items, checklists);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSubmitting(true);
    setServerError("");

    try {
      const response = await handoverRental(rental.id, toPayload(items, checklists));
      if (onSuccess) onSuccess(response);
      onClose();
    } catch (err) {
      setServerError(errorMessage(err));
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-2xl text-[#1E293B] dark:text-[#F1F5F9]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <IconKeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Formulir Serah Kunci (Check-In)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Invoice #{rental.booking_code} • {rental.user?.name ?? "Pelanggan"} • {items.length} unit kendaraan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white transition disabled:opacity-40"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs font-medium">
            {notApproved && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-800 dark:text-amber-300">
                Pesanan ini berstatus <strong>{rental.status}</strong>. Serah terima kunci hanya bisa dilakukan untuk pesanan yang telah disetujui (DP/Lunas).
              </div>
            )}

            {isBeforeSchedule && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-rose-800 dark:text-rose-300">
                <strong>Belum Waktunya Serah Terima:</strong> Jadwal mulai sewa untuk{" "}
                <strong>{notYetDueTarget.item.vehicle?.name || "unit ini"}</strong> adalah{" "}
                <strong>{formatDateTime(notYetDueTarget.item.start_date)}</strong>. Serah terima baru dapat dilakukan setelah waktu mulai sewa tiba.
              </div>
            )}

            {hasPendingCancellation && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-amber-900 dark:text-amber-200">
                <strong>Pengajuan Pembatalan Menunggu Tinjauan:</strong> Penyewa mengajukan pembatalan untuk pesanan ini. Harap setujui atau tolak ajuan pembatalan terlebih dahulu sebelum melakukan serah terima.
              </div>
            )}

            {serverError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-rose-700 dark:text-rose-300">
                {serverError}
              </div>
            )}

            {/* Check 1: Verifikasi Identitas Asli */}
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/40 p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              <input
                type="checkbox"
                checked={identityVerified}
                onChange={(e) => setIdentityVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-slate-700 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Verifikasi Identitas Fisik:</strong> KTP asli dan SIM aktif milik penyewa ({rental.user?.name ?? "Pelanggan"}) telah diperiksa, diverifikasi, dan cocok dengan profil pemesan.
              </span>
            </label>

            {/* Inspeksi Per Unit */}
            {items.map((item, index) => {
              const c = checklists[item.id] || {};
              const vehicle = item.vehicle ?? {};
              const eq = equipmentChecks[item.id] || {};

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 space-y-4 ${
                    errors[item.id]
                      ? "border-rose-300 bg-rose-50/30 dark:border-rose-800"
                      : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Inspeksi Unit {index + 1}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {vehicle.name ?? `Unit #${item.id}`}
                      </h4>
                    </div>
                    {vehicle.license_plate && (
                      <span className="font-mono font-bold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs">
                        {vehicle.license_plate}
                      </span>
                    )}
                  </div>

                  {/* 1. Odometer saat keluar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                        Odometer Saat Keluar (KM)
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <IconSpeedometer className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          value={odometerValues[item.id] || ""}
                          onChange={(e) =>
                            setOdometerValues({ ...odometerValues, [item.id]: e.target.value })
                          }
                          placeholder="e.g. 15.420"
                          className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* 2. Kondisi Bodi */}
                    <div>
                      <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                        Kondisi Bodi Fisik
                      </label>
                      <select
                        value={c.body_condition || ""}
                        onChange={(e) => update(item.id, { body_condition: e.target.value })}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">-- Pilih Kondisi Bodi --</option>
                        {BODY_CONDITIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 3. Level Bahan Bakar (Visual Selector E, 1/4, 1/2, 3/4, Full) */}
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <IconGasPump className="w-4 h-4 text-blue-500" />
                      <span>Level Bahan Bakar Saat Keluar (Visual Selector)</span>
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {FUEL_LEVELS.map((f) => {
                        const isSelected = c.fuel_level === f.value;
                        return (
                          <button
                            key={f.value}
                            type="button"
                            onClick={() => update(item.id, { fuel_level: f.value })}
                            className={`py-2 px-1 rounded-lg border text-center transition font-bold text-xs flex flex-col items-center gap-0.5 ${
                              isSelected
                                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400"
                            }`}
                          >
                            <span>{f.label}</span>
                            <span className="text-[10px] opacity-80">
                              {f.value === "empty" ? "E" : f.value === "full" ? "F" : f.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Multi-check Kelengkapan Toolkit & Dokumen */}
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700 dark:text-slate-300">
                      Multi-check Kelengkapan Unit & Dokumen
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-white/10">
                      {[
                        { key: "stnk", label: "STNK Asli" },
                        { key: "kunci_cadangan", label: "Kunci Cadangan" },
                        { key: "ban_serep", label: "Ban Serep" },
                        { key: "toolkit", label: "Toolkit Lengkap" },
                        { key: "dongkrak", label: "Dongkrak & Kunci Roda" },
                      ].map((itemEq) => (
                        <label key={itemEq.key} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(eq[itemEq.key])}
                            onChange={(e) => {
                              const updatedEq = { ...eq, [itemEq.key]: e.target.checked };
                              setEquipmentChecks({ ...equipmentChecks, [item.id]: updatedEq });
                              update(item.id, {
                                documents_complete: updatedEq.stnk,
                                accessories_complete:
                                  updatedEq.ban_serep && updatedEq.toolkit && updatedEq.dongkrak,
                              });
                            }}
                            className="h-3.5 w-3.5 rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold">
                            {itemEq.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 5. Catatan Baret / Lecet Bawaan */}
                  <div>
                    <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                      Catatan Kondisi Awal & Baret Bawaan
                      {c.body_condition && c.body_condition !== "baik" && (
                        <span className="text-rose-500 ml-1 font-normal">*wajib diisi karena bodi lecet/rusak</span>
                      )}
                    </label>
                    <textarea
                      rows={2}
                      value={c.notes || ""}
                      onChange={(e) => update(item.id, { notes: e.target.value })}
                      placeholder="Contoh: Baret halus 3cm di bemper kiri depan, spion kanan sedikit gores..."
                      className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
                    />
                  </div>

                  {errors[item.id] && (
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                      {errors[item.id]}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Check 2: Kunci Fisik Telah Diserahkan */}
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/40 p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              <input
                type="checkbox"
                checked={keysDelivered}
                onChange={(e) => setKeysDelivered(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-slate-700 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Kunci Diserahkan:</strong> Kunci fisik kendaraan telah diserahkan langsung ke tangan penyewa dan penyewa memahami tata tertib rental.
              </span>
            </label>
          </div>

          {/* Footer Submit */}
          <div className="border-t border-slate-100 dark:border-white/10 px-6 py-4 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-800/40">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-50 flex items-center gap-1.5"
            >
              <IconCheck className="w-4 h-4" />
              <span>{isSubmitting ? "Menyimpan Check-in..." : "Serahkan Unit ke Penyewa"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
