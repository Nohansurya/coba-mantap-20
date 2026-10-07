import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getVehicle } from "../services/vehicleService";
import { rupiah } from "../utils/format";

export default function VehicleDetail() {
  const { id } = useParams();
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getVehicle(id)
      .then(setVehicle)
      .catch(() => setError("Kendaraan tidak ditemukan."));
  }, [id]);

  if (error) return <p className="text-red-700">{error}</p>;
  if (!vehicle) return <p>Memuat kendaraan...</p>;

  return (
    <div className="max-w-2xl">
      <Link to="/vehicles" className="text-sm text-teal-800 hover:underline">
        Kembali ke armada
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{vehicle.name}</h1>
      <p className="text-stone-600">{vehicle.category?.name}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        <dt className="text-stone-500">Plat nomor</dt>
        <dd>{vehicle.license_plate}</dd>
        <dt className="text-stone-500">Tarif</dt>
        <dd className="font-semibold text-teal-800">
          {rupiah(vehicle.daily_rate)} / hari
        </dd>
        <dt className="text-stone-500">Status</dt>
        <dd>
          {vehicle.status === "maintenance"
            ? "Sedang dalam perawatan"
            : "Tersedia"}
        </dd>
      </dl>
    </div>
  );
}
