import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import api, { extractErrors } from "../services/api";
import { getAddons } from "../services/addonService";
import { rupiah } from "../utils/format";
import { countDays, estimateItem } from "../utils/pricing";
import PaymentModal from "../components/PaymentModal";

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

  // Tampilan saat keranjang kosong
  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center rounded-2xl border border-dashed border-slate-300 bg-white p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-800">
          🛒
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Keranjang Sewa Masih Kosong
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Anda belum memilih armada untuk disewa. Silakan jelajahi katalog mobil atau motor kami di Bali.
        </p>
        <Link
          to="/vehicles"
          className="mt-6 inline-flex rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-900 transition shadow-sm"
        >
          Lihat Katalog Armada →
        </Link>
      </div>
    );
  }

  const total = items.reduce((sum, i) => sum + estimateItem(i, addons), 0);
  const dpEstimate = Math.round((total * dpPercent) / 100);
  const errors = error?.errors ?? {};
  const addonName = (code) => addons.find((a) => a.code === code)?.name ?? code;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
            Keranjang Sewa ({items.length} Unit)
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Periksa kembali armada, durasi tanggal pemakaian, dan fasilitas add-on sebelum checkout invoice.
          </p>
        </div>
        <button
          onClick={clear}
          className="text-xs font-semibold text-rose-700 hover:text-rose-900 hover:underline self-start sm:self-auto"
        >
          Kosongkan Keranjang
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Kolom Kiri: Daftar Unit Keranjang */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item, index) => {
            const problems = itemErrors(errors, index);
            const days = countDays(item.start_date, item.end_date);
            const itemPrice = estimateItem(item, addons);

            return (
              <div
                key={item.key}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  problems.length
                    ? "border-rose-400 bg-rose-50/20 ring-1 ring-rose-400"
                    : "border-slate-200/90 hover:border-slate-300"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800">
                        {index + 1}
                      </span>
                      <h2 className="text-base font-bold text-slate-900">
                        {item.vehicle.name}
                      </h2>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1 pt-1">
                      <p className="flex items-center gap-1.5">
                        <span>📅</span>
                        <span>
                          {item.start_date} s/d {item.end_date} (
                          <strong>{days} hari sewa</strong>)
                        </span>
                      </p>
                      <p className="text-slate-500">
                        Tarif dasar: {rupiah(item.vehicle.daily_rate)} / hari
                      </p>
                      {item.addons.length > 0 && (
                        <p className="text-teal-800 font-medium">
                          Fasilitas: {item.addons.map(addonName).join(", ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-left sm:text-right flex sm:flex-col justify-between items-center sm:items-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <span className="text-base font-black text-teal-800">
                      {rupiah(itemPrice)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="mt-2 text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline"
                    >
                      Hapus Unit
                    </button>
                  </div>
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
                onClick={checkout}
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
                    <span>Buat Pesanan & Bayar DP</span>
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
    </div>
  );
}
