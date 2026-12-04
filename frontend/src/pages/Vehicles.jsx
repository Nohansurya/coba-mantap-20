import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import VehicleCard from "../components/VehicleCard";
import { getCategories, getVehicles } from "../services/vehicleService";
import { IconSearch, IconCar, IconX, IconRefresh } from "../components/Icons";

const ITEMS_PER_PAGE = 9;

export default function Vehicles() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") || "";

  const [vehicles, setVehicles] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [prevCategory, setPrevCategory] = useState(category);
  const [fetchedKey, setFetchedKey] = useState(null);
  const [error, setError] = useState(null);

  // Reset halaman ke 1 ketika kategori URL berubah (mis. klik dari Sidebar)
  if (prevCategory !== category) {
    setPrevCategory(category);
    setPage(1);
  }

  // 1. Fetch master kategori untuk pill filter & jumlah total per kategori
  useEffect(() => {
    let active = true;
    getCategories()
      .then((data) => {
        if (active) setCategories(data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // 2. Debounce kata kunci pencarian (300ms) agar tidak menembak backend di setiap ketukan
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  const requestKey = JSON.stringify({
    category,
    q: debouncedSearch,
    status,
    sort,
    page,
  });
  const isFetching = fetchedKey !== requestKey;

  // 3. Fetch katalog armada langsung dari backend sesuai filter & halaman aktif
  useEffect(() => {
    let active = true;

    getVehicles({
      category: category || undefined,
      q: debouncedSearch || undefined,
      status: status || undefined,
      sort: sort || undefined,
      page,
      per_page: ITEMS_PER_PAGE,
    })
      .then((res) => {
        if (!active) return;
        setVehicles(res.vehicles || []);
        setMeta(res.meta || null);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError("Gagal memuat katalog armada. Silakan muat ulang halaman.");
      })
      .finally(() => {
        if (!active) return;
        setFetchedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [category, debouncedSearch, status, sort, page, requestKey]);

  const selectCategory = (val) => {
    setPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (val) {
      newParams.set("category", val);
    } else {
      newParams.delete("category");
    }
    setSearchParams(newParams, { replace: true });
  };

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setSort("");
    setPage(1);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasActiveFilters = Boolean(category || search || status || sort);
  const totalPages = meta?.last_page ?? 1;
  const totalMatched = meta?.total ?? vehicles.length;
  const totalAllVehicles =
    categories.length > 0
      ? categories.reduce((sum, c) => sum + Number(c.vehicles_count ?? 0), 0)
      : totalMatched;

  const showSkeleton = isFetching && vehicles.length === 0;

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      {/* Page Header */}
      <div className="border-b border-[#E2E8F0] dark:border-white/10 pb-5">
        <h1 className="text-2xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9] sm:text-3xl">
          Katalog Armada JimbaranDrive
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          Pilih dari berbagai pilihan mobil keluarga, MPV, SUV, city car, hingga motor dari pool Jimbaran untuk mobilitas nyaman Anda di Bali.
        </p>
      </div>

      {/* Quick Category Pills (Filter langsung ke Backend API) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => selectCategory("")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            !category
              ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25"
              : "bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-blue-400"
          }`}
        >
          Semua Armada ({totalAllVehicles})
        </button>
        {categories.map((c) => {
          const cSlug = (c.slug || "").toLowerCase();
          const cName = (c.name || "").toLowerCase();
          const cId = String(c.id);
          const curCat = (category || "").toLowerCase();
          const isActive =
            curCat === cSlug || curCat === cName || curCat === cId;

          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCategory(c.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25"
                  : "bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-blue-400"
              }`}
            >
              <span>{c.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                {Number(c.vehicles_count ?? 0)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search Input */}
          <div className="relative lg:col-span-2">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari armada (Avanza, Fortuner, plat nomor)..."
              aria-label="Cari nama atau plat kendaraan"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 pl-9 pr-3 py-2 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:bg-white dark:focus:bg-slate-800 focus:outline-2 focus:outline-blue-500 transition"
            />
          </div>

          {/* Category Filter Dropdown */}
          <div>
            <select
              value={category}
              onChange={(e) => selectCategory(e.target.value)}
              aria-label="Filter kategori"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:bg-white dark:focus:bg-slate-800 focus:outline-2 focus:outline-blue-500 transition"
            >
              <option value="">Semua Kategori</option>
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
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter status"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:bg-white dark:focus:bg-slate-800 focus:outline-2 focus:outline-blue-500 transition"
            >
              <option value="">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="rented">Sedang Disewa</option>
              <option value="inspection">Persiapan / Inspeksi</option>
              <option value="maintenance">Perawatan</option>
            </select>
          </div>

          {/* Sort Filter */}
          <div>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Urutkan kendaraan"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:bg-white dark:focus:bg-slate-800 focus:outline-2 focus:outline-blue-500 transition"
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
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10 text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <span>
              Menampilkan <strong>{vehicles.length}</strong> dari{" "}
              <strong>{totalMatched}</strong> unit armada
            </span>
            {isFetching && !showSkeleton && (
              <IconRefresh className="w-3.5 h-3.5 animate-spin text-blue-500" />
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Reset Semua Filter</span>
              <IconX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Loading Skeleton Cards */}
      {showSkeleton && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-4 shadow-xs animate-pulse space-y-4"
            >
              <div className="aspect-[16/10] w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-8 w-20 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!showSkeleton && !error && vehicles.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 bg-white dark:bg-[#1E293B] p-12 text-center text-[#1E293B] dark:text-[#F1F5F9] space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <IconCar className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold">
            Tidak ada armada yang sesuai
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Coba sesuaikan kata kunci pencarian atau reset filter kategori untuk melihat seluruh armada yang tersedia.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            Tampilkan Semua Armada
          </button>
        </div>
      )}

      {/* Vehicles Grid */}
      {!showSkeleton && !error && vehicles.length > 0 && (
        <div
          className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 transition-opacity duration-150 ${
            isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
          }`}
        >
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="mt-8 flex items-center justify-center gap-3"
          aria-label="Navigasi halaman kendaraan"
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || isFetching}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition shadow-2xs cursor-pointer"
          >
            ← Sebelumnya
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Halaman {meta?.current_page ?? page} dari {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages || isFetching}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition shadow-2xs cursor-pointer"
          >
            Berikutnya →
          </button>
        </nav>
      )}
    </div>
  );
}
