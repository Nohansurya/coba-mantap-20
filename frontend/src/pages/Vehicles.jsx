import { useEffect, useState } from "react";
import VehicleCard from "../components/VehicleCard";
import {
  getCachedVehicles,
  getCategories,
  getVehicles,
} from "../services/vehicleService";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [error, setError] = useState(null);
  const [categoriesError, setCategoriesError] = useState(null);

  // Debounce HANYA untuk input pencarian teks agar tidak request pada setiap ketikan
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(handler);
  }, [search]);

  // Lazy Fetch Kategori: Hanya di-request saat pengguna mengklik/fokus pada dropdown kategori.
  // Di awal saat halaman pertama kali dibuka, TIDAK ADA request kategori sama sekali.
  const loadCategoriesIfNeeded = () => {
    if (categories.length > 0 || categoriesLoading) return;
    setCategoriesLoading(true);
    setCategoriesError(null);

    getCategories()
      .then((data) => {
        setCategories(data);
      })
      .catch(() => {
        setCategoriesError("Gagal memuat kategori. Silakan coba lagi.");
      })
      .finally(() => {
        setCategoriesLoading(false);
      });
  };

  // Muat armada kendaraan secara instan pada load pertama & filter (SWR / Client-Side Caching)
  useEffect(() => {
    let active = true;
    const filterParams = {
      category,
      q: debouncedSearch,
      status,
      min_rating: minRating,
      sort,
      page,
    };

    // Jika data halaman ini sudah ada di in-memory cache browser, tampilkan INSTAN (0ms) tanpa skeleton
    const cached = getCachedVehicles(filterParams);
    if (cached) {
      setVehicles(cached.vehicles);
      setMeta(cached.meta);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    getVehicles(filterParams)
      .then(({ vehicles: results, meta: pagination }) => {
        if (!active) return;
        setVehicles(results);
        setMeta(pagination);

        // Prefetch halaman berikutnya secara senyap di background agar navigasi selanjutnya instan
        if (pagination && pagination.current_page < pagination.last_page) {
          const nextPage = pagination.current_page + 1;
          const nextParams = { ...filterParams, page: nextPage };
          if (!getCachedVehicles(nextParams)) {
            getVehicles(nextParams).catch(() => {});
          }
        }
      })
      .catch(() => {
        if (active && !cached) {
          setError("Gagal memuat daftar armada. Coba muat ulang halaman.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, debouncedSearch, status, minRating, sort, page]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setCategory("");
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setMinRating("");
    setSort("");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    category || search || status || minRating || sort
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-slate-200/80 pb-5">
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Katalog Armada Rental Bali
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Pilih dari berbagai pilihan mobil keluarga, MPV, SUV, city car, hingga motor untuk mobilitas nyaman Anda.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search Input */}
          <div className="relative lg:col-span-2">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              🔍
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari armada (Avanza, Innova, dll)..."
              aria-label="Cari nama kendaraan"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800 transition"
            />
          </div>

          {/* Category Filter (On-Demand Fetch on Focus/Click) */}
          <div>
            <select
              value={category}
              onFocus={loadCategoriesIfNeeded}
              onMouseDown={loadCategoriesIfNeeded}
              onChange={updateFilter(setCategory)}
              aria-label="Filter kategori"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800 transition"
            >
              <option value="">Semua Kategori</option>
              {categoriesLoading && (
                <option disabled value="__loading">
                  ⏳ Memuat pilihan kategori...
                </option>
              )}
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={status}
              onChange={updateFilter(setStatus)}
              aria-label="Filter status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800 transition"
            >
              <option value="">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="rented">Sedang Disewa</option>
              <option value="maintenance">Perawatan</option>
            </select>
          </div>

          {/* Sort Filter */}
          <div>
            <select
              value={sort}
              onChange={updateFilter(setSort)}
              aria-label="Urutkan kendaraan"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800 transition"
            >
              <option value="">Urutan Default</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="name">Nama Kendaraan</option>
              <option value="rating">Rating Tertinggi</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Info & Reset Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3 text-slate-500">
            {meta && (
              <span>
                Menampilkan <strong>{vehicles.length}</strong> dari{" "}
                <strong>{meta.total}</strong> unit armada
              </span>
            )}
            {categoriesLoading && <span>Memuat kategori...</span>}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-teal-800 hover:text-teal-900 hover:underline"
            >
              Reset Semua Filter ✕
            </button>
          )}
        </div>
      </div>

      {categoriesError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {categoriesError}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Loading Skeleton Cards (Memberikan feedback visual instan) */}
      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm animate-pulse space-y-4"
            >
              <div className="aspect-[16/10] w-full rounded-xl bg-slate-200" />
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-5 w-2/3 rounded bg-slate-200" />
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <div className="h-5 w-24 rounded bg-slate-200" />
                <div className="h-8 w-20 rounded-xl bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && vehicles.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <span className="text-3xl">🚘</span>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Tidak ada armada yang sesuai
          </h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Coba ubah kata kunci pencarian atau reset filter kategori untuk melihat seluruh armada yang tersedia.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900"
          >
            Tampilkan Semua Armada
          </button>
        </div>
      )}

      {/* Vehicles Grid */}
      {!loading && !error && vehicles.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <nav
          className="mt-8 flex items-center justify-center gap-3"
          aria-label="Navigasi halaman kendaraan"
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={loading || meta.current_page <= 1}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition shadow-2xs"
          >
            ← Sebelumnya
          </button>
          <span className="text-xs text-slate-600 font-medium">
            Halaman {meta.current_page} dari {meta.last_page}
          </span>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(meta.last_page, current + 1))
            }
            disabled={loading || meta.current_page >= meta.last_page}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition shadow-2xs"
          >
            Berikutnya →
          </button>
        </nav>
      )}
    </div>
  );
}
