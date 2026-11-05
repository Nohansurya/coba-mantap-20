import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/useCart";
import { getAddons, getCachedAddons } from "../services/addonService";
import {
  getCachedVehicle,
  getCachedVehicleBookedDates,
  getVehicle,
  getVehicleBookedDates,
} from "../services/vehicleService";
import { rupiah } from "../utils/format";
import { countDays, pricePerDay } from "../utils/pricing";
import {
  IconCar,
  IconStar,
  IconCalendar,
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconShield,
  IconGasPump,
  IconSliders,
  IconUsers,
  IconShoppingBag,
} from "../components/Icons";

export default function VehicleDetail() {
  const { id } = useParams();

  return <VehicleDetailContent key={id} id={id} />;
}

function VehicleDetailContent({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { addItem } = useCart();

  // Optimistic initial vehicle: dari state navigasi atau hybrid persistent cache
  const initialFromNav = location.state?.initialVehicle;
  const [vehicle, setVehicle] = useState(
    () => getCachedVehicle(id) || initialFromNav || null
  );

  const [bookedDates, setBookedDates] = useState(
    () => getCachedVehicleBookedDates(id) || []
  );
  const [bookedDatesLoading, setBookedDatesLoading] = useState(
    () => !getCachedVehicleBookedDates(id)
  );
  const [bookedDatesError, setBookedDatesError] = useState(null);

  const [addons, setAddons] = useState(() => getCachedAddons()?.addons || []);

  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    start_date: "",
    end_date: "",
    addons: [],
  });

  useEffect(() => {
    let active = true;

    // 1. Silent / Background fetch detail lengkap kendaraan (rating, ulasan, spesifikasi)
    getVehicle(id)
      .then((data) => {
        if (active) {
          setVehicle(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setVehicle((prev) => {
            if (!prev) {
              setError(
                err.response?.status === 404
                  ? "Kendaraan tidak ditemukan."
                  : "Gagal memuat detail kendaraan. Coba muat ulang halaman."
              );
            }
            return prev;
          });
        }
      });

    // 2. Silent / Background fetch rentang tanggal sewa aktif
    getVehicleBookedDates(id)
      .then((data) => {
        if (active) {
          setBookedDates(data);
          setBookedDatesError(null);
        }
      })
      .catch(() => {
        if (active) {
          setBookedDates((prev) => {
            if (!prev || prev.length === 0) {
              setBookedDatesError(
                "Jadwal yang sudah dipesan tidak dapat dimuat. Ketersediaan akan diperiksa kembali saat checkout."
              );
            }
            return prev;
          });
        }
      })
      .finally(() => {
        if (active) setBookedDatesLoading(false);
      });

    // 3. Silent fetch addons
    getAddons()
      .then((res) => {
        if (active) setAddons(res.addons);
      })
      .catch(() => {
        if (active) {
          setAddons((prev) => prev || []);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/30 p-6 text-center text-red-800 dark:text-red-300 space-y-3">
        <p className="font-semibold">{error}</p>
        <Link
          to="/vehicles"
          className="inline-block rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 text-xs font-semibold text-white transition shadow-sm"
        >
          ← Kembali ke Katalog Armada
        </Link>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 animate-pulse">
        <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[16/10] w-full rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-8 w-2/3 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-3xl bg-slate-200 dark:bg-slate-800" />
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
        license_plate: vehicle.license_plate,
        image_url: vehicle.image_url,
      },
      start_date: form.start_date,
      end_date: form.end_date,
      addons: form.addons,
    });
    navigate("/cart");
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-slate-800 dark:text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link to="/vehicles" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
          ← Katalog Armada
        </Link>
        <span>/</span>
        <span className="text-slate-400 dark:text-slate-500 capitalize">{vehicle.category?.name ?? "Armada"}</span>
        <span>/</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200">{vehicle.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Kolom Kiri: Foto, Spesifikasi, Jadwal Terpesan, Ulasan */}
        <div className="lg:col-span-7 space-y-6">
          {/* Foto Besar */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-sm">
            <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400">
                  <IconCar className="w-16 h-16 text-slate-300 dark:text-slate-600" />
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-md">
                    {vehicle.category?.name ?? "Umum"}
                  </span>
                  <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
                    {vehicle.name}
                  </h1>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-400 dark:text-slate-500 block font-medium">Tarif Sewa Harian</span>
                  <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                    {rupiah(vehicle.daily_rate)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400"> / hari</span>
                </div>
              </div>

              {/* Spesifikasi Ringkas */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10">
                  <span className="text-slate-400 dark:text-slate-500 block">Nomor Plat Polisi</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {vehicle.license_plate}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10">
                  <span className="text-slate-400 dark:text-slate-500 block">Ulasan Pelanggan</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1">
                    <IconStar className="w-4 h-4 text-amber-500 fill-amber-500 inline" />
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
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 dark:text-slate-500 block">Lokasi Unit</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                    Denpasar / Sanur
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Kalender Jadwal Yang Sudah Dipesan */}
          {bookedDatesLoading && bookedDates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-500 animate-pulse">
              Memeriksa ketersediaan jadwal...
            </div>
          ) : bookedDates.length > 0 ? (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/30 p-5 text-xs text-amber-900 dark:text-amber-300 space-y-2">
              <div className="flex items-center gap-2">
                <IconCalendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="font-bold text-amber-950 dark:text-amber-200">
                  Jadwal Yang Sudah Dipesan (Anti-Overlap)
                </h3>
              </div>
              <p className="text-amber-800 dark:text-amber-300">
                Unit ini tidak dapat disewa pada rentang tanggal berikut karena sudah dibooking oleh penyewa lain:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {bookedDates.map((range, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-500/30 px-2.5 py-1 font-mono font-semibold text-amber-900 dark:text-amber-200 shadow-2xs"
                  >
                    {range.start_date} s/d {range.end_date}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Error jika jadwal booked-dates gagal dimuat */}
          {bookedDatesError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
              {bookedDatesError}
            </div>
          )}

          {/* Section Ulasan & Rating Bintang */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Ulasan Pelanggan
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {vehicle.reviews?.length ?? vehicle.reviews_count ?? 0} ulasan terverifikasi
              </span>
            </div>

            {vehicle.reviews === undefined ? (
              <div className="space-y-3 animate-pulse py-2">
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
              </div>
            ) : vehicle.reviews.length > 0 ? (
              <div className="space-y-3">
                {vehicle.reviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/50 p-4 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {review.user_name ?? "Pelanggan Terverifikasi"}
                      </span>
                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(review.rating || 5)].map((_, i) => (<IconStar key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400 inline" />))}
                        <span className="font-mono text-slate-700 dark:text-slate-300 ml-1">
                          {review.rating}/5
                        </span>
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed italic">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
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
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">
                Belum ada ulasan untuk armada ini. Jadilah penyewa pertama yang memberikan ulasan!
              </p>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Form Pemesanan & Add-on (Sticky) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-lg space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3">
              Formulir Reservasi Unit
            </h2>

            {unavailable ? (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                Kendaraan ini sedang dalam jadwal perawatan bengkel dan belum bisa dipesan saat ini.
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {/* Rentang Tanggal */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="start_date"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Tanggal Mulai
                    </label>
                    <input
                      id="start_date"
                      type="date"
                      name="start_date"
                      min={today}
                      value={form.start_date}
                      onChange={setDate}
                      required
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="end_date"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Tanggal Selesai
                    </label>
                    <input
                      id="end_date"
                      type="date"
                      name="end_date"
                      min={form.start_date || today}
                      value={form.end_date}
                      onChange={setDate}
                      required
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                    />
                  </div>
                </div>

                {/* Indikator Konflik Tanggal */}
                {conflictingDates.length > 0 && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <IconAlertTriangle className="w-4 h-4 text-rose-500 shrink-0 inline" />
                      <span>Jadwal Sewa Bentrok!</span>
                    </p>
                    <p>
                      Rentang tanggal yang Anda pilih bertumpuk dengan jadwal sewa pelanggan lain. Silakan pilih tanggal lain.
                    </p>
                  </div>
                )}

                {/* Layanan Tambahan (Add-ons) */}
                {addons.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/10">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Opsi Layanan Tambahan (Opsional)
                    </label>
                    <div className="space-y-2">
                      {addons.map((addon) => {
                        const checked = form.addons.includes(addon.code);
                        return (
                          <label
                            key={addon.code}
                            className={`flex items-center justify-between rounded-xl border p-3 text-xs cursor-pointer transition ${
                              checked
                                ? "border-blue-600 bg-blue-50/60 dark:bg-blue-900/30"
                                : "border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-white/20"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddon(addon.code)}
                                className="h-4 w-4 rounded border-slate-300 dark:border-white/20 text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                              />
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {addon.name}
                              </span>
                            </div>
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              +{rupiah(addon.price_per_day)}/hari
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Estimasi Biaya */}
                {days > 0 && (
                  <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-900/20 p-4 border border-blue-200/80 dark:border-blue-500/30 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Durasi Sewa:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-100">{days} hari</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Tarif Dasar Armada:</span>
                      <span>{rupiah(vehicle.daily_rate * days)}</span>
                    </div>
                    {form.addons.length > 0 && (
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Layanan Tambahan:</span>
                        <span>
                          {rupiah(
                            (pricePerDay(vehicle, form.addons, addons) -
                              vehicle.daily_rate) *
                              days
                          )}
                        </span>
                      </div>
                    )}
                    <div className="border-t border-blue-200/80 dark:border-blue-500/20 pt-2 flex justify-between items-baseline font-bold">
                      <span className="text-blue-950 dark:text-blue-200">Estimasi Total:</span>
                      <span className="text-base text-blue-600 dark:text-blue-400 font-black">
                        {rupiah(estimate)}
                      </span>
                    </div>
                  </div>
                )}

                {formError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={conflictingDates.length > 0}
                  className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition transform active:scale-[0.99]"
                >
                  + Tambahkan ke Keranjang Sewa
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}