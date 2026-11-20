import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useTheme } from "../context/ThemeContext";
import {
  IconSearch,
  IconSun,
  IconMoon,
  IconBell,
  IconMenu,
  IconLogout,
  IconCheckCircle,
  IconCreditCard,
  IconKey,
  IconExternalLink,
} from "./AdminIcons";

export default function AdminNavbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Shortcut Ctrl + K to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const input = document.getElementById("admin-global-search");
        if (input) input.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/admin/vehicles?tab=inventory&q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 px-4 sm:px-6 pt-4 pb-2 select-none">
      <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] px-4 py-2.5 flex items-center justify-between gap-4 transition-colors duration-200">
        {/* Left: Mobile Toggle & Search Bar */}
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Buka navigasi sidebar"
          >
            <IconMenu className="w-5 h-5" />
          </button>

          {/* Search Bar with Ctrl + K */}
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              id="admin-global-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari armada, plat nomor, atau invoice booking..."
              className="w-full pl-9 pr-20 py-2 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg text-xs font-medium text-[#1E293B] dark:text-[#F1F5F9] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition"
            />
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-mono font-medium text-slate-400 dark:text-slate-500 shadow-xs">
                Ctrl + K
              </kbd>
            </div>
          </form>
        </div>

        {/* Right Action Items */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Quick link: Web Publik */}
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            title="Buka Website Publik Pelanggan"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
          >
            <IconExternalLink className="w-3.5 h-3.5" />
            <span>Web Publik</span>
          </Link>

          {/* Theme Toggle Button (Light / Dark Mode) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Ganti ke Light Mode" : "Ganti ke Dark Mode"}
            aria-label="Toggle Theme"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-white/10 transition relative"
          >
            {isDark ? (
              <IconSun className="w-5 h-5 text-amber-400 animate-spin-slow" />
            ) : (
              <IconMoon className="w-5 h-5 text-slate-700" />
            )}
          </button>

          {/* Notification Bell with red pulse dot */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfileMenu(false);
              }}
              title="Notifikasi Operasional"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-white/10 transition relative"
            >
              <IconBell className="w-5 h-5" />
              {/* Red Pulse Dot */}
              <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              </span>
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-88 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 shadow-xl py-3 z-50 animate-fade-in text-[#1E293B] dark:text-[#F1F5F9]">
                <div className="px-4 pb-2 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Notifikasi Operasional
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                    2 Baru
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-72 overflow-y-auto">
                  <Link
                    to="/admin/payments"
                    onClick={() => setShowNotifications(false)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                  >
                    <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shrink-0">
                      <IconCreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Bukti Pembayaran Masuk</div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Ada pembayaran baru menunggu persetujuan verifikasi.
                      </p>
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold mt-1 inline-block">
                        Lihat Antrean →
                      </span>
                    </div>
                  </Link>
                  <Link
                    to="/admin/rentals"
                    onClick={() => setShowNotifications(false)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                  >
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 shrink-0">
                      <IconKey className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Serah Terima Jatuh Tempo</div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Jadwal serah kunci armada hari ini siap diproses.
                      </p>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-1 inline-block">
                        Proses Check-in →
                      </span>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Admin Profile Chip */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2.5 pl-2 sm:pl-3 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-200 dark:border-white/10 transition"
            >
              <div className="relative">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-sky-500 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-blue-500/25">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#1E293B]" />
              </div>
              <div className="hidden lg:block text-left">
                <div className="text-xs font-bold text-[#1E293B] dark:text-[#F1F5F9] leading-tight">
                  {user?.name || "Super Admin"}
                </div>
                <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                  Administrator
                </div>
              </div>
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 shadow-xl py-2 z-50 animate-fade-in text-[#1E293B] dark:text-[#F1F5F9]">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-white/10">
                  <div className="text-xs font-bold">{user?.name || "Super Admin"}</div>
                  <div className="text-[11px] text-slate-400 truncate">{user?.email || "admin@rentalbali.com"}</div>
                  <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                    Super Admin
                  </span>
                </div>
                <div className="py-1">
                  <Link
                    to="/"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 transition"
                  >
                    <IconExternalLink className="w-4 h-4" />
                    <span>Halaman Publik</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition font-semibold"
                  >
                    <IconLogout className="w-4 h-4" />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
