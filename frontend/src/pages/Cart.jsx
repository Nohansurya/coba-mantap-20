import { useEffect, useState } from "react";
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
} from "../components/Icons";

const itemErrors = (errors, index) =>
  Object.entries(errors)
    .filter(([key]) => key.startsWith(`items.${index}.`))
    .flatMap(([, messages]) => messages);

const otherErrors = (errors) =>
  Object.entries(errors)
    .filter(([key]) => !key.startsWith("items."))
    .flatMap(([, messages]) => messages);

export default function Cart() {
  const { user, loading } = useAuth();
  const { items, removeItem, clear } = useCart();
  const navigate = useNavigate();
  const [addons, setAddons] = useState([]);
  const [dpPercent, setDpPercent] = useState(30);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [rental, setRental] = useState(null);
  const [isDpModalOpen, setIsDpModalOpen] = useState(false);

  // Modal Syarat & Ketentuan
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isTermsViewOnly, setIsTermsViewOnly] = useState(false);
  const [enrichedVehicles, setEnrichedVehicles] = useState({});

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
        <div className="pt-2">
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
  const total = items.reduce(
    (sum, item) => sum + estimateItem(item, addons),
    0
  );
  const dpEstimate = Math.round((total * dpPercent) / 100);

  return (
    <div className="space-y-6 pb-12 text-slate-800 dark:text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight sm:text-3xl">
            Keranjang Sewa Armada
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Periksa kembali rentang tanggal, opsi supir, dan kelengkapan sewa sebelum melanjutkan.
          </p>
        </div>
        <button
          type="button"
          onClick={clear}
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline"
        >
          Kosongkan Keranjang
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Kolom Kiri: Daftar Kendaraan di Keranjang */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item, index) => {
            const days = countDays(item.start_date, item.end_date);
            const subtotal = estimateItem(item, addons);
            const durationNotice = getDurationNotice(item.start_date, item.end_date);
            const problems = itemErrors(errors, index);

            const extra = enrichedVehicles[item.vehicle?.id];
            const imageUrl = item.vehicle?.image_url || extra?.image_url;
            const licensePlate = item.vehicle?.license_plate || extra?.license_plate;

            return (
              <div
                key={`${item.vehicle?.id || index}-${index}`}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-20 rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.vehicle?.name || "Kendaraan"}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.parentElement?.querySelector(".fallback-cart-icon")?.classList.remove("hidden");
                          }}
                        />
                      ) : null}
                      <span className={`fallback-cart-icon ${imageUrl ? "hidden" : ""}`}>
                        <IconCar className="w-6 h-6 text-slate-400" />
                      </span>
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900 dark:text-white text-sm">
                        {item.vehicle?.name || "Kendaraan"}
                      </h2>
                      <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                        Plat: {licensePlate || "-"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-400 dark:text-slate-500">Subtotal Unit</p>
                      <p className="font-extrabold text-blue-600 dark:text-blue-400 text-sm">
                        {rupiah(subtotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition"
                      title="Hapus dari keranjang"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </div>
                </div>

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

                {/* Addons terpilih */}
                <div className="text-xs space-y-1">
                  <p className="text-slate-500 dark:text-slate-400 font-medium text-[11px]">
                    Layanan Tambahan Terpilih:
                  </p>
                  {item.addons && item.addons.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.addons.map((aId) => {
                        const addonObj = addons.find((a) => a.code === aId || a.id === aId);
                        if (!addonObj) return null;
                        return (
                          <span
                            key={aId}
                            className="inline-flex items-center gap-1 rounded-md bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30"
                          >
                            <IconCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span>{addonObj.name} ({rupiah(addonObj.price_per_day ?? addonObj.price)}/hari)</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="italic text-slate-400 dark:text-slate-500 text-[11px]">
                      Lepas Kunci (Tanpa Layanan Tambahan)
                    </span>
                  )}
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
              Catatan untuk Penjual / Penyedia (Opsional)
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

        {/* Kolom Kanan: Ringkasan & Tombol Checkout */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3">
              Ringkasan Checkout
            </h2>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Total Unit:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{items.length} Kendaraan</span>
              </div>
              <div className="flex justify-between">
                <span>Estimasi Grand Total:</span>
                <span className="font-extrabold text-sm text-slate-900 dark:text-white">{rupiah(total)}</span>
              </div>
              <div className="flex justify-between text-blue-600 dark:text-blue-400 font-semibold border-t border-slate-100 dark:border-white/10 pt-2">
                <span>Wajib DP ({dpPercent}%):</span>
                <span>{rupiah(dpEstimate)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Sisa Pelunasan:</span>
                <span>{rupiah(total - dpEstimate)}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
              *Harga final dihitung dan divalidasi langsung oleh server database untuk memastikan tidak ada konflik jadwal.
            </p>

            {/* Link Syarat & Ketentuan */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Aturan & Denda:</span>
              <button
                type="button"
                onClick={() => {
                  setIsTermsViewOnly(true);
                  setIsTermsModalOpen(true);
                }}
                className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 underline inline-flex items-center gap-1.5"
              >
                <IconShield className="w-3.5 h-3.5" />
                <span>Baca Syarat & Ketentuan</span>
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
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-60 flex items-center justify-center gap-2"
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