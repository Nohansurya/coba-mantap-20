import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getVehicles } from "../services/vehicleService";
import { getPublicStats } from "../services/dashboardService";
import { SITE_CONFIG } from "../config/siteConfig";
import { rupiah } from "../utils/format";
import TermsModal from "../components/TermsModal";
import {
  IconSparkles,
  IconShield,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconShoppingBag,
  IconCar,
  IconStar,
  IconClock,
  IconUser,
  IconReceipt,
  IconShoppingCart,
  IconArrowRight,
  IconMessageCircle,
  IconFileText,
} from "../components/Icons";

function formatHourRange(startHour = 7, endHour = 21) {
  const pad = (h) => `${String(h).padStart(2, "0")}:00`;
  return `${pad(startHour)}–${pad(endHour)} WITA`;
}

function getVehicleStatusMeta(status) {
  switch (status) {
    case "available":
      return {
        label: "Tersedia",
        badgeClass: "bg-emerald-600 text-white",
        dotClass: "bg-emerald-500 animate-pulse",
        noteClass: "text-emerald-600 dark:text-emerald-400",
        note: "Siap disewa dari pool Jimbaran",
      };
    case "rented":
      return {
        label: "Sedang Disewa",
        badgeClass: "bg-amber-600 text-white",
        dotClass: "bg-amber-500",
        noteClass: "text-amber-600 dark:text-amber-400",
        note: "Dapat dipesan untuk jadwal berikutnya",
      };
    case "inspection":
      return {
        label: "Persiapan / Inspeksi",
        badgeClass: "bg-indigo-600 text-white",
        dotClass: "bg-indigo-500",
        noteClass: "text-indigo-600 dark:text-indigo-400",
        note: "Dalam pengecekan pasca-pengembalian",
      };
    default:
      return {
        label: "Perawatan",
        badgeClass: "bg-rose-600 text-white",
        dotClass: "bg-rose-500",
        noteClass: "text-rose-600 dark:text-rose-400",
        note: "Sedang dalam perawatan berkala",
      };
  }
}

