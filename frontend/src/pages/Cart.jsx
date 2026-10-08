import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import api, { extractErrors } from "../services/api";
import { getAddons } from "../services/addonService";
import { rupiah } from "../utils/format";
import { countDays, estimateItem } from "../utils/pricing";

// Error Laravel "items.2.start_date" -> kumpulkan semua pesan milik item ke-2.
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
  const [addons, setAddons] = useState([]);
  const [dpPercent, setDpPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [rental, setRental] = useState(null);

  useEffect(() => {
    getAddons()
      .then((res) => {
        setAddons(res.addons);
        setDpPercent(res.dpPercent);
      })
      .catch(() => setAddons([])); // tanpa data add-on, estimasi add-on tidak tampil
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
          addons: i.addons, // kode saja; harga dihitung server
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

  if (rental) {
    const dp = (Number(rental.grand_total) * dpPercent) / 100;
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold">Pesanan dibuat</h1>
        <p className="mt-3">
          Kode booking <strong>{rental.booking_code}</strong>, total{" "}
          {rupiah(rental.grand_total)}.
        </p>
        {dpPercent > 0 && (
          <p className="mt-1">
            DP {dpPercent}% yang perlu dibayar: {rupiah(dp)}.
          </p>
        )}
        <Link
          to="/vehicles"
          className="mt-5 inline-block text-teal-800 hover:underline"
        >
          Lihat armada lain
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Keranjang</h1>
        <p className="mt-3">
          Keranjang masih kosong.{" "}
          <Link to="/vehicles" className="text-teal-800 hover:underline">
            Pilih kendaraan
          </Link>
        </p>
      </div>
    );
  }

  const total = items.reduce((sum, i) => sum + estimateItem(i, addons), 0);
  const errors = error?.errors ?? {};
  const addonName = (code) => addons.find((a) => a.code === code)?.name ?? code;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Keranjang</h1>

      <ul className="mt-5 space-y-4">
        {items.map((item, index) => {
          const problems = itemErrors(errors, index);
          return (
            <li
              key={item.key}
              className={`rounded-lg border bg-white p-4 ${problems.length ? "border-red-400" : "border-stone-200"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{item.vehicle.name}</h2>
                  <p className="text-sm text-stone-600">
                    {item.start_date} sampai {item.end_date} (
                    {countDays(item.start_date, item.end_date)} hari)
                  </p>
                  {item.addons.length > 0 && (
                    <p className="text-sm text-stone-600">
                      Tambahan: {item.addons.map(addonName).join(", ")}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {rupiah(estimateItem(item, addons))}
                  </p>
                  <button
                    onClick={() => removeItem(item.key)}
                    className="text-sm text-red-700 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              </div>
              {problems.map((message) => (
                <p key={message} className="mt-2 text-sm text-red-700">
                  {message}
                </p>
              ))}
            </li>
          );
        })}
      </ul>

      <div className="mt-5">
        <label htmlFor="notes" className="mb-1 block text-sm font-medium">
          Catatan (opsional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          rows={2}
          className="w-full rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        />
      </div>

      <p className="mt-5 text-lg">
        Estimasi total: <strong>{rupiah(total)}</strong>
      </p>
      <p className="text-sm text-stone-500">
        Harga final dihitung server saat pesanan dibuat.
      </p>

      {error && (
        <div className="mt-4 rounded bg-red-50 p-3 text-red-800">
          {error.status === 422 ? (
            <>
              <p>Pesanan belum bisa dibuat. Periksa item bertanda merah.</p>
              {otherErrors(errors).map((message) => (
                <p key={message}>{message}</p>
              ))}
            </>
          ) : (
            <p>{error.message}</p>
          )}
        </div>
      )}

      {!loading && !user ? (
        <p className="mt-5">
          <Link
            to="/login"
            state={{ from: "/cart" }}
            className="font-semibold text-teal-800 hover:underline"
          >
            Masuk
          </Link>{" "}
          dulu untuk membuat pesanan. Isi keranjang tetap tersimpan.
        </p>
      ) : (
        <button
          onClick={checkout}
          disabled={busy || loading}
          className="mt-5 rounded bg-teal-800 px-6 py-3 font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
        >
          {busy ? "Memproses..." : "Buat pesanan"}
        </button>
      )}
    </div>
  );
}
