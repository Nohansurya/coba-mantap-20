import { useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useTheme } from "../context/ThemeContext";
import { SITE_CONFIG } from "../config/siteConfig";
import {
  IconSun,
  IconMoon,
  IconBell,
  IconMenu,
  IconLogout,
  IconCheckCircle,
  IconCreditCard,
  IconKey,
  IconRotateCcw,
  IconXCircle,
  IconExternalLink,
  IconUser,
} from "./AdminIcons";

function getAdminPageLabel(pathname, search) {
  if (pathname === "/admin/categories") return "Manajemen Armada / Kategori Kendaraan";
  if (pathname === "/admin/vehicles") {
    if (search.includes("tab=inventory")) return "Manajemen Armada / Unit Kendaraan";
    if (search.includes("tab=categories")) return "Manajemen Armada / Kategori Kendaraan";
    return "Menu Utama / Dashboard";
  }
  if (pathname === "/admin/payments") return "Operasional / Verifikasi Pembayaran";
  if (pathname === "/admin/rentals") return "Operasional / Serah Terima Unit";
  if (pathname === "/admin/returns") return "Operasional / Pengembalian & Denda";
  if (pathname === "/admin/cancellations") return "Operasional / Pembatalan & Refund";
  return `${SITE_CONFIG.brandName} Admin`;
}

export default function AdminNavbar({ onToggleSidebar, queues = {} }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const pageLabel = getAdminPageLabel(location.pathname, location.search);

  const notifications = useMemo(() => {
    const items = [];
    const pendingPayments = Number(queues.pending_payments ?? 0);
    const readyHandover = Number(queues.ready_handover ?? 0);
    const cancellationActions =
      Number(queues.cancellation_requested ?? 0) + Number(queues.pending_refunds ?? 0);
    const inspectionVehicles = Number(queues.inspection_vehicles ?? 0);

    if (pendingPayments > 0) {
      items.push({
        key: "payments",
        to: "/admin/payments",
        icon: IconCreditCard,
        iconBoxClass: "bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400",
        linkClass: "text-blue-600 dark:text-blue-400",
        title: `${pendingPayments} Pembayaran Menunggu Verifikasi`,
        desc: "Bukti pembayaran DP/pelunasan masuk dan siap ditinjau.",
        cta: "Lihat Antrean →",
      });
    }

    if (readyHandover > 0) {
      items.push({
        key: "handover",
        to: "/admin/rentals",
        icon: IconKey,
        iconBoxClass: "bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400",
        linkClass: "text-amber-600 dark:text-amber-400",
        title: `${readyHandover} Pesanan Siap Serah Terima`,
        desc: "Booking dengan DP terverifikasi siap diproses serah kunci.",
        cta: "Proses Check-in →",
      });
    }

    if (cancellationActions > 0) {
      items.push({
        key: "cancellations",
        to: "/admin/cancellations",
        icon: IconXCircle,
        iconBoxClass: "bg-rose-50 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400",
        linkClass: "text-rose-600 dark:text-rose-400",
        title: `${cancellationActions} Pembatalan / Refund Tertunda`,
        desc: "Pengajuan pembatalan atau transfer refund DP menunggu tindakan.",
        cta: "Tinjau Pembatalan →",
      });
    }

    if (inspectionVehicles > 0) {
      items.push({
        key: "inspection",
        to: "/admin/returns",
        icon: IconRotateCcw,
        iconBoxClass: "bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400",
        linkClass: "text-indigo-600 dark:text-indigo-400",
        title: `${inspectionVehicles} Unit Menunggu Konfirmasi Kesiapan`,
        desc: "Armada pasca-pengembalian menunggu konfirmasi siap sewa/servis.",
        cta: "Konfirmasi Unit →",
      });
    }

    return items;
  }, [queues]);

  const totalActionItems =
    Number(queues.pending_payments ?? 0) +
    Number(queues.ready_handover ?? 0) +
    Number(queues.cancellation_requested ?? 0) +
    Number(queues.pending_refunds ?? 0) +
    Number(queues.inspection_vehicles ?? 0);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 px-4 sm:px-6 pt-4 pb-2 select-none">
      <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] px-4 py-2.5 flex items-center justify-between gap-4 transition-colors duration-200">
        {/* Left: Mobile Toggle & Current Section Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Buka navigasi sidebar"
          >
            <IconMenu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate block">
              {pageLabel}
            </span>
          </div>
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

          {/* Notification Bell (dinamis sesuai antrean riil) */}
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
              {totalActionItems > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-88 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 shadow-xl py-3 z-50 animate-fade-in text-[#1E293B] dark:text-[#F1F5F9]">
                <div className="px-4 pb-2 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Notifikasi Operasional
                  </span>
                  {totalActionItems > 0 ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                      {totalActionItems} Antrean
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                      Semua Beres
                    </span>
                  )}
                </div>
                {notifications.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-72 overflow-y-auto">
                    {notifications.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <Link
                          key={item.key}
                          to={item.to}
                          onClick={() => setShowNotifications(false)}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                        >
                          <div className={`p-2 rounded-lg shrink-0 ${item.iconBoxClass}`}>
                            <ItemIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{item.title}</div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.desc}
                            </p>
                            <span className={`text-[10px] font-semibold mt-1 inline-block ${item.linkClass}`}>
                              {item.cta}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-4 py-6 text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                      <IconCheckCircle className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Tidak ada antrean tertunda
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Seluruh pembayaran, serah terima, pembatalan, dan inspeksi unit sudah tertangani.
                    </p>
                  </div>
                )}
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
                  <div className="text-[11px] text-slate-400 truncate">
                    {user?.email || SITE_CONFIG.supportEmail}
                  </div>
                  <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                    Super Admin
                  </span>
                </div>
                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 transition"
                  >
                    <IconUser className="w-4 h-4" />
                    <span>Info Akun</span>
                  </Link>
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
