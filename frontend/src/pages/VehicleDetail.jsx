import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/useCart";
import { getAddons } from "../services/addonService";
import {
  getVehicle,
  getVehicleBookedDates,
} from "../services/vehicleService";
import { rupiah } from "../utils/format";
import { countDays, pricePerDay } from "../utils/pricing";

export default function VehicleDetail() {
  const { id } = useParams();

  return <VehicleDetailContent key={id} id={id} />;
}

function VehicleDetailContent({ id }) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [vehicle, setVehicle] = useState(null);
  const [addons, setAddons] = useState([]);
  const [bookedDates, setBookedDates] = useState([]);
  const [bookedDatesLoading, setBookedDatesLoading] = useState(true);
  const [bookedDatesError, setBookedDatesError] = useState(null);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    start_date: "",
    end_date: "",
    addons: [],
  });

  useEffect(() => {
    let active = true;

    getVehicle(id)
      .then((data) => {
        if (active) setVehicle(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.status === 404
              ? "Kendaraan tidak ditemukan."
              : "Gagal memuat detail kendaraan. Coba muat ulang halaman."
          );
        }
      });

    getVehicleBookedDates(id)
      .then((data) => {
        if (active) setBookedDates(data);
      })
      .catch(() => {
        if (active) {
          setBookedDatesError(
            "Jadwal yang sudah dipesan tidak dapat dimuat. Ketersediaan akan diperiksa kembali saat checkout."
          );
        }
      })
      .finally(() => {
        if (active) setBookedDatesLoading(false);
      });

    getAddons()
      .then((res) => {
        if (active) setAddons(res.addons);
      })
      .catch(() => {
        if (active) setAddons([]);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800 space-y-3">
        <p className="font-semibold">{error}</p>
        <Link
          to="/vehicles"
          className="inline-block rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 transition"
        >
          ← Kembali ke Katalog Armada
        </Link>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 animate-pulse">
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[16/10] w-full rounded-3xl bg-slate-200" />
            <div className="h-8 w-2/3 rounded-xl bg-slate-200" />
            <div className="h-4 w-1/3 rounded bg-slate-200" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const today = new Date().toLocaleDateString("en-CA");
  const days = countDays(form.start_date, form.end_date);
  const estimate = days * pricePerDay(vehicle, form.addons, addons);
  const unavailable = vehicle.status === "maintenance";
  const conflictingDates =
    form.start_date && form.end_date
      ? bookedDates.filter(
          (range) =>
            form.start_date <= range.end_date &&
            form.end_date >= range.start_date
        )
      : [];

  const setDate = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormError(null);
  };

  const toggleAddon = (code) =>
    setForm({
      ...form,
      addons: form.addons.includes(code)
        ? form.addons.filter((c) => c !== code)
        : [...form.addons, code],
    });

  const submit = (e) => {
    e.preventDefault();
    if (days < 1) {
      setFormError("Tanggal selesai harus setelah tanggal mulai (minimal 1 hari sewa).");
      return;
    }
    if (conflictingDates.length > 0) {
      setFormError("Rentang tanggal bertabrakan dengan jadwal yang sudah dipesan penyewa lain.");
      return;
    }
    addItem({
      vehicle: {
        id: vehicle.id,
        name: vehicle.name,
        daily_rate: vehicle.daily_rate,
      },
      start_date: form.start_date,
      end_date: form.end_date,
      addons: form.addons,
    });
    navigate("/cart");
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/vehicles" className="text-teal-800 hover:underline font-medium">
          ← Katalog Armada
        </Link>
        <span>/</span>
        <span className="text-slate-400 capitalize">{vehicle.category?.name ?? "Armada"}</span>
        <span>/</span>
        <span className="font-semibold text-slate-800">{vehicle.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Kolom Kiri: Foto, Spesifikasi, Jadwal Terpesan, Ulasan */}
        <div className="lg:col-span-7 space-y-6">
          {/* Foto Besar */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
            <div className="relative aspect-[16/10] w-full bg-slate-100">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                  <span className="text-6xl">🚘</span>
                  <span className="mt-2 text-xs font-medium text-slate-400">
                    Foto Unit Belum Tersedia
                  </span>
                </div>
              )}

              {/* Status Badge */}
              <div className="absolute top-4 left-4">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    vehicle.status === "available"
                      ? "bg-emerald-500 text-white shadow-sm"
                      : vehicle.status === "rented"
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-rose-500 text-white shadow-sm"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  {vehicle.status === "available"
                    ? "Tersedia"
                    : vehicle.status === "rented"
                    ? "Sedang Disewa"
                    : "Perawatan"}
                </span>
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-1 rounded-md">
                    {vehicle.category?.name ?? "Umum"}
                  </span>
                  <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
                    {vehicle.name}
                  </h1>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-400 block font-medium">Tarif Sewa Harian</span>
                  <span className="text-2xl font-black text-teal-800">
                    {rupiah(vehicle.daily_rate)}
                  </span>
                  <span className="text-xs text-slate-500"> / hari</span>
                </div>
              </div>

              {/* Spesifikasi Ringkas */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="text-slate-400 block">Nomor Plat Polisi</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">
                    {vehicle.license_plate}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="text-slate-400 block">Ulasan Pelanggan</span>
                  <span className="font-bold text-slate-800 text-sm flex items-center gap-1">
                    <span className="text-amber-500">★</span>
                    <span>
                      {vehicle.average_rating != null
                        ? Number(vehicle.average_rating).toFixed(1)
                        : "5.0"}
                    </span>
                    <span className="text-slate-400 text-xs">
                      ({vehicle.reviews_count ?? 0})
                    </span>
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 block">Lokasi Unit</span>
                  <span className="font-bold text-slate-800 text-sm">
                    Denpasar / Sanur
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Kalender Jadwal Yang Sudah Dipesan */}
          {bookedDates.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-xs text-amber-900 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-base">📅</span>
                <h3 className="font-bold text-amber-950">
                  Jadwal Yang Sudah Dipesan (Anti-Overlap)
                </h3>
              </div>
              <p className="text-amber-800">
                Unit ini tidak dapat disewa pada rentang tanggal berikut karena sudah dibooking oleh penyewa lain:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {bookedDates.map((range, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-white border border-amber-300 px-2.5 py-1 font-mono font-semibold text-amber-900 shadow-2xs"
                  >
                    {range.start_date} s/d {range.end_date}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section Ulasan & Rating Bintang */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Ulasan Pelanggan
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {vehicle.reviews?.length ?? 0} ulasan terverifikasi
              </span>
            </div>

            {vehicle.reviews?.length > 0 ? (
              <div className="space-y-3">
                {vehicle.reviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {review.user_name ?? "Pelanggan Terverifikasi"}
                      </span>
                      <div className="flex items-center gap-1 text-amber-500">
                        {"★".repeat(review.rating)}
                        <span className="font-mono text-slate-700 ml-1">
                          {review.rating}/5
                        </span>
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-slate-600 leading-relaxed italic">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {new Date(review.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-2">
                Belum ada ulasan untuk armada ini. Jadilah penyewa pertama yang memberikan ulasan!
              </p>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Form Pemesanan & Add-on (Sticky) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg space-y-5">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Formulir Reservasi Unit
            </h2>

            {unavailable ? (
              <div className="rounded-xl bg-rose-50 p-4 text-xs text-rose-800 border border-rose-200">
                Kendaraan ini sedang dalam jadwal perawatan bengkel dan belum bisa dipesan saat ini.
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {/* Rentang Tanggal */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="start_date"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Mulai Sewa
                    </label>
                    <input
                      id="start_date"
                      name="start_date"
                      type="date"
                      min={today}
                      value={form.start_date}
                      onChange={setDate}
                      required
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="end_date"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Selesai Sewa
                    </label>
                    <input
                      id="end_date"
                      name="end_date"
                      type="date"
                      min={form.start_date || today}
                      value={form.end_date}
                      onChange={setDate}
                      required
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                    />
                  </div>
                </div>

                {conflictingDates.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 font-semibold">
                    ⚠️ Rentang tanggal bertabrakan dengan jadwal yang sudah dipesan. Silakan pilih tanggal lain.
                  </div>
                )}

                {/* Add-ons Checklist */}
                {addons.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Fasilitas Tambahan (Add-on)
                    </label>
                    <div className="space-y-2">
                      {addons.map((a) => (
                        <label
                          key={a.code}
                          className={`flex items-center justify-between rounded-xl border p-3 text-xs cursor-pointer transition ${
                            form.addons.includes(a.code)
                              ? "border-teal-700 bg-teal-50/60 font-semibold text-teal-900"
                              : "border-slate-200 hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={form.addons.includes(a.code)}
                              onChange={() => toggleAddon(a.code)}
                              className="rounded text-teal-800 focus:ring-teal-700"
                            />
                            <span>{a.name}</span>
                          </div>
                          <span className="text-[11px] font-bold text-slate-500">
                            +{rupiah(a.price_per_day)} / hr
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kalkulasi Biaya Realtime */}
                {days > 0 && (
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Durasi Pemakaian:</span>
                      <span className="font-bold text-slate-800">{days} Hari</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Tarif Dasar Armada:</span>
                      <span>{rupiah(vehicle.daily_rate * days)}</span>
                    </div>
                    {form.addons.length > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Tambahan Add-on:</span>
                        <span>
                          {rupiah(estimate - vehicle.daily_rate * days)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200/80 pt-2 text-sm font-black text-teal-900">
                      <span>Estimasi Subtotal:</span>
                      <span className="text-base text-teal-800">{rupiah(estimate)}</span>
                    </div>
                  </div>
                )}

                {formError && (
                  <p className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-800 font-semibold border border-rose-200">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={bookedDatesLoading || conflictingDates.length > 0}
                  className="w-full rounded-xl bg-teal-800 py-3.5 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <span>🛒</span>
                  <span>Tambah ke Keranjang Sewa</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
