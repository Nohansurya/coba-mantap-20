import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function Footer() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Footer khusus Administrator: ringkas & profesional
  if (isAdmin) {
    return (
      <footer className="border-t border-slate-800 bg-slate-900 py-4 text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-teal-400 font-bold">RentalBali</span>
            <span>&bull;</span>
            <span>Admin Control Center</span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">
            Sistem Manajemen Transaksi & Inventaris Armada Rental
          </p>
        </div>
      </footer>
    );
  }

  // Footer reguler untuk pelanggan & tamu
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand info */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-800 to-teal-600 text-xl font-black text-white shadow-md shadow-teal-900/10">
                🚗
              </span>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Rental<span className="text-teal-700">Bali</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Platform rental kendaraan dan armada terpercaya di Bali. Sistem master-detail fleksibel, anti-overlap jadwal, dan pembayaran DP transparan.
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md w-fit border border-emerald-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Layanan Aktif 24/7 di Bali
            </div>
          </div>

          {/* Navigasi */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Navigasi
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-teal-700">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/vehicles" className="transition hover:text-teal-700">
                  Katalog Armada
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-teal-700">
                  Keranjang Sewa
                </Link>
              </li>
              <li>
                <Link to="/rentals" className="transition hover:text-teal-700">
                  Riwayat & Status Sewa
                </Link>
              </li>
            </ul>
          </div>

          {/* Layanan & Fasilitas */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Keunggulan Layanan
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                Jadwal Anti-Bentrok Akurat
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                Unit Bersih, Prima, & Berasuransi
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                Pilihan Lepas Kunci / Driver
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                Serah Terima Fleksibel di Bandara/Hotel
              </li>
            </ul>
          </div>

          {/* Bantuan & Kontak */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Hubungi Kami
            </h3>
            <div className="mt-4 space-y-2.5 text-sm text-slate-500">
              <p>📍 Jl. Bypass Ngurah Rai No. 88, Tuban, Kuta, Bali</p>
              <p>📞 WhatsApp: +62 812-3456-7890</p>
              <p>✉️ Email: cs@rentalbali.co.id</p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-100 pt-8 text-center text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} RentalBali Inc. Hak Cipta Dilindungi Undang-Undang.
          </p>
        </div>
      </div>
    </footer>
  );
}
