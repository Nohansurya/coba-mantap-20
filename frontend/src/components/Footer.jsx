import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { SITE_CONFIG } from "../config/siteConfig";
import BrandLogo from "./BrandLogo";
import { IconCheck } from "./Icons";

export default function Footer() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Footer khusus Administrator: ringkas & profesional
  if (isAdmin) {
    return (
      <footer className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] py-4 text-xs text-slate-500 dark:text-slate-400 transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-blue-600 dark:text-blue-400 font-bold">
              {SITE_CONFIG.brandName}
            </span>
            <span>&bull;</span>
            <span>Admin Control Center</span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
            Sistem Manajemen Transaksi &amp; Inventaris Armada {SITE_CONFIG.locationFull}
          </p>
        </div>
      </footer>
    );
  }

  // Footer reguler untuk pelanggan & tamu (Vuexy Dual Mode)
  return (
    <footer className="border-t border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand info */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-10 w-10" />
              <span className="text-xl font-bold tracking-tight text-[#1E293B] dark:text-[#F1F5F9]">
                {SITE_CONFIG.brandPrefix}
                <span className="text-blue-600 dark:text-blue-400">
                  {SITE_CONFIG.brandAccent}
                </span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-normal">
              Platform rental kendaraan dan armada terpercaya di {SITE_CONFIG.locationFull}. Sistem master-detail fleksibel, anti-overlap jadwal, dan pembayaran DP 30% transparan.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-md w-fit border border-emerald-200 dark:border-emerald-800/40">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Operasional {SITE_CONFIG.operatingHours} &bull; {SITE_CONFIG.location}
            </div>
          </div>

          {/* Navigasi Cepat */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B] dark:text-[#F1F5F9]">
              Navigasi Cepat
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-medium">
              <li>
                <Link to="/" className="transition hover:text-blue-600 dark:hover:text-blue-400">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/vehicles" className="transition hover:text-blue-600 dark:hover:text-blue-400">
                  Katalog Armada
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-blue-600 dark:hover:text-blue-400">
                  Keranjang Sewa
                </Link>
              </li>
              <li>
                <Link to="/rentals" className="transition hover:text-blue-600 dark:hover:text-blue-400">
                  Riwayat & Status Sewa
                </Link>
              </li>
            </ul>
          </div>

          {/* Kategori Populer */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B] dark:text-[#F1F5F9]">
              Kategori Populer
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <li>
                <Link to="/vehicles?category=mpv" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
                  Mobil Keluarga (MPV)
                </Link>
              </li>
              <li>
                <Link to="/vehicles?category=suv" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
                  Mobil Mewah & Tangguh (SUV)
                </Link>
              </li>
              <li>
                <Link to="/vehicles?category=city-car" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
                  City Car Kompak
                </Link>
              </li>
              <li>
                <Link to="/vehicles?category=motor" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
                  Skuter Matic & Motor
                </Link>
              </li>
            </ul>
          </div>

          {/* Keunggulan Layanan */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B] dark:text-[#F1F5F9]">
              Jaminan Layanan
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">
                  <IconCheck className="w-3.5 h-3.5" />
                </span>
                Jadwal Anti-Bentrok Akurat
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">
                  <IconCheck className="w-3.5 h-3.5" />
                </span>
                Unit Bersih, Prima, & Berasuransi
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">
                  <IconCheck className="w-3.5 h-3.5" />
                </span>
                Pilihan Lepas Kunci / Driver
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">
                  <IconCheck className="w-3.5 h-3.5" />
                </span>
                Uang Muka DP 30% Terjangkau
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-100 dark:border-white/10 pt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          <p>&copy; {new Date().getFullYear()} {SITE_CONFIG.brandName}. Seluruh hak cipta dilindungi undang-undang.</p>
        </div>
      </div>
    </footer>
  );
}