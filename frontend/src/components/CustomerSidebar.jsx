import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import TermsModal from "./TermsModal";
import {
  IconCar,
  IconUsers,
  IconShield,
  IconZap,
  IconMotorcycle,
  IconFileText,
  IconStar,
  IconMessageCircle,
  IconBookmark,
  IconChevronLeft,
  IconX,
} from "./Icons";

export default function CustomerSidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const location = useLocation();
  const { user } = useAuth();
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showWishlistAlert, setShowWishlistAlert] = useState(false);

  const isCurrentCategory = (slug) => {
    return (
      location.pathname === "/vehicles" &&
      location.search.toLowerCase().includes(`category=${slug.toLowerCase()}`)
    );
  };

  const handleOpenWishlist = () => {
    setShowWishlistAlert(true);
    setTimeout(() => setShowWishlistAlert(false), 3000);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white dark:bg-[#1E293B] border-r border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.4)] flex flex-col justify-between transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"} w-64`}
      >
        {/* Top: Header Navigasi & Minimize Button */}
        <div>
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-white/10">
            <Link
              to="/"
              onClick={onCloseMobile}
              className={`flex items-center gap-3 overflow-hidden ${
                isCollapsed ? "lg:justify-center w-full" : ""
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
                <IconCar className="w-5 h-5" />
              </div>
              {!isCollapsed && (
                <div className="truncate">
                  <span className="font-extrabold text-base tracking-tight text-[#1E293B] dark:text-[#F1F5F9] block leading-none">
                    Rental<span className="text-blue-500">Bali</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider uppercase mt-1 block">
                    Fast Booking
                  </span>
                </div>
              )}
            </Link>

            {/* Desktop Minimize Toggle Button */}
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? "Perluas Sidebar" : "Kecilkan Sidebar"}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <span className={`transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""}`}>
                <IconChevronLeft className="w-4 h-4" />
              </span>
            </button>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Items */}
          <nav className="p-3 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
            {/* GROUP 1: KATEGORI CEPAT */}
            <div className="space-y-1">
              {!isCollapsed ? (
                <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Kategori Cepat
                </div>
              ) : (
                <div className="h-2" />
              )}

              {[
                {
                  label: "Mobil Keluarga (MPV)",
                  shortLabel: "MPV",
                  slug: "mpv",
                  icon: IconUsers,
                  desc: "Avanza, Xenia, Innova",
                },
                {
                  label: "Mobil Mewah (SUV)",
                  shortLabel: "SUV",
                  slug: "suv",
                  icon: IconShield,
                  desc: "Fortuner, Pajero, CR-V",
                },
                {
                  label: "City Car Kompak",
                  shortLabel: "City Car",
                  slug: "city-car",
                  icon: IconZap,
                  desc: "Brio, Yaris, Agya",
                },
                {
                  label: "Motor Matic",
                  shortLabel: "Motor",
                  slug: "motor",
                  icon: IconMotorcycle,
                  desc: "NMAX, PCX, Scoopy",
                },
              ].map((item) => {
                const active = isCurrentCategory(item.slug);
                const ItemIcon = item.icon;
                return (
                  <Link
                    key={item.slug}
                    to={`/vehicles?category=${item.slug}`}
                    onClick={onCloseMobile}
                    title={isCollapsed ? item.label : undefined}
                    className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    } ${isCollapsed ? "justify-center" : ""}`}
                  >
                    <span className="shrink-0">
                      <ItemIcon className="w-4 h-4" />
                    </span>
                    {!isCollapsed && (
                      <div className="truncate">
                        <span className="block truncate">{item.label}</span>
                        <span
                          className={`text-[10px] block truncate ${
                            active
                              ? "text-blue-100 font-normal"
                              : "text-slate-400 dark:text-slate-500 font-normal"
                          }`}
                        >
                          {item.desc}
                        </span>
                      </div>
                    )}

                    {/* Tooltip on Collapsed Mode */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
                        {item.label}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* GROUP 2: FITUR PENGGUNA */}
            <div className="space-y-1">
              {!isCollapsed ? (
                <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Fitur Pengguna
                </div>
              ) : (
                <div className="h-2 border-t border-slate-100 dark:border-white/10" />
              )}

              {/* Status Booking Aktif */}
              <Link
                to={user ? "/rentals" : "/login"}
                onClick={onCloseMobile}
                title={isCollapsed ? "Status Booking Aktif" : undefined}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  location.pathname === "/rentals"
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                } ${isCollapsed ? "justify-center" : ""}`}
              >
                <span className="shrink-0">
                  <IconFileText className="w-4 h-4" />
                </span>
                {!isCollapsed && <span>Status Booking Aktif</span>}

                {isCollapsed && (
                  <div className="absolute left-full ml-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
                    Status Booking Aktif
                  </div>
                )}
              </Link>

              {/* Favorit / Wishlist */}
              <button
                type="button"
                onClick={handleOpenWishlist}
                title={isCollapsed ? "Wishlist Armada" : undefined}
                className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                  isCollapsed ? "justify-center" : "text-left"
                }`}
              >
                <span className="shrink-0">
                  <IconStar className="w-4 h-4" />
                </span>
                {!isCollapsed && <span>Favorit & Wishlist</span>}

                {isCollapsed && (
                  <div className="absolute left-full ml-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
                    Favorit & Wishlist
                  </div>
                )}
              </button>

              {/* Syarat & Ketentuan Sewa */}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                title={isCollapsed ? "Syarat & Ketentuan Sewa" : undefined}
                className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                  isCollapsed ? "justify-center" : "text-left"
                }`}
              >
                <span className="shrink-0">
                  <IconShield className="w-4 h-4" />
                </span>
                {!isCollapsed && <span>Syarat & Ketentuan</span>}

                {isCollapsed && (
                  <div className="absolute left-full ml-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
                    Syarat & Ketentuan Sewa
                  </div>
                )}
              </button>

              {/* Bantuan WhatsApp Admin */}
              <a
                href="https://wa.me/6281234567890?text=Halo%20RentalBali,%20saya%20ingin%20bertanya%20seputar%20sewa%20armada"
                target="_blank"
                rel="noopener noreferrer"
                title={isCollapsed ? "Hubungi WhatsApp Admin" : undefined}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition ${
                  isCollapsed ? "justify-center" : ""
                }`}
              >
                <span className="shrink-0">
                  <IconMessageCircle className="w-4 h-4" />
                </span>
                {!isCollapsed && <span>WhatsApp Support</span>}

                {isCollapsed && (
                  <div className="absolute left-full ml-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
                    Bantuan WhatsApp Admin
                  </div>
                )}
              </a>
            </div>
          </nav>
        </div>

        {/* Bottom Help Promo Card */}
        {!isCollapsed ? (
          <div className="p-3 m-3 rounded-xl bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/40 dark:to-slate-800/40 border border-blue-100 dark:border-white/10 text-xs">
            <span className="font-bold text-blue-900 dark:text-blue-300 block">
              DP Ringan 30%
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Kunci jadwal armada Anda hari ini tanpa harus bayar lunas di muka.
            </p>
          </div>
        ) : (
          <div className="p-2 text-center text-xs text-blue-500 font-bold">
            DP 30%
          </div>
        )}
      </aside>

      {/* Modal Syarat & Ketentuan */}
      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />

      {/* Toast Alert Wishlist */}
      {showWishlistAlert && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold animate-fade-in flex items-center gap-2">
          <IconBookmark className="w-4 h-4 text-amber-400" />
          <span>Buka katalog armada dan klik ikon bintang untuk menyimpan unit favorit Anda!</span>
        </div>
      )}
    </>
  );
}