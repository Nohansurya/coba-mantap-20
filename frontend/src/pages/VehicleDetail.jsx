import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/useCart";
import { getAddons } from "../services/addonService";
import { getVehicle } from "../services/vehicleService";
import { rupiah } from "../utils/format";
import { countDays, pricePerDay } from "../utils/pricing";

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [vehicle, setVehicle] = useState(null);
  const [addons, setAddons] = useState([]);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    start_date: "",
    end_date: "",
    addons: [],
  });

  useEffect(() => {
    getVehicle(id)
      .then(setVehicle)
      .catch(() => setError("Kendaraan tidak ditemukan."));
    getAddons()
      .then((res) => setAddons(res.addons))
      .catch(() => setAddons([])); // add-on opsional; form tetap bisa dipakai tanpa add-on
  }, [id]);

  if (error) return <p className="text-red-700">{error}</p>;
  if (!vehicle) return <p>Memuat kendaraan...</p>;

  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, zona waktu lokal
  const days = countDays(form.start_date, form.end_date);
  const estimate = days * pricePerDay(vehicle, form.addons, addons);
  const unavailable = vehicle.status === "maintenance";

  const setDate = (e) => setForm({ ...form, [e.target.name]: e.target.value });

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

          <button className="rounded bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900">
            Tambah ke keranjang
          </button>
        </form>
      )}
    </div>
  );
}
