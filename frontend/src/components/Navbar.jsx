import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import { useTheme } from "../context/ThemeContext";
import {
  IconCar,
  IconShoppingBag,
  IconSun,
  IconMoon,
  IconShield,
  IconMenu,
  IconX,
} from "./Icons";

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  const navTabClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
      isActive
        ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40 shadow-2xs font-bold"
        : "text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] dark:border-white/10 bg-white/90 dark:bg-[#1E293B]/90 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8 gap-4">
        {/* Left: Sidebar Toggle + Brand Logo */}
        <div className="flex items-center gap-3">
          {/* Hamburger Menu Toggle Button */}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle Navigation Sidebar"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <IconMenu className="w-5 h-5" />
          </button>

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-sky-500 text-white shadow-md shadow-blue-500/25 transition-transform group-hover:scale-105">
              <IconCar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1E293B] dark:text-[#F1F5F9]">
                Rental<span className="text-blue-600 dark:text-blue-400">Bali</span>
              </span>
              <span className="hidden text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 sm:block -mt-1 font-semibold">
                Premium Vehicle Rental
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Desktop Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
          <NavLink to="/" end className={navTabClass}>
            <span>Beranda</span>
          </NavLink>

          <NavLink to="/vehicles" className={navTabClass}>
            <span>Katalog Armada</span>
          </NavLink>

          {user && (
            <NavLink to="/rentals" className={navTabClass}>
              <span>Pesanan Saya</span>
            </NavLink>
          )}

          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 font-bold"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`
            }
          >
            <IconShoppingBag className="w-4 h-4 shrink-0" />
            <span>Keranjang</span>
            {items.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 dark:bg-blue-500 text-white px-1.5 text-[10px] font-extrabold shadow-sm">
                {items.length}
              </span>
            )}
          </NavLink>
        </nav>

        {/* Right: Theme Toggle & User Auth Section */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Theme Toggle Button (Light / Dark Mode) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Beralih ke Light Mode" : "Beralih ke Dark Mode"}
            aria-label="Toggle Theme"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 transition relative"
          >
            {isDark ? (
              <IconSun className="w-4 h-4 text-amber-400" />
            ) : (
              <IconMoon className="w-4 h-4 text-blue-500" />
            )}
          </button>

          {/* Tombol Panel Admin jika Role adalah Admin */}
          {isAdmin && (
            <Link
              to="/admin/vehicles"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition"
            >
              <IconShield className="w-3.5 h-3.5 text-white" />
              <span>Panel Admin</span>
            </Link>
          )}

          {/* User Profile Chip */}
          {user ? (
            <div className="flex items-center gap-2.5 sm:border-l border-slate-200 dark:border-white/10 sm:pl-3">
              <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center border border-blue-200 dark:border-blue-800">
                {user.name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#1E293B] dark:text-[#F1F5F9] leading-tight truncate max-w-[120px]">
                  {user.name}
                </p>
                <span className="text-[10px] text-slate-400 capitalize">
                  {isAdmin ? "Admin" : "Pelanggan"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar Sesi"
                className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition"
              >
                Daftar
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? (
              <IconX className="w-5 h-5" />
            ) : (
              <IconMenu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 dark:border-white/10 bg-white dark:bg-[#1E293B] px-4 pt-2 pb-4 space-y-2 animate-fade-in text-xs">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-semibold text-slate-700 dark:text-slate-200"
          >
            Beranda
          </Link>
          <Link
            to="/vehicles"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-semibold text-slate-700 dark:text-slate-200"
          >
            Katalog Armada
          </Link>
          {user && (
            <Link
              to="/rentals"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-semibold text-slate-700 dark:text-slate-200"
            >
              Pesanan Saya
            </Link>
          )}
          <Link
            to="/cart"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between py-2 font-semibold text-slate-700 dark:text-slate-200"
          >
            <span>Keranjang Sewa</span>
            {items.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white font-bold text-[10px]">
                {items.length}
              </span>
            )}
          </Link>
          {isAdmin && (
            <Link
              to="/admin/vehicles"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-bold text-blue-600 dark:text-blue-400"
            >
              Panel Admin
            </Link>
          )}
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left py-2 font-semibold text-rose-600"
            >
              Keluar Sesi
            </button>
          )}
        </div>
      )}
    </header>
  );
}