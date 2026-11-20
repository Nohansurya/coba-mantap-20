import { useState, useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getCategories, prefetchVehicles } from "../services/vehicleService";
import { rupiah } from "../utils/format";
import {
  IconSparkles,
  IconShield,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconShoppingBag,
  IconUsers,
  IconSliders,
  IconGasPump,
  IconSnowflake,
  IconUser,
  IconReceipt,
  IconShoppingCart,
  IconArrowRight,
} from "../components/Icons";

// Data Slideshow Armada Unggulan dengan Bio & Spesifikasi Lengkap
const FEATURED_SLIDES = [
  {
    id: 1,
    name: "Toyota All New Avanza 2024",
    category: "MPV",
    tag: "Paling Populer",
    tagColor: "bg-blue-600 text-white",
    image:
      "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80",
    bio: "Mobil MPV keluarga terfavorit di Bali. Kabin senyap, suspensi empuk, dan sangat hemat bahan bakar untuk keliling Kuta hingga Ubud.",
    specs: [
      { icon: IconUsers, label: "7 Kursi" },
      { icon: IconSliders, label: "Manual" },
      { icon: IconGasPump, label: "Bensin" },
      { icon: IconSnowflake, label: "Double AC" },
    ],
    dailyRate: 350000,
    vehicleId: 1,
  },
  {
    id: 4,
    name: "Toyota Fortuner 2.8 GR Sport",
    category: "SUV",
    tag: "Premium & Gagah",
    tagColor: "bg-amber-600 text-white",
    image:
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
    bio: "SUV tangguh bertenaga tinggi untuk medan perbukitan Kintamani, Bedugul, dan Nusa Penida. Tampilan mewah dengan interior kulit premium.",
    specs: [
      { icon: IconUsers, label: "7 Kursi" },
      { icon: IconSliders, label: "Matic" },
      { icon: IconGasPump, label: "Diesel" },
      { icon: IconSnowflake, label: "Dual AC" },
    ],
    dailyRate: 850000,
    vehicleId: 4,
  },
  {
    id: 7,
    name: "Honda Brio RS Urbanite 2023",
    category: "City Car",
    tag: "Lincah & Hemat",
    tagColor: "bg-emerald-600 text-white",
    image:
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
    bio: "Hatchback sporty yang sangat lincah untuk menyusuri jalanan sempit Canggu, Seminyak, dan Legian. Parkir mudah dan irit bensin.",
    specs: [
      { icon: IconUsers, label: "5 Kursi" },
      { icon: IconSliders, label: "Matic" },
      { icon: IconGasPump, label: "Bensin" },
      { icon: IconSnowflake, label: "Digital AC" },
    ],
    dailyRate: 275000,
    vehicleId: 7,
  },
  {
    id: 14,
    name: "Yamaha NMAX 155 Connected",
    category: "Motor",
    tag: "Favorit Wisatawan",
    tagColor: "bg-purple-600 text-white",
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
    bio: "Skuter matic bertenaga 155cc, bagasi luas, posisi berkendara rileks anti-macet di sunset point Bali.",
    specs: [
      { icon: IconUsers, label: "2 Penumpang" },
      { icon: IconSliders, label: "Matic" },
      { icon: IconGasPump, label: "Bensin" },
      { icon: IconShield, label: "2 Helm + Jas Hujan" },
    ],
    dailyRate: 120000,
    vehicleId: 14,
  },
];

