import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import VehicleCard from "../components/VehicleCard";
import {
  getCachedVehicles,
  getCategories,
  getVehicles,
  prefetchVehicle,
} from "../services/vehicleService";
import {
  IconSearch,
  IconFilter,
  IconCar,
  IconX,
  IconRefresh,
  IconSparkles,
  IconStar,
} from "../components/Icons";

const ITEMS_PER_PAGE = 9;

export default function Vehicles() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFromUrl = searchParams.get("category") || "";

  const initialCached = getCachedVehicles({ per_page: 50 });
  const [allVehicles, setAllVehicles] = useState(() => initialCached?.vehicles ?? []);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState(categoryFromUrl);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(() => !initialCached || !initialCached.vehicles?.length);
  const [error, setError] = useState(null);

  // 1. Fetch categories upfront on mount
  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data || []))
      .catch(() => {});
  }, []);

  // 2. Fetch all vehicles for instant client filtering (just like Admin)
  useEffect(() => {
    let active = true;
    getVehicles({ per_page: 50 })
      .then(({ vehicles: results }) => {
        if (!active) return;
        setAllVehicles(results || []);
        if (Array.isArray(results)) {
          results.slice(0, 6).forEach((v) => {
            if (v?.id) prefetchVehicle(v.id);
          });
        }
      })
      .catch(() => {
        if (active && (!allVehicles || allVehicles.length === 0)) {
          setError("Gagal memuat katalog armada. Silakan muat ulang halaman.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // 3. Sync category from URL parameter
  useEffect(() => {
    if (categoryFromUrl !== category) {
      setCategory(categoryFromUrl);
      setPage(1);
    }
  }, [categoryFromUrl]);

  // 4. Instant client-side filtering via useMemo (0ms delay, no reload)
  const filteredVehicles = useMemo(() => {
    let result = allVehicles;

    // Filter Kategori (mencakup slug, nama, atau id, dengan fallback master categories)
    if (category) {
      const target = String(category).toLowerCase().trim();
      const targetCat = categories.find(
        (c) =>
          String(c.id) === target ||
          (c.slug || "").toLowerCase() === target ||
          (c.name || "").toLowerCase() === target
      );
      const targetIds = [target, targetCat ? String(targetCat.id) : null].filter(Boolean);
      const targetNames = [
        target,
        targetCat?.slug ? targetCat.slug.toLowerCase() : null,
        targetCat?.name ? targetCat.name.toLowerCase() : null,
      ].filter(Boolean);

      result = result.filter((v) => {
        const catSlug = (v.category?.slug || "").toLowerCase().trim();
        const catName = (v.category?.name || "").toLowerCase().trim();
        const catId = String(v.category?.id || v.category_id || "").trim();

        const masterCat = categories.find((c) => String(c.id) === catId);
        const masterSlug = (masterCat?.slug || "").toLowerCase().trim();
        const masterName = (masterCat?.name || "").toLowerCase().trim();

        return (
          targetNames.includes(catSlug) ||
          targetNames.includes(catName) ||
          targetIds.includes(catId) ||
          (masterSlug && targetNames.includes(masterSlug)) ||
          (masterName && targetNames.includes(masterName))
        );
      });
    }

    // Filter Pencarian Teks
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (v) =>
          v.name?.toLowerCase().includes(q) ||
          v.license_plate?.toLowerCase().includes(q) ||
          v.category?.name?.toLowerCase().includes(q)
      );
    }

    // Filter Status
    if (status) {
      result = result.filter((v) => v.status === status);
    }

    // Filter Rating Minimum
    if (minRating) {
      const min = Number(minRating);
      result = result.filter(
        (v) => Number(v.average_rating ?? 5.0) >= min
      );
    }

    // Pengurutan (Sorting)
    if (sort === "price_asc") {
      result = [...result].sort((a, b) => Number(a.daily_rate) - Number(b.daily_rate));
    } else if (sort === "price_desc") {
      result = [...result].sort((a, b) => Number(b.daily_rate) - Number(a.daily_rate));
    } else if (sort === "name") {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "rating") {
      result = [...result].sort(
        (a, b) => Number(b.average_rating ?? 5.0) - Number(a.average_rating ?? 5.0)
      );
    }

    return result;
  }, [allVehicles, category, search, status, minRating, sort, categories]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE) || 1;
  const paginatedVehicles = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredVehicles.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredVehicles, page]);

  const selectCategory = (val) => {
    setCategory(val);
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
    setCategory("");
    setSearch("");
    setStatus("");
    setMinRating("");
    setSort("");
    setPage(1);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasActiveFilters = Boolean(
    category || search || status || minRating || sort
  );

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      {/* Page Header */}
      <div className="border-b border-[#E2E8F0] dark:border-white/10 pb-5">
        <h1 className="text-2xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9] sm:text-3xl">
          Katalog Armada Rental Bali
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          Pilih dari berbagai pilihan mobil keluarga, MPV, SUV, city car, hingga motor untuk mobilitas nyaman Anda di Pulau Dewata.
        </p>
      </div>

      {/* Quick Category Pills (Instan & Interaktif seperti Admin) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => selectCategory("")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
            !category
              ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25"
              : "bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-blue-400"
          }`}
        >
          Semua Armada ({allVehicles.length})
        </button>
        {categories.map((c) => {
          const cSlug = (c.slug || "").toLowerCase();
          const cName = (c.name || "").toLowerCase();
          const cId = String(c.id);
          const curCat = (category || "").toLowerCase();
          const isActive =
            curCat === cSlug ||
            curCat === cName ||
            curCat === cId;
          const count = allVehicles.filter(
            (v) =>
              (v.category?.slug || "").toLowerCase() === cSlug ||
              (v.category?.name || "").toLowerCase() === cName ||
              String(v.category?.id || v.category_id || "") === cId
          ).length;

          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCategory(c.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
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
                {count}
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
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari armada (Avanza, Fortuner, Brio)..."
              aria-label="Cari nama kendaraan"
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
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
            <span>
              Menampilkan <strong>{filteredVehicles.length}</strong> dari{" "}
              <strong>{allVehicles.length}</strong> unit armada
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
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
      {loading && (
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
      {!loading && !error && filteredVehicles.length === 0 && (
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
            className="mt-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition"
          >
            Tampilkan Semua Armada
          </button>
        </div>
      )}

      {/* Vehicles Grid */}
      {!loading && !error && paginatedVehicles.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedVehicles.map((v) => (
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
            disabled={page <= 1}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition shadow-2xs"
          >
            ← Sebelumnya
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition shadow-2xs"
          >
            Berikutnya →
          </button>
        </nav>
      )}
    </div>
  );
}