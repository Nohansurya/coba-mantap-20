import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import api, { extractErrors } from "../services/api";
import { getAddons } from "../services/addonService";
import { getVehicle } from "../services/vehicleService";
import { formatDateTime, rupiah } from "../utils/format";
import { countDays, estimateItem, getDurationNotice } from "../utils/pricing";
import PaymentModal from "../components/PaymentModal";
import TermsAndConditionsModal from "../components/TermsAndConditionsModal";
import {
  IconPartyPopper,
  IconCreditCard,
  IconShoppingBag,
  IconCar,
  IconTrash,
  IconAlertTriangle,
  IconShield,
  IconCheck,
  IconEdit,
  IconChevronLeft,
  IconReceipt,
} from "../components/Icons";

const itemErrors = (errors, index) =>
  Object.entries(errors)
    .filter(([key]) => key.startsWith(`items.${index}.`))
    .flatMap(([, messages]) => messages);

const otherErrors = (errors) =>
  Object.entries(errors)
    .filter(([key]) => !key.startsWith("items."))
    .flatMap(([, messages]) => messages);

function getLastVisitedVehicle() {
  try {
    const raw = sessionStorage.getItem("last_visited_vehicle");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function Cart() {
  const { user, loading } = useAuth();
  const { items, removeItem, updateItemAddons, clear } = useCart();
  const navigate = useNavigate();
  const [addons, setAddons] = useState([]);
  const [dpPercent, setDpPercent] = useState(30);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [rental, setRental] = useState(null);
  const [isDpModalOpen, setIsDpModalOpen] = useState(false);

  // Status edit inline add-on per kartu kendaraan (map itemKey -> boolean)
  const [editingAddonMap, setEditingAddonMap] = useState({});

  // Modal Syarat & Ketentuan
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isTermsViewOnly, setIsTermsViewOnly] = useState(false);
  const [enrichedVehicles, setEnrichedVehicles] = useState({});

  // Tujuan tombol "Kembali ke detail armada terakhir yang dikunjungi"
  const lastVisitedVehicle = useMemo(() => {
    const stored = getLastVisitedVehicle();
    if (stored?.id) return stored;
    const lastCartItem = items[items.length - 1];
    if (lastCartItem?.vehicle?.id) {
      return {
        id: lastCartItem.vehicle.id,
        name: lastCartItem.vehicle.name || "Detail Armada",
      };
    }
    return null;
  }, [items]);

  const backTargetUrl = lastVisitedVehicle
    ? `/vehicles/${lastVisitedVehicle.id}`
    : "/vehicles";
  const backButtonLabel = lastVisitedVehicle
    ? `Kembali ke ${lastVisitedVehicle.name}`
    : "Kembali ke Katalog Armada";

  useEffect(() => {
    items.forEach((item) => {
      const vId = item.vehicle?.id;
      if (!vId) return;

      getVehicle(vId)
        .then((data) => {
          if (data) {
            setEnrichedVehicles((prev) => ({ ...prev, [vId]: data }));
          }
        })
        .catch(() => {});
    });
  }, [items]);

  useEffect(() => {
    getAddons()
      .then((res) => {
        setAddons(res.addons);
        if (res.dpPercent) setDpPercent(res.dpPercent);
      })
      .catch(() => setAddons([]));
  }, []);

  const toggleEditMode = (itemKey) => {
    setEditingAddonMap((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  };

  const handleToggleItemAddon = (itemKey, index, currentAddons, addonCode) => {
    const existing = Array.isArray(currentAddons) ? currentAddons : [];
    const nextAddons = existing.includes(addonCode)
      ? existing.filter((code) => code !== addonCode)
      : [...existing, addonCode];
    updateItemAddons(itemKey ?? index, nextAddons);
  };

  const checkout = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.post("/rentals", {
        notes: notes.trim() || null,
        items: items.map((i) => ({
          vehicle_id: i.vehicle.id,
          start_date: i.start_date,
          end_date: i.end_date,
          addons: i.addons,
        })),
      });
      setRental(res.data);
      clear();
    } catch (err) {
      setError(extractErrors(err));
    } finally {
      setBusy(false);
    }
  };

  // Hitung rincian alokasi harga per item dan agregat keseluruhan
  const pricingSummary = useMemo(() => {
    const perItem = items.map((item) => {
      const days = item.total_days
        ? Number(item.total_days)
        : countDays(item.start_date, item.end_date);
      const dailyRate = Number(item.vehicle?.daily_rate ?? 0);
      const vehicleCost = days * dailyRate;

      const selectedCodes = Array.isArray(item.addons) ? item.addons : [];
      const addonLines = selectedCodes
        .map((code) => {
          const addonObj = addons.find((a) => a.code === code || a.id === code);
          if (!addonObj) return null;
          const ratePerDay = Number(addonObj.price_per_day ?? addonObj.price ?? 0);
          const cost = days * ratePerDay;

          return {
            code: addonObj.code,
            name: addonObj.name,
            ratePerDay,
            days,
            cost,
          };
        })
        .filter(Boolean);

      const itemAddonCost = addonLines.reduce((s, line) => s + line.cost, 0);
      const subtotal = vehicleCost + itemAddonCost;

      return {
        days,
        dailyRate,
        vehicleCost,
        addonLines,
        itemAddonCost,
        subtotal,
      };
    });

    const totalVehicleCost = perItem.reduce((sum, entry) => sum + entry.vehicleCost, 0);
    const totalAddonCost = perItem.reduce((sum, entry) => sum + entry.itemAddonCost, 0);
    const addonTotalsMap = perItem.reduce((acc, entry) => {
      entry.addonLines.forEach((line) => {
        const prev = acc.get(line.code) || {
          code: line.code,
          name: line.name,
          totalCost: 0,
          totalDays: 0,
        };
        acc.set(line.code, {
          ...prev,
          totalCost: prev.totalCost + line.cost,
          totalDays: prev.totalDays + line.days,
        });
      });
      return acc;
    }, new Map());

    const grandTotal = items.reduce((sum, item) => sum + estimateItem(item, addons), 0);
    const dpEstimate = Math.round((grandTotal * dpPercent) / 100);
    const settlementEstimate = Math.max(0, grandTotal - dpEstimate);

    return {
      perItem,
      totalVehicleCost,
      totalAddonCost,
      addonTotals: Array.from(addonTotalsMap.values()),
      grandTotal,
      dpEstimate,
      settlementEstimate,
    };
  }, [items, addons, dpPercent]);

  // State tampilan saat pesanan baru saja berhasil dibuat
  if (rental) {
    const grandTotal = Number(rental.grand_total);
    const dp = Math.round((grandTotal * dpPercent) / 100);

    return (
      <div className="max-w-2xl mx-auto py-6 space-y-6 animate-fade-in text-slate-800 dark:text-slate-100">
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-[#1E293B] p-8 shadow-xl text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
            <IconPartyPopper className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              Pesanan Sewa Berhasil Dibuat!
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Kode Booking Invoice Anda:{" "}
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-base">
                {rental.booking_code}
              </span>
            </p>
          </div>

          <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-900/20 p-5 border border-blue-100 dark:border-blue-500/30 text-left space-y-2 text-sm">
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>Total Invoice ({rental.items?.length ?? 1} Unit):</span>
              <span className="font-bold text-slate-900 dark:text-white">{rupiah(grandTotal)}</span>
            </div>
            <div className="flex justify-between text-blue-900 dark:text-blue-200 border-t border-blue-200/50 dark:border-blue-500/20 pt-2 font-bold">
              <span>Uang Muka DP ({dpPercent}%):</span>
              <span className="text-lg text-blue-600 dark:text-blue-400">{rupiah(dp)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Sisa Pelunasan saat Pengembalian ({100 - dpPercent}%):</span>
              <span className="font-semibold">{rupiah(grandTotal - dp)}</span>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 pt-1">
              Segera bayar DP agar jadwal armada tidak dibatalkan atau diambil penyewa lain.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsDpModalOpen(true)}
              className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2"
            >
              <IconCreditCard className="w-4 h-4" />
              <span>Bayar DP Sekarang ({rupiah(dp)})</span>
            </button>
            <Link
              to={`/rentals/${rental.id}`}
              className="w-full sm:w-auto rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            >
              Lihat Rincian Invoice →
            </Link>
          </div>
        </div>

        {/* Modal DP Langsung */}
        <PaymentModal
          isOpen={isDpModalOpen}
          onClose={() => setIsDpModalOpen(false)}
          rental={rental}
          paymentType="dp"
          suggestedAmount={dp}
          onSuccess={() => {
            navigate(`/rentals/${rental.id}`);
          }}
        />
      </div>
    );
  }

  // Keranjang kosong
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-12 text-center shadow-sm max-w-lg mx-auto my-12 space-y-4 text-slate-800 dark:text-slate-100">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <IconShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Keranjang Sewa Kosong
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
          Anda belum memilih armada untuk disewa. Jelajahi katalog kendaraan kami dan pilih unit terbaik untuk perjalanan Anda di Bali.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          {lastVisitedVehicle && (
            <Link
              to={`/vehicles/${lastVisitedVehicle.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-900/20 px-4 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition"
            >
              <IconChevronLeft className="w-4 h-4" />
              <span>Kembali ke {lastVisitedVehicle.name}</span>
            </Link>
          )}
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
          >
            Lihat Katalog Armada →
          </Link>
        </div>
      </div>
    );
  }

  const errors = error?.errors ?? {};

  return (
    <div className="space-y-6 pb-12 text-slate-800 dark:text-slate-100">
      {/* Header + Tombol Kembali ke Detail Armada Terakhir */}
      <div className="space-y-3 border-b border-slate-200/80 dark:border-white/10 pb-5">
        <div>
          <Link
            to={backTargetUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs transition"
          >
            <IconChevronLeft className="w-4 h-4" />
            <span>{backButtonLabel}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight sm:text-3xl">
              Keranjang Sewa Armada
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Periksa jadwal, sesuaikan add-on per unit, dan tinjau alokasi rincian harga sebelum checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
          >
            Kosongkan Keranjang
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3 items-start">
        {/* Kolom Kiri: Daftar Kendaraan di Keranjang */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item, index) => {
            const itemKey = item.key ?? `${item.vehicle?.id || index}-${index}`;
            const calc = pricingSummary.perItem[index];
            const days = calc.days;
            const durationNotice = getDurationNotice(item.start_date, item.end_date);
            const problems = itemErrors(errors, index);
            const isEditingAddons = Boolean(editingAddonMap[itemKey]);
            const selectedAddons = Array.isArray(item.addons) ? item.addons : [];

            const extra = enrichedVehicles[item.vehicle?.id];
            const imageUrl = item.vehicle?.image_url || extra?.image_url;
            const licensePlate = item.vehicle?.license_plate || extra?.license_plate;

            return (
              <div
                key={itemKey}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-5 shadow-sm space-y-4"
              >
                {/* Header Unit */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <Link
                      to={`/vehicles/${item.vehicle?.id}`}
                      className="relative h-14 w-20 rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center group"
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.vehicle?.name || "Kendaraan"}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.parentElement?.querySelector(".fallback-cart-icon")?.classList.remove("hidden");
                          }}
                        />
                      ) : null}
                      <span className={`fallback-cart-icon ${imageUrl ? "hidden" : ""}`}>
                        <IconCar className="w-6 h-6 text-slate-400" />
                      </span>
                    </Link>
                    <div>
                      <Link
                        to={`/vehicles/${item.vehicle?.id}`}
                        className="font-bold text-slate-900 dark:text-white text-sm hover:text-blue-600 dark:hover:text-blue-400 transition"
                      >
                        {item.vehicle?.name || "Kendaraan"}
                      </Link>
                      <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                        Plat: {licensePlate || "-"} &bull; {rupiah(calc.dailyRate)} / hari
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-400 dark:text-slate-500">Subtotal Unit</p>
                      <p className="font-extrabold text-blue-600 dark:text-blue-400 text-base">
                        {rupiah(calc.subtotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key ?? index)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
                      title="Hapus dari keranjang"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Rentang Jadwal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-100 dark:border-white/10">
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">
                      Mulai Sewa:
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {formatDateTime(item.start_date)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">
                      Selesai Sewa:
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {formatDateTime(item.end_date)} ({days} Hari)
                    </span>
                  </div>
                </div>

                {durationNotice && (
                  <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 p-3 text-[11px] text-amber-900 dark:text-amber-300 flex items-start gap-2">
                    <IconAlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{durationNotice.message}</span>
                  </div>
                )}

                {/* Inline Add-on dengan Tombol Edit (Checkbox terkunci sampai Edit diklik) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-slate-700 dark:text-slate-200 font-bold text-xs">
                      Layanan Tambahan (Add-on)
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleEditMode(itemKey)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer ${
                        isEditingAddons
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs"
                          : "bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700/50"
                      }`}
                    >
                      {isEditingAddons ? (
                        <>
                          <IconCheck className="w-3.5 h-3.5" />
                          <span>Selesai</span>
                        </>
                      ) : (
                        <>
                          <IconEdit className="w-3.5 h-3.5" />
                          <span>Edit Add-on</span>
                        </>
                      )}
                    </button>
                  </div>

                  {addons.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {addons.map((addon) => {
                        const isChecked = selectedAddons.includes(addon.code);
                        const rate = Number(addon.price_per_day ?? addon.price ?? 0);
                        return (
                          <label
                            key={addon.code}
                            className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-xs transition select-none ${
                              isEditingAddons
                                ? isChecked
                                  ? "border-blue-500 bg-blue-50/70 dark:bg-blue-900/30 cursor-pointer ring-1 ring-blue-500/30"
                                  : "border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800/80 hover:border-blue-400 cursor-pointer"
                                : isChecked
                                ? "border-blue-200 dark:border-blue-800/50 bg-blue-50/40 dark:bg-blue-950/20 opacity-90 cursor-not-allowed"
                                : "border-slate-200/70 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 opacity-60 cursor-not-allowed"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={!isEditingAddons}
                              onChange={() =>
                                handleToggleItemAddon(
                                  item.key,
                                  index,
                                  selectedAddons,
                                  addon.code
                                )
                              }
                              className="mt-0.5 h-4 w-4 rounded accent-blue-600 disabled:cursor-not-allowed"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                                {addon.name}
                              </span>
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                +{rupiah(rate)} / hari
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="italic text-slate-400 dark:text-slate-500 text-[11px]">
                      Memuat daftar layanan tambahan...
                    </span>
                  )}

                  {!isEditingAddons && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      {selectedAddons.length === 0
                        ? "Mode Lepas Kunci (tanpa add-on). Klik \"Edit Add-on\" untuk menambah atau mengubah layanan."
                        : "Klik \"Edit Add-on\" jika ingin mengubah pilihan layanan tambahan pada unit ini."}
                    </p>
                  )}
                </div>

                {/* Rincian Alokasi Biaya Unit */}
                <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 space-y-2 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <IconReceipt className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Rincian Biaya Unit</span>
                  </p>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        Sewa Armada ({days} hari &times; {rupiah(calc.dailyRate)})
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {rupiah(calc.vehicleCost)}
                      </span>
                    </div>

                    {calc.addonLines.length > 0 ? (
                      calc.addonLines.map((line) => (
                        <div
                          key={line.code}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="text-slate-500 dark:text-slate-400">
                            + {line.name} ({line.days} hari &times; {rupiah(line.ratePerDay)})
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {rupiah(line.cost)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-slate-400 dark:text-slate-500">
                        <span>Layanan Tambahan (Lepas Kunci)</span>
                        <span>Rp 0</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 dark:border-white/10 pt-2 font-bold text-slate-900 dark:text-white">
                      <span>Subtotal Unit</span>
                      <span className="text-blue-600 dark:text-blue-400">
                        {rupiah(calc.subtotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {problems.map((message) => (
                  <div
                    key={message}
                    className="mt-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 p-2.5 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40 flex items-center gap-1.5"
                  >
                    <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{message}</span>
                  </div>
                ))}
              </div>
            );
          })}

          {/* Catatan Khusus */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-5 shadow-sm space-y-2">
            <label
              htmlFor="notes"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Catatan untuk Penyedia (Opsional)
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Titik temu di Terminal Kedatangan Domestik Bandara Ngurah Rai jam 14:00 WITA..."
              maxLength={500}
              rows={3}
              className="w-full rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-600 transition"
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Maksimal 500 karakter. Informasi ini akan dicatat langsung di invoice pesanan Anda.
            </p>
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan & Alokasi Harga Detail */}
        <div className="space-y-6 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3">
              Ringkasan &amp; Alokasi Harga
            </h2>

            {/* 1. Alokasi Komponen Biaya */}
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              {/* Sewa Armada */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                  <span>Sewa Armada ({items.length} Unit)</span>
                  <span>{rupiah(pricingSummary.totalVehicleCost)}</span>
                </div>
                <div className="pl-2.5 border-l-2 border-slate-200 dark:border-white/10 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {items.map((item, idx) => {
                    const calc = pricingSummary.perItem[idx];
                    return (
                      <div key={item.key ?? idx} className="flex justify-between gap-2">
                        <span className="truncate">
                          {item.vehicle?.name || "Kendaraan"} ({calc.days} hr)
                        </span>
                        <span className="shrink-0 font-medium">
                          {rupiah(calc.vehicleCost)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Layanan Tambahan (Add-on) */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                  <span>Layanan Tambahan (Add-on)</span>
                  <span>{rupiah(pricingSummary.totalAddonCost)}</span>
                </div>
                {pricingSummary.addonTotals.length > 0 ? (
                  <div className="pl-2.5 border-l-2 border-blue-200 dark:border-blue-800/60 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {pricingSummary.addonTotals.map((a) => (
                      <div key={a.code} className="flex justify-between gap-2">
                        <span className="truncate">
                          {a.name} ({a.totalDays} hr)
                        </span>
                        <span className="shrink-0 font-medium">
                          {rupiah(a.totalCost)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pl-2.5 text-[11px] italic text-slate-400 dark:text-slate-500">
                    Tidak ada add-on (Lepas Kunci)
                  </p>
                )}
              </div>

              {/* Grand Total */}
              <div className="flex justify-between items-baseline border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  Estimasi Grand Total
                </span>
                <span className="font-black text-base text-slate-900 dark:text-white">
                  {rupiah(pricingSummary.grandTotal)}
                </span>
              </div>

              {/* 2. Alokasi Skema Pembayaran (DP 30% vs Pelunasan 70%) */}
              <div className="rounded-xl bg-blue-50/70 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 p-3.5 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Alokasi Pembayaran
                </p>
                <div className="flex justify-between gap-2 text-blue-700 dark:text-blue-300 font-bold">
                  <div>
                    <span className="block">1. Uang Muka DP ({dpPercent}%)</span>
                    <span className="block text-[10px] font-normal text-blue-600/80 dark:text-blue-300/80">
                      Dibayar sekarang untuk kunci jadwal
                    </span>
                  </div>
                  <span className="text-sm shrink-0">
                    {rupiah(pricingSummary.dpEstimate)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300 border-t border-blue-200/60 dark:border-blue-800/40 pt-2">
                  <div>
                    <span className="block font-semibold">
                      2. Sisa Pelunasan ({100 - dpPercent}%)
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Dibayar di lokasi saat pengembalian unit
                    </span>
                  </div>
                  <span className="font-bold shrink-0">
                    {rupiah(pricingSummary.settlementEstimate)}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
              *Harga final dihitung dan divalidasi langsung oleh server database untuk memastikan tidak ada konflik jadwal.
            </p>

            {/* Link Syarat & Ketentuan */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Aturan &amp; Denda:</span>
              <button
                type="button"
                onClick={() => {
                  setIsTermsViewOnly(true);
                  setIsTermsModalOpen(true);
                }}
                className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <IconShield className="w-3.5 h-3.5" />
                <span>Baca Syarat &amp; Ketentuan</span>
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs text-rose-800 dark:text-rose-300 space-y-1">
                <p className="font-bold">{error.message}</p>
                {otherErrors(errors).map((message, i) => (
                  <p key={i}>• {message}</p>
                ))}
              </div>
            )}

            {!loading && !user ? (
              <div className="pt-2">
                <Link
                  to="/login"
                  state={{ from: "/cart" }}
                  className="block w-full text-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
                >
                  Masuk Akun untuk Checkout
                </Link>
                <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Unit di keranjang Anda akan tetap tersimpan saat login.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsTermsViewOnly(false);
                  setIsTermsModalOpen(true);
                }}
                disabled={busy || loading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Memproses Invoice...</span>
                  </>
                ) : (
                  <>
                    <span>Lanjut ke Pembayaran</span>
                    <span>→</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="rounded-xl border border-blue-100 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-900/20 p-4 text-xs text-blue-900 dark:text-blue-200 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <IconShield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Jaminan Anti-Bentrok Jadwal</span>
            </p>
            <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
              Sistem database mengunci jadwal sewa unit secara otomatis via database transaction, mencegah double-booking unit yang sama di waktu yang sama.
            </p>
          </div>
        </div>
      </div>

      {/* Modal Syarat & Ketentuan Sewa */}
      <TermsAndConditionsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        showAcceptButton={!isTermsViewOnly}
        onAccept={checkout}
      />
    </div>
  );
}