export default function Home() {
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Background Prefetch
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchVehicles({ page: 1 });
      getCategories().catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Autoplay Slider Carousel
  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % FEATURED_SLIDES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered]);

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % FEATURED_SLIDES.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + FEATURED_SLIDES.length) % FEATURED_SLIDES.length);
  };

  const activeVehicle = FEATURED_SLIDES[currentSlide];

  // Jika login sebagai Admin, arahkan langsung ke dashboard operasional
  if (user?.role === "admin") {
    return <Navigate to="/admin/vehicles" replace />;
  }

  return (
    <div className="space-y-16 pb-12 text-slate-800 dark:text-slate-100">
      {/* ===================================================================== */}
      {/* 1. INTERACTIVE HERO SECTION WITH FEATURED CAR CAROUSEL                */}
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
              <span>Layanan Sewa Mobil & Motor di Seluruh Bali</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#1E293B] dark:text-[#F1F5F9] leading-tight">
              Jelajahi Pulau Dewata dengan Armada Terbaik & Terpercaya
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl font-normal">
              Sewa kendaraan impian Anda dengan sistem reservasi multi-item modern, jadwal anti-overlap otomatis, serta opsi supir lokal profesional. Cukup DP 30% untuk amankan unit Anda hari ini!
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

            {/* Highlight Layanan Card (Modern Glassmorphism) */}
            <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-white/10 pb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <IconShield className="w-4 h-4" />
                  <span>Highlight Keunggulan Layanan</span>
                </span>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                  Layanan 24 Jam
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
                  <span><strong>Add-on Fleksibel:</strong> Opsi driver handal, GPS & child car seat.</span>
                </li>
                <li className="flex items-start gap-2">
                  <IconCheck className="w-3.5 h-3.5 text-emerald-500 font-bold shrink-0 mt-0.5" />
                  <span><strong>DP 30%:</strong> Pelunasan fleksibel sebelum serah terima armada.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* RIGHT COLUMN: SHOWCASE CAROUSEL & BIO ARMADA */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div className="relative rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/10 p-4 shadow-xl overflow-hidden">
              {/* Carousel Image Container */}
              <div className="relative h-64 sm:h-72 w-full rounded-xl overflow-hidden bg-slate-900 group">
                <img
                  src={activeVehicle.image}
                  alt={activeVehicle.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />

                {/* Dark Gradient Overlay for Typography Contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                {/* Status Badge in corner */}
                <div className="absolute top-3.5 left-3.5">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold shadow-md ${activeVehicle.tagColor}`}
                  >
                    {activeVehicle.tag}
                  </span>
                </div>

                {/* Category Pill in corner */}
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white font-mono text-[11px] font-bold">
                    {activeVehicle.category}
                  </span>
                </div>

                {/* Carousel Navigation Arrow Controls */}
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Slide Sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white flex items-center justify-center shadow-lg transition backdrop-blur-xs"
                >
                  <IconChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Slide Selanjutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white flex items-center justify-center shadow-lg transition backdrop-blur-xs"
                >
                  <IconChevronRight className="w-4 h-4" />
                </button>

                {/* Bullet Dots Indicators */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                  {FEATURED_SLIDES.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentSlide(idx)}
                      aria-label={`Ke slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        currentSlide === idx
                          ? "w-6 bg-blue-500 shadow-xs"
                          : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Bio & Quick Spec Card */}
              <div className="mt-4 p-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/60 dark:border-white/10 pb-3">
                  <div>
                    <h3 className="text-lg font-black text-[#1E293B] dark:text-[#F1F5F9]">
                      {activeVehicle.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {activeVehicle.bio}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[11px] text-slate-400 block font-medium">Tarif Sewa:</span>
                    <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                      {rupiah(activeVehicle.dailyRate)}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1">/ 24 Jam</span>
                  </div>
                </div>

                {/* Quick Specs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {activeVehicle.specs.map((spec, sIdx) => {
                    const SpecIcon = spec.icon;
                    return (
                      <div
                        key={sIdx}
                        className="flex items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <SpecIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span className="truncate">{spec.label}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Booking CTA */}
                <div className="pt-1 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Unit Siap & Bebas Antre</span>
                  </span>

                  <Link
                    to={`/vehicles/${activeVehicle.vehicleId}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition"
                  >
                    <IconShoppingBag className="w-3.5 h-3.5" />
                    <span>+ Masukkan Keranjang</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* B. BOTTOM METRICS ROW (MODERN METRIC CARDS)                         */}
        {/* =================================================================== */}
        <div className="border-t border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 px-6 py-6 backdrop-blur-xs">
          <div className="mx-auto max-w-5xl grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {/* Metric 1 */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
                15+ Unit
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Armada Pilihan Terawat
              </p>
            </div>

            {/* Metric 2 */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                100%
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Anti-Overlap Jadwal Sistem
              </p>
            </div>

            {/* Metric 3 */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-amber-500">
                30% DP
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Uang Muka Ringan & Terjangkau
              </p>
            </div>

            {/* Metric 4 */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/70 dark:border-white/10 shadow-xs">
              <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
                4.9 / 5.0
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                Rating Kepuasan Pelanggan Bali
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
            Kenapa Memilih Kami?
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9] pt-1">
            Solusi Sewa Kendaraan Terlengkap & Terpercaya di Bali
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
              desc: "Tentukan tanggal mulai & selesai, serta centang add-on (driver, GPS, car seat).",
            },
            {
              step: "03",
              title: "Checkout & Bayar DP",
              desc: "Buat pesanan dan unggah bukti transfer DP 30% melalui rekening atau QRIS resmi.",
            },
            {
              step: "04",
              title: "Serah Terima Unit",
              desc: "Setelah diverifikasi admin, unit diantar langsung ke Bandara atau Hotel Anda di Bali.",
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
      {/* 4. CALL TO ACTION SECTION                                             */}
      {/* ===================================================================== */}
      <section className="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 p-8 sm:p-12 text-white text-center space-y-4 shadow-xl shadow-blue-600/20">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
          Siap Menjelajahi Keindahan Bali?
        </h2>
        <p className="text-xs sm:text-sm text-blue-100 max-w-xl mx-auto leading-relaxed">
          Dapatkan penawaran harga sewa terbaik dengan kondisi armada prima, bersih, dan wangi siap menemani petualangan Anda di Pulau Dewata.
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
    </div>
  );
}