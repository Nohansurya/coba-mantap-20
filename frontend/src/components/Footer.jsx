import { Link } from "react-router-dom";

export default function Footer() {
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
              Fasilitas Tambahan
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li className="flex items-center gap-2 text-slate-500">
                <span>✓</span> Jasa Driver Profesional
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <span>✓</span> Car Seat Anak Higienis
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <span>✓</span> GPS Tracker Akurat
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <span>✓</span> Antar-Jemput Bandara & Hotel
              </li>
            </ul>
          </div>

          {/* Hubungi Kami */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Kontak Kantor
            </h3>
            <div className="mt-4 space-y-2.5 text-sm text-slate-500">
              <p>📍 Jl. Bypass Ngurah Rai No. 88, Sanur, Denpasar Selatan, Bali</p>
              <p>📞 +62 812-3456-7890 (Customer Care)</p>
              <p>✉️ support@rentalbali.com</p>
              <p className="text-xs text-slate-400">
                Buka setiap hari: 07:00 – 23:00 WITA
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Rental Bali — Tugas Besar Pemrograman Internet Kelompok 6. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
