import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import api, { extractErrors } from "../services/api";
import { getAddons } from "../services/addonService";
import { rupiah } from "../utils/format";
import { countDays, estimateItem } from "../utils/pricing";
import PaymentModal from "../components/PaymentModal";
import TermsAndConditionsModal from "../components/TermsAndConditionsModal";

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
      <div className="max-w-2xl mx-auto py-6 space-y-6 animate-fade-in">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xl text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-3xl text-emerald-700">
            🎉
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              Pesanan Sewa Berhasil Dibuat!
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Kode Booking Invoice Anda:{" "}
              <span className="font-mono font-bold text-teal-800 text-base">
                {rental.booking_code}
              </span>
            </p>
          </div>

          <div className="rounded-2xl bg-teal-50/70 p-5 border border-teal-100 text-left space-y-2 text-sm">
            <div className="flex justify-between text-slate-700">
              <span>Total Invoice ({rental.items?.length ?? 1} Unit):</span>
              <span className="font-bold text-slate-900">{rupiah(grandTotal)}</span>
            </div>
            <div className="flex justify-between text-teal-900 border-t border-teal-200/50 pt-2 font-bold">
              <span>Uang Muka DP ({dpPercent}%):</span>
              <span className="text-lg text-teal-800">{rupiah(dp)}</span>
            </div>
            <p className="text-xs text-teal-700 pt-1">
              Segera bayar DP agar jadwal armada tidak dibatalkan atau diambil penyewa lain.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsDpModalOpen(true)}
              className="w-full sm:w-auto rounded-xl bg-teal-800 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-teal-900 transition flex items-center justify-center gap-2"
            >
              <span>💳</span>
              <span>Bayar DP Sekarang ({rupiah(dp)})</span>
            </button>
            <Link
              to={`/rentals/${rental.id}`}
              className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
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
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm max-w-lg mx-auto my-12 space-y-4">
        <span className="text-5xl block mb-2">🛒</span>
        <h1 className="text-2xl font-black text-slate-900">
          Keranjang Sewa Kosong
        </h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
          Anda belum memilih armada untuk disewa. Jelajahi katalog kendaraan kami dan pilih unit terbaik untuk perjalanan Anda di Bali.
        </p>
        <div className="pt-2">
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition"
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
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
            Keranjang Sewa Armada
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Periksa kembali rentang tanggal, opsi supir, dan kelengkapan sewa sebelum melanjutkan.
          </p>
        </div>
        <button
          type="button"
          onClick={clear}
          className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline"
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
            const problems = itemErrors(errors, index);

            return (
              <div
                key={`${item.vehicle.id}-${index}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.vehicle.image_url}
                      alt={item.vehicle.name}
                      className="h-14 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <h2 className="font-bold text-slate-900 text-sm">
                        {item.vehicle.name}
                      </h2>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Plat: {item.vehicle.license_plate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Subtotal Unit</p>
                      <p className="font-extrabold text-teal-800 text-sm">
                        {rupiah(subtotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Hapus dari keranjang"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs text-slate-600 bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-400">
                      Mulai Sewa:
                    </span>
                    <span className="font-semibold text-slate-800">
                      {item.start_date}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-400">
                      Selesai Sewa:
                    </span>
                    <span className="font-semibold text-slate-800">
                      {item.end_date} ({days} Hari)
                    </span>
                  </div>
                </div>

                {/* Addons terpilih */}
                <div className="text-xs space-y-1">
                  <p className="text-slate-500 font-medium text-[11px]">
                    Layanan Tambahan Terpilih:
                  </p>
                  {item.addons && item.addons.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.addons.map((aId) => {
                        const addonObj = addons.find((a) => a.id === aId);
                        if (!addonObj) return null;
                        return (
                          <span
                            key={aId}
                            className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200"
                          >
                            ✓ {addonObj.name} ({rupiah(addonObj.price)})
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="italic text-slate-400 text-[11px]">
                      Lepas Kunci (Tanpa Layanan Tambahan)
                    </span>
                  )}
                </div>

                {problems.map((message) => (
                  <div
                    key={message}
                    className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-800 border border-rose-200"
                  >
                    ⚠️ {message}
                  </div>
                ))}
              </div>
            );
          })}

          {/* Catatan Khusus */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
            <label
              htmlFor="notes"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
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
              className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:outline-2 focus:outline-teal-800"
            />
            <p className="text-[11px] text-slate-400">
              Maksimal 500 karakter. Informasi ini akan dicatat langsung di invoice pesanan Anda.
            </p>
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan & Tombol Checkout */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Ringkasan Checkout
            </h2>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Total Unit:</span>
                <span className="font-bold text-slate-800">{items.length} Kendaraan</span>
              </div>
              <div className="flex justify-between">
                <span>Estimasi Grand Total:</span>
                <span className="font-extrabold text-sm text-slate-900">{rupiah(total)}</span>
              </div>
              <div className="flex justify-between text-teal-800 font-semibold border-t border-slate-100 pt-2">
                <span>Wajib DP ({dpPercent}%):</span>
                <span>{rupiah(dpEstimate)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Sisa Pelunasan:</span>
                <span>{rupiah(total - dpEstimate)}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight">
              *Harga final dihitung dan divalidasi langsung oleh server database untuk memastikan tidak ada konflik jadwal.
            </p>

            {/* Link Syarat & Ketentuan */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Aturan & Denda:</span>
              <button
                type="button"
                onClick={() => {
                  setIsTermsViewOnly(true);
                  setIsTermsModalOpen(true);
                }}
                className="font-bold text-teal-800 hover:text-teal-950 underline inline-flex items-center gap-1"
              >
                <span>📜</span>
                <span>Baca Syarat & Ketentuan</span>
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 space-y-1">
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
                  className="block w-full text-center rounded-xl bg-teal-800 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition"
                >
                  Masuk Akun untuk Checkout
                </Link>
                <p className="mt-2 text-center text-[11px] text-slate-500">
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
                className="w-full rounded-xl bg-teal-800 py-3.5 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition disabled:opacity-60 flex items-center justify-center gap-2"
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

          <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4 text-xs text-teal-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <span>🛡️</span>
              <span>Jaminan Anti-Bentrok Jadwal</span>
            </p>
            <p className="text-[11px] text-teal-800 leading-relaxed">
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