export default function Home() {
  const [featuredVehicles, setFeaturedVehicles] = useState([]);
  const [loadingSlides, setLoadingSlides] = useState(true);
  const [stats, setStats] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Fetch armada unggulan dan statistik publik asli dari backend
  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      setLoadingSlides(true);
      try {
        const [availableRes, statsRes] = await Promise.allSettled([
          getVehicles({ status: "available", sort: "rating", per_page: 5 }),
          getPublicStats(),
        ]);

        if (!active) return;

        if (statsRes.status === "fulfilled" && statsRes.value) {
          setStats(statsRes.value);
        }

        let slides =
          availableRes.status === "fulfilled" ? availableRes.value?.vehicles || [] : [];

        // Jika semua unit sedang disewa/inspeksi, tampilkan armada terbaik dari seluruh katalog
        if (slides.length === 0) {
          try {
            const fallbackRes = await getVehicles({ sort: "rating", per_page: 5 });
            if (active) {
              slides = fallbackRes?.vehicles || [];
            }
          } catch {
            // ignore fallback failure
          }
        }

        if (active) {
          setFeaturedVehicles(slides);
          setCurrentSlide(0);
        }
      } finally {
        if (active) setLoadingSlides(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  // Autoplay Slider Carousel jika terdapat lebih dari 1 armada
  useEffect(() => {
    if (isHovered || featuredVehicles.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featuredVehicles.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, featuredVehicles.length]);

  const handleNextSlide = () => {
    if (featuredVehicles.length <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % featuredVehicles.length);
  };

  const handlePrevSlide = () => {
    if (featuredVehicles.length <= 1) return;
    setCurrentSlide(
      (prev) => (prev - 1 + featuredVehicles.length) % featuredVehicles.length
    );
  };

  const activeVehicle = featuredVehicles[currentSlide] ?? null;
  const activeStatusMeta = activeVehicle ? getVehicleStatusMeta(activeVehicle.status) : null;
  const dpPercent = stats?.dp_percent ?? 30;
  const operatingHoursText = stats
    ? formatHourRange(stats.operating_start_hour, stats.operating_end_hour)
    : SITE_CONFIG.operatingHours;

  return (
    <div className="space-y-16 pb-12 text-slate-800 dark:text-slate-100">
      {/* ===================================================================== */}
      {/* 1. INTERACTIVE HERO SECTION WITH LIVE FLEET CAROUSEL                  */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_25px_0_rgba(34,41,47,0.06)] dark:shadow-[0_4px_25px_0_rgba(0,0,0,0.4)] transition-all">
        {/* Decorative Top Radial Glow (Blue Theme) */}
        <div className="absolute top-0 right-1/4 -mt-24 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-20 w-80 h-80 bg-sky-500/10 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative p-6 sm:p-10 lg:p-12 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT COLUMN: HERO CONTENT & SERVICE HIGHLIGHTS */}
          <div className="lg:col-span-6 space-y-6 text-left">
            {/* Badge Chip */}
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-900/30 px-3.5 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40 shadow-2xs">
              <IconSparkles className="w-3.5 h-3.5" />
              <span>Sewa Mobil &amp; Motor Terpercaya di {SITE_CONFIG.locationFull}</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#1E293B] dark:text-[#F1F5F9] leading-tight">
              Jelajahi Bali dari {SITE_CONFIG.location} dengan Armada Terbaik
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl font-normal">
              Sewa kendaraan impian Anda di {SITE_CONFIG.brandName} dengan sistem reservasi multi-item modern, jadwal anti-overlap otomatis, serta opsi driver lokal profesional. Cukup DP {dpPercent}% untuk mengamankan unit Anda hari ini.
            </p>

            {/* Action CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Link
                to="/vehicles"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition transform hover:-translate-y-0.5"
              >
                <span>Lihat Katalog Armada</span>
                <IconArrowRight className="w-4 h-4 font-bold" />
              </Link>
              <Link
                to="/cart"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-900/20 px-6 py-3.5 text-sm font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 transition"
              >
                Cek Keranjang Sewa
              </Link>
            </div>

            {/* Highlight Layanan Card */}
            <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 dark:border-white/10 pb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <IconShield className="w-4 h-4" />
                  <span>Highlight Keunggulan Layanan</span>
                </span>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                  Operasional {operatingHoursText}
                </span>
              </div>
              <ul className="grid sm:grid-cols-2 gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <IconCheck className="w-3.5 h-3.5 text-emerald-500 font-bold shrink-0 mt-0.5" />
                  <span><strong>Multi-Item Cart:</strong> Sewa 2 atau lebih unit dalam 1 invoice.</span>
                </li>
                <li className="flex items-start gap-2">
                  <IconCheck className="w-3.5 h-3.5 text-emerald-500 font-bold shrink-0 mt-0.5" />
                  <span><strong>Anti-Overlap:</strong> Bebas bentrok jadwal sewa di level database.</span>
                </li>
                <li className="flex items-start gap-2">
                  <IconCheck className="w-3.5 h-3.5 text-emerald-500 font-bold shrink-0 mt-0.5" />
                  <span><strong>Add-on Fleksibel:</strong> Opsi driver handal, GPS &amp; child car seat.</span>
                </li>
                <li className="flex items-start gap-2">
                  <IconCheck className="w-3.5 h-3.5 text-emerald-500 font-bold shrink-0 mt-0.5" />
                  <span><strong>DP {dpPercent}%:</strong> Pelunasan dilakukan di lokasi saat pengembalian armada.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE SHOWCASE CAROUSEL DARI DATABASE */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {loadingSlides ? (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/10 p-4 shadow-xl animate-pulse space-y-4">
                <div className="h-64 sm:h-72 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="p-3 space-y-3">
                  <div className="flex justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                    <div className="h-8 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <div className="h-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <div className="h-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              </div>
            ) : activeVehicle ? (
              <div className="relative rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/10 p-4 shadow-xl overflow-hidden">
                {/* Carousel Image Container */}
                <div className="relative h-64 sm:h-72 w-full rounded-xl overflow-hidden bg-slate-900 group">
                  {activeVehicle.image_url ? (
                    <img
                      src={activeVehicle.image_url}
                      alt={activeVehicle.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-800 text-slate-400">
                      <IconCar className="w-12 h-12" />
                      <span className="mt-2 text-xs">Foto unit belum tersedia</span>
                    </div>
                  )}

                  {/* Dark Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                  {/* Status Badge in corner */}
                  <div className="absolute top-3.5 left-3.5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold shadow-md ${activeStatusMeta.badgeClass}`}
                    >
                      {activeStatusMeta.label}
                    </span>
                  </div>

                  {/* Category Pill in corner */}
                  <div className="absolute top-3.5 right-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white font-mono text-[11px] font-bold">
                      {activeVehicle.category?.name ?? "Armada"}
                    </span>
                  </div>

                  {/* Carousel Navigation Arrow Controls */}
                  {featuredVehicles.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevSlide}
                        aria-label="Slide Sebelumnya"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white flex items-center justify-center shadow-lg transition backdrop-blur-xs cursor-pointer"
                      >
                        <IconChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextSlide}
                        aria-label="Slide Selanjutnya"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white flex items-center justify-center shadow-lg transition backdrop-blur-xs cursor-pointer"
                      >
                        <IconChevronRight className="w-4 h-4" />
                      </button>

                      {/* Bullet Dots Indicators */}
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                        {featuredVehicles.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setCurrentSlide(idx)}
                            aria-label={`Ke slide ${idx + 1}`}
                            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                              currentSlide === idx
                                ? "w-6 bg-blue-500 shadow-xs"
                                : "w-2 bg-white/50 hover:bg-white/80"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Live Vehicle Info Card */}
                <div className="mt-4 p-3 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/60 dark:border-white/10 pb-3">
                    <div>
                      <h3 className="text-lg font-black text-[#1E293B] dark:text-[#F1F5F9]">
                        {activeVehicle.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        Plat {activeVehicle.license_plate} &bull; Pool {SITE_CONFIG.location}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-[11px] text-slate-400 block font-medium">Tarif Sewa:</span>
                      <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                        {rupiah(activeVehicle.daily_rate)}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-1">/ hari</span>
                    </div>
                  </div>

                  {/* Real Metadata Grid (hanya data aktual dari API) */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="flex items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 font-semibold text-slate-700 dark:text-slate-300">
                      <IconCar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">{activeVehicle.category?.name ?? "Umum"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 font-semibold text-slate-700 dark:text-slate-300">
                      <IconStar className="w-3.5 h-3.5 text-amber-400 shrink-0" filled={true} />
                      <span className="truncate">
                        {activeVehicle.average_rating != null
                          ? `${Number(activeVehicle.average_rating).toFixed(1)} (${activeVehicle.reviews_count ?? 0})`
                          : "Unit Baru"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 font-semibold text-slate-700 dark:text-slate-300">
                      <IconClock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">{operatingHoursText}</span>
                    </div>
                  </div>

                  {/* Quick Booking CTA */}
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className={`text-[11px] font-bold flex items-center gap-1.5 ${activeStatusMeta.noteClass}`}>
                      <span className={`w-2 h-2 rounded-full ${activeStatusMeta.dotClass}`} />
                      <span>{activeStatusMeta.note}</span>
                    </span>

                    <Link
                      to={`/vehicles/${activeVehicle.id}`}
                      state={{ initialVehicle: activeVehicle }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition shrink-0"
                    >
                      <IconShoppingBag className="w-3.5 h-3.5" />
                      <span>Lihat &amp; Sewa</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-white/10 p-10 text-center space-y-3">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <IconCar className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  Jelajahi Katalog Armada {SITE_CONFIG.brandName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Lihat seluruh daftar mobil dan motor terbaru beserta jadwal ketersediaannya.
                </p>
                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
                >
                  <span>Buka Katalog</span>
                  <IconArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* =================================================================== */}
        {/* B. BOTTOM METRICS ROW (DATA AKTUAL DARI DATABASE)                   */}
        {/* =================================================================== */}
        <div className="border-t border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 px-6 py-6 backdrop-blur-xs">
          <div className="mx-auto max-w-5xl grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {/* Metric 1: Total Armada Riil */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
                {stats ? `${stats.total_vehicles} Unit` : "..."}
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {stats
                  ? `${stats.available_vehicles} Unit Siap Disewa`
                  : "Armada Terdaftar"}
              </p>
            </div>

            {/* Metric 2: Jam Operasional */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                07–21
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Jam Operasional WITA ({SITE_CONFIG.location})
              </p>
            </div>

            {/* Metric 3: DP */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-amber-500">
                {dpPercent}% DP
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Uang Muka Ringan &amp; Anti-Overlap
              </p>
            </div>

            {/* Metric 4: Rating Pelanggan Riil */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
                {stats
                  ? stats.average_rating != null
                    ? `${Number(stats.average_rating).toFixed(1)} / 5.0`
                    : "Baru"
                  : "..."}
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {stats && stats.total_reviews > 0
                  ? `Dari ${stats.total_reviews} Ulasan Pelanggan`
                  : "Rating Kepuasan Pelanggan"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. KEUNGGULAN KAMI (SOLUSI LENGKAP & TERPERCAYA)                      */}
      {/* ===================================================================== */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800/40">
            Kenapa Memilih {SITE_CONFIG.brandName}?
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9] pt-1">
            Solusi Sewa Kendaraan Terlengkap &amp; Terpercaya di {SITE_CONFIG.locationFull}
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: IconShield,
              title: "Garansi Jadwal Pasti",
              desc: "Validasi anti-bentrok jadwal di database memastikan kendaraan yang Anda sewa selalu siap pada tanggal yang dipilih.",
            },
            {
              icon: IconShoppingCart,
              title: "Master-Detail Cart",
              desc: "Pesan beberapa kendaraan untuk rombongan keluarga atau teman sekaligus dalam satu keranjang belanja praktis.",
            },
            {
              icon: IconUser,
              title: "Driver Lokal Ramah",
              desc: "Tersedia pilihan driver profesional berpengalaman yang siap mengantar Anda ke destinasi wisata terbaik di Bali.",
            },
            {
              icon: IconReceipt,
              title: "Sistem Invoice Transparan",
              desc: "Rincian harga harian, add-on, dan perhitungan denda tertera transparan tanpa ada biaya tersembunyi.",
            },
          ].map((feat, i) => {
            const FeatIcon = feat.icon;
            return (
              <div
                key={i}
                className="rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                  <FeatIcon className="w-6 h-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-medium">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. PANDUAN RESERVASI (4 LANGKAH MUDAH)                                */}
      {/* ===================================================================== */}
      <section className="rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-8 sm:p-12 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800/40">
            Panduan Reservasi
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9]">
            4 Langkah Mudah Sewa Armada
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Pilih Kendaraan",
              desc: "Pilih mobil keluarga (MPV/SUV), city car, atau motor sesuai kebutuhan liburan Anda.",
            },
            {
              step: "02",
              title: "Tentukan Jadwal & Add-on",
              desc: `Tentukan tanggal & jam (${operatingHoursText}), serta centang add-on (driver, GPS, car seat).`,
            },
            {
              step: "03",
              title: "Checkout & Bayar DP",
              desc: `Buat pesanan dan unggah bukti transfer DP ${dpPercent}% melalui rekening atau QRIS resmi.`,
            },
            {
              step: "04",
              title: "Serah Terima Unit",
              desc: `Setelah diverifikasi admin, ambil unit di pool ${SITE_CONFIG.location} atau diantar ke Bandara/Hotel Anda.`,
            },
          ].map((item, i) => (
            <div key={i} className="relative space-y-2 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-100 dark:border-white/5">
              <span className="font-mono text-3xl font-black text-blue-600/30 dark:text-blue-400/30">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-medium">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="pt-4 text-center">
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
          >
            Mulai Pesan Sekarang →
          </Link>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. SYARAT & KETENTUAN + WHATSAPP SUPPORT                              */}
      {/* ===================================================================== */}
      <section className="grid gap-6 md:grid-cols-2">
        {/* Kartu Syarat & Ketentuan Sewa */}
        <div className="rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 sm:p-8 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <IconFileText className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-[#1E293B] dark:text-[#F1F5F9]">
                Syarat &amp; Ketentuan Sewa
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Pahami persyaratan dokumen (KTP &amp; SIM aktif), ketentuan DP {dpPercent}%, pelunasan saat pengembalian, kebijakan pembatalan, serta jam operasional {operatingHoursText}.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-5 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 transition cursor-pointer"
            >
              <IconShield className="w-4 h-4" />
              <span>Baca Syarat &amp; Ketentuan</span>
            </button>
          </div>
        </div>

        {/* Kartu WhatsApp Support */}
        <div className="rounded-3xl border border-emerald-200/80 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-50/70 via-white to-white dark:from-emerald-950/25 dark:via-[#1E293B] dark:to-[#1E293B] p-6 sm:p-8 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <IconMessageCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-[#1E293B] dark:text-[#F1F5F9]">
                WhatsApp Support {SITE_CONFIG.brandName}
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Butuh bantuan memilih armada, konfirmasi pembayaran DP, atau pengantaran unit ke Bandara/Hotel di area {SITE_CONFIG.locationFull}? Hubungi tim kami di{" "}
                <strong className="text-slate-700 dark:text-slate-200">{SITE_CONFIG.whatsapp.display}</strong> ({operatingHoursText}).
              </p>
            </div>
          </div>
          <div>
            <a
              href={SITE_CONFIG.whatsapp.url()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition"
            >
              <IconMessageCircle className="w-4 h-4" />
              <span>Chat WhatsApp Sekarang</span>
            </a>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. CALL TO ACTION SECTION                                             */}
      {/* ===================================================================== */}
      <section className="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 p-8 sm:p-12 text-white text-center space-y-4 shadow-xl shadow-blue-600/20">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
          Siap Menjelajahi Keindahan Bali dari {SITE_CONFIG.location}?
        </h2>
        <p className="text-xs sm:text-sm text-blue-100 max-w-xl mx-auto leading-relaxed">
          Dapatkan penawaran harga sewa terbaik dengan kondisi armada prima, bersih, dan terawat bersama {SITE_CONFIG.brandName}.
        </p>
        <div className="pt-2">
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-white hover:bg-slate-50 px-6 py-3.5 text-xs font-bold text-blue-900 shadow-md transition transform hover:scale-105"
          >
            Pilih Armada Sekarang
          </Link>
        </div>
      </section>

      {/* Modal Syarat & Ketentuan */}
      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />
    </div>
  );
}
