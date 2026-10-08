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
              : "Gagal memuat detail kendaraan. Coba muat ulang halaman.",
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
            "Jadwal yang sudah dipesan tidak dapat dimuat. Ketersediaan akan diperiksa kembali saat checkout.",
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

  if (error) return <p className="text-red-700">{error}</p>;
  if (!vehicle) return <p>Memuat kendaraan...</p>;

  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, zona waktu lokal
  const days = countDays(form.start_date, form.end_date);
  const estimate = days * pricePerDay(vehicle, form.addons, addons);
  const unavailable = vehicle.status === "maintenance";
  const conflictingDates =
    form.start_date && form.end_date
      ? bookedDates.filter(
          (range) =>
            form.start_date <= range.end_date &&
            form.end_date >= range.start_date,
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
      setFormError("Tanggal selesai harus setelah tanggal mulai.");
      return;
    }
    if (conflictingDates.length > 0) {
      setFormError("Rentang tanggal bertabrakan dengan jadwal yang sudah dipesan.");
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
    <div className="max-w-2xl">
      <Link to="/vehicles" className="text-sm text-teal-800 hover:underline">
        Kembali ke armada
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{vehicle.name}</h1>
      <p className="text-stone-600">{vehicle.category?.name}</p>
      <p className="mt-2 text-xl font-semibold text-teal-800">
        {rupiah(vehicle.daily_rate)} / hari
      </p>
      <p className="text-sm text-stone-500">
        Plat nomor {vehicle.license_plate}
      </p>
      {vehicle.average_rating != null && (
        <p className="mt-2 text-sm text-stone-600">
          Rating {Number(vehicle.average_rating).toFixed(1)} dari 5 (
          {vehicle.reviews_count ?? 0} ulasan)
        </p>
      )}

      {unavailable ? (
        <p className="mt-6 rounded bg-red-50 p-3 text-red-800">
          Kendaraan ini sedang dalam perawatan dan belum bisa dipesan.
        </p>
      ) : (
        <form
          onSubmit={submit}
          className="mt-6 space-y-4 rounded-lg border border-stone-200 bg-white p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="start_date"
                className="mb-1 block text-sm font-medium"
              >
                Mulai sewa
              </label>
              <input
                id="start_date"
                name="start_date"
                type="date"
                min={today}
                value={form.start_date}
                onChange={setDate}
                required
                className="w-full rounded border border-stone-300 px-3 py-2 focus:outline-2 focus:outline-teal-700"
              />
            </div>
            <div>
              <label
                htmlFor="end_date"
                className="mb-1 block text-sm font-medium"
              >
                Selesai sewa
              </label>
              <input
                id="end_date"
                name="end_date"
                type="date"
                min={form.start_date || today}
                value={form.end_date}
                onChange={setDate}
                required
                className="w-full rounded border border-stone-300 px-3 py-2 focus:outline-2 focus:outline-teal-700"
              />
            </div>
          </div>

          {bookedDates.length > 0 && (
            <div className="rounded bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">Jadwal yang sudah dipesan:</p>
              <ul className="mt-1 list-inside list-disc">
                {bookedDates.map((range) => (
                  <li key={`${range.start_date}-${range.end_date}`}>
                    {range.start_date} sampai {range.end_date}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bookedDatesLoading && (
            <p className="text-sm text-stone-500">Memuat jadwal kendaraan...</p>
          )}
          {bookedDatesError && (
            <p className="rounded bg-amber-50 p-3 text-sm text-amber-900">
              {bookedDatesError}
            </p>
          )}
          {conflictingDates.length > 0 && (
            <p className="text-sm text-red-700">
              Tanggal pilihan bertabrakan dengan jadwal yang sudah dipesan.
            </p>
          )}

          {addons.length > 0 && (
            <fieldset>
              <legend className="mb-1 text-sm font-medium">Tambahan</legend>
              {addons.map((a) => (
                <label key={a.code} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    checked={form.addons.includes(a.code)}
                    onChange={() => toggleAddon(a.code)}
                  />
                  {a.name}{" "}
                  <span className="text-stone-500">
                    +{rupiah(a.price_per_day)} / hari
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {days > 0 && (
            <p>
              Estimasi untuk {days} hari: <strong>{rupiah(estimate)}</strong>
            </p>
          )}
          {formError && <p className="text-red-700">{formError}</p>}

          <button
            disabled={bookedDatesLoading || conflictingDates.length > 0}
            className="rounded bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
          >
            Tambah ke keranjang
          </button>
        </form>
      )}

      {vehicle.reviews?.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Ulasan</h2>
          <ul className="mt-3 space-y-3">
            {vehicle.reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-lg border border-stone-200 bg-white p-4"
              >
                <p className="font-medium">
                  {review.user_name} · {review.rating}/5
                </p>
                {review.comment && (
                  <p className="mt-1 text-stone-700">{review.comment}</p>
                )}
                <p className="mt-2 text-sm text-stone-500">
                  {new Date(review.created_at).toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
