import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  // =========================================================================
  // 1. TAMPILAN NAVBAR KHUSUS ADMINISTRATOR
  // Hanya menampilkan panel operasional kontrol rental: Serah Terima, Pembayaran, Armada, Kategori.
  // Tidak menampilkan Beranda pelanggan, Keranjang, maupun Pesanan Saya.
  // =========================================================================
  if (isAdmin) {
    const adminLinkClass = ({ isActive }) =>
      `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
        isActive
          ? "bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-xs"
          : "text-slate-300 hover:text-white hover:bg-slate-800"
      }`;

    return (
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand Logo Admin */}
          <Link
            to="/admin/rentals"
            className="flex items-center gap-3 group"
            title="Ke Halaman Operasional Transaksi & Serah Terima"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-slate-950 font-black shadow-md shadow-teal-500/20 transition-transform group-hover:scale-105">
              <span className="text-xl">🛡️</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-white">
                  Rental<span className="text-teal-400">Bali</span>
                </span>
                <span className="rounded-full bg-teal-500/20 border border-teal-500/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-teal-300">
                  ADMIN
                </span>
              </div>
              <span className="hidden text-[10px] uppercase tracking-wider text-slate-400 sm:block -mt-0.5 font-semibold">
                Control & Management Portal
              </span>
            </div>
          </Link>

          {/* Desktop Admin Navigation: Hanya Fitur Operasional Admin */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
            <NavLink to="/admin/rentals" className={adminLinkClass}>
              <span>🔑</span>
              <span>Serah Terima</span>
            </NavLink>

            <NavLink to="/admin/returns" className={adminLinkClass}>
              <span>🔄</span>
              <span>Pengembalian</span>
            </NavLink>

            <NavLink to="/admin/payments" className={adminLinkClass}>
              <span>💳</span>
              <span>Verifikasi Pembayaran</span>
            </NavLink>

            <NavLink to="/admin/vehicles" className={adminLinkClass}>
              <span>🚘</span>
              <span>Kelola Armada</span>
            </NavLink>

            <NavLink to="/admin/categories" className={adminLinkClass}>
              <span>📁</span>
              <span>Kelola Kategori</span>
            </NavLink>
          </nav>

          {/* User Info Admin & Tombol Keluar */}
          <div className="hidden md:flex items-center gap-4">
            <div className="text-right border-r border-slate-800 pr-4">
              <p className="text-xs font-bold text-white leading-tight">
                {user.name}
              </p>
              <p className="text-[10px] text-teal-400 font-semibold uppercase tracking-wider">
                Super Administrator
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-xs font-bold text-slate-300 shadow-sm transition hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40"
            >
              Keluar
            </button>
          </div>

          {/* Mobile Menu Button for Admin */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 text-slate-300 hover:bg-slate-800 focus:outline-none"
              aria-label="Menu Admin"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown for Admin */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-slate-900 px-4 py-4 md:hidden space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Panel Kontrol Administrator
            </p>
            <div className="space-y-1">
              <NavLink
                to="/admin/rentals"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <span>🔑</span>
                <span>Operasional Serah Terima (Handover)</span>
              </NavLink>
              <NavLink
                to="/admin/returns"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <span>🔄</span>
                <span>Pemeriksaan & Pengembalian Armada</span>
              </NavLink>
              <NavLink
                to="/admin/payments"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <span>💳</span>
                <span>Verifikasi Pembayaran Sewa</span>
              </NavLink>
              <NavLink
                to="/admin/vehicles"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <span>🚘</span>
                <span>Kelola Armada Kendaraan</span>
              </NavLink>
              <NavLink
                to="/admin/categories"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <span>📁</span>
                <span>Kelola Kategori Kendaraan</span>
              </NavLink>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">{user.name}</p>
                  <p className="text-[10px] text-teal-400">Administrator</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        )}
      </header>
    );
  }

  // =========================================================================
  // 2. TAMPILAN NAVBAR PELANGGAN / CUSTOMER & GUEST
  // =========================================================================
  const customerLinkClass = ({ isActive }) =>
    `inline-flex items-center text-sm font-medium transition-colors duration-150 ${
      isActive
        ? "text-teal-700 font-semibold"
        : "text-slate-600 hover:text-teal-800"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo Customer */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-800 text-white shadow-md shadow-teal-900/15 transition-transform group-hover:scale-105">
            <span className="text-xl">🚗</span>
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Rental<span className="text-teal-700">Bali</span>
            </span>
            <span className="hidden text-[10px] uppercase tracking-wider text-slate-400 sm:block -mt-1 font-semibold">
              Premium Vehicle Rental
            </span>
          </div>
        </Link>

        {/* Desktop Customer Navigation */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          <NavLink to="/" className={customerLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/vehicles" className={customerLinkClass}>
            Katalog Armada
          </NavLink>

          {user && (
            <NavLink to="/rentals" className={customerLinkClass}>
              Pesanan Saya
            </NavLink>
          )}

          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-teal-50 text-teal-800 ring-1 ring-teal-600/20"
                  : "text-slate-700 hover:bg-slate-100"
              }`
            }
          >
            <svg
              className="w-4 h-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span>Keranjang</span>
            {items.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-xs font-bold text-white shadow-sm">
                {items.length}
              </span>
            )}
          </NavLink>
        </nav>

        {/* User Auth Section */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {user.name}
                </p>
                <p className="text-[11px] capitalize text-slate-400">
                  Pelanggan
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-red-700 hover:border-red-200"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="rounded-lg px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Masuk
              </NavLink>
              <NavLink
                to="/register"
                className="rounded-lg bg-teal-800 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900"
              >
                Daftar
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <NavLink
            to="/cart"
            className="relative p-2 text-slate-600 hover:text-slate-900"
            aria-label="Keranjang"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            {items.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-700 text-[10px] font-bold text-white">
                {items.length}
              </span>
            )}
          </NavLink>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Menu"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {mobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile dropdown for Customer */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-4 md:hidden space-y-3">
          <NavLink
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-700 hover:text-teal-800"
          >
            Beranda
          </NavLink>
          <NavLink
            to="/vehicles"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-700 hover:text-teal-800"
          >
            Katalog Armada
          </NavLink>
          {user && (
            <NavLink
              to="/rentals"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-700 hover:text-teal-800"
            >
              Pesanan Saya
            </NavLink>
          )}

          <div className="border-t border-slate-200 pt-3">
            {user ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600">
                  Login sebagai: <span className="text-slate-900">{user.name}</span>
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-md border border-slate-200 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="flex gap-2 pt-1">
                <NavLink
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-1/2 text-center rounded-lg border border-slate-300 py-2 text-sm font-medium text-slate-700"
                >
                  Masuk
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-1/2 text-center rounded-lg bg-teal-800 py-2 text-sm font-medium text-white"
                >
                  Daftar
                </NavLink>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
