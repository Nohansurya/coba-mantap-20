import { useEffect, useState } from "react";
import VehicleCard from "../components/VehicleCard";
import { getCategories, getVehicles } from "../services/vehicleService";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getVehicles(), getCategories()])
      .then(([v, c]) => {
        setVehicles(v);
        setCategories(c);
      })
      .catch(() =>
        setError("Gagal memuat daftar kendaraan. Coba muat ulang halaman."),
      )
      .finally(() => setLoading(false));
  }, []);

  const visible = vehicles.filter(
    (v) =>
      (categoryId === "" || String(v.category_id) === categoryId) &&
      v.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Armada</h1>

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama kendaraan"
          aria-label="Cari nama kendaraan"
          className="w-64 rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Filter kategori"
          className="rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>Memuat kendaraan...</p>}
      {error && <p className="text-red-700">{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <p>
          Tidak ada kendaraan yang cocok. Ubah kata kunci atau pilih kategori
          lain.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((v) => (
          <VehicleCard key={v.id} vehicle={v} />
        ))}
      </div>
    </div>
  );
}
