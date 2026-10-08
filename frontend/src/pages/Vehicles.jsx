import { useEffect, useState } from "react";
import VehicleCard from "../components/VehicleCard";
import { getCategories, getVehicles } from "../services/vehicleService";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoriesError, setCategoriesError] = useState(null);

  useEffect(() => {
    let active = true;

    getCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch(() => {
        if (active) {
          setCategoriesError("Gagal memuat kategori. Coba muat ulang halaman.");
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      getVehicles({
        category,
        q: search.trim(),
        status,
        min_rating: minRating,
        sort,
        page,
      })
        .then(({ vehicles: results, meta: pagination }) => {
          if (!active) return;
          setVehicles(results);
          setMeta(pagination);
        })
        .catch(() => {
          if (active) {
            setError("Gagal memuat daftar kendaraan. Coba muat ulang halaman.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, search, status, minRating, sort, page]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Armada</h1>

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={updateFilter(setSearch)}
          placeholder="Cari nama kendaraan"
          aria-label="Cari nama kendaraan"
          className="w-64 rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        />
        <select
          value={category}
          onChange={updateFilter(setCategory)}
          aria-label="Filter kategori"
          className="rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={updateFilter(setStatus)}
          aria-label="Filter status"
          className="rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        >
          <option value="">Semua status</option>
          <option value="available">Tersedia</option>
          <option value="rented">Disewa</option>
          <option value="maintenance">Perawatan</option>
        </select>
        <select
          value={minRating}
          onChange={updateFilter(setMinRating)}
          aria-label="Rating minimal"
          className="rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        >
          <option value="">Semua rating</option>
          {[5, 4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>
              Minimal {rating} bintang
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={updateFilter(setSort)}
          aria-label="Urutkan kendaraan"
          className="rounded border border-stone-300 bg-white px-3 py-2 focus:outline-2 focus:outline-teal-700"
        >
          <option value="">Urutan default</option>
          <option value="price_asc">Harga terendah</option>
          <option value="price_desc">Harga tertinggi</option>
          <option value="name">Nama</option>
          <option value="rating">Rating</option>
        </select>
      </div>

      {categoriesLoading && <p>Memuat kategori...</p>}
      {categoriesError && <p className="mb-4 text-red-700">{categoriesError}</p>}
      {loading && <p>Memuat kendaraan...</p>}
      {error && <p className="text-red-700">{error}</p>}
      {!loading && !error && vehicles.length === 0 && (
        <p>
          Tidak ada kendaraan yang cocok. Ubah kata kunci atau pilih kategori
          lain.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => (
          <VehicleCard key={v.id} vehicle={v} />
        ))}
      </div>

      {meta && meta.last_page > 1 && (
        <nav
          className="mt-8 flex items-center justify-center gap-4"
          aria-label="Navigasi halaman kendaraan"
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={loading || meta.current_page <= 1}
            className="rounded border border-stone-300 bg-white px-3 py-2 disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <span>
            Halaman {meta.current_page} dari {meta.last_page} ({meta.total}{" "}
            kendaraan)
          </span>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(meta.last_page, current + 1))
            }
            disabled={loading || meta.current_page >= meta.last_page}
            className="rounded border border-stone-300 bg-white px-3 py-2 disabled:opacity-50"
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
