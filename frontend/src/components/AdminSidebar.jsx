import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { SITE_CONFIG } from "../config/siteConfig";
import BrandLogo from "./BrandLogo";
import {
  IconDashboard,
  IconCar,
  IconCreditCard,
  IconKeyRound,
  IconRotateCcw,
  IconXCircle,
  IconChevronDown,
  IconChevronRight,
  IconX,
  IconLogout,
} from "./AdminIcons";

export default function AdminSidebar({ isOpen, onClose, queues = {} }) {
  const location = useLocation();
  const { logout } = useAuth();
  const [fleetExpanded, setFleetExpanded] = useState(true);

  const pendingPaymentsCount = Number(queues.pending_payments ?? 0);
  const readyHandoverCount = Number(queues.ready_handover ?? 0);
  const inspectionVehiclesCount = Number(queues.inspection_vehicles ?? 0);
  const cancellationBadgeCount =
    Number(queues.cancellation_requested ?? 0) + Number(queues.pending_refunds ?? 0);

  // Check active navigation routes
  const isDashboardActive =
    location.pathname === "/admin/vehicles" &&
    (location.search.includes("tab=overview") || !location.search.includes("tab="));

  const isUnitsActive =
    location.pathname === "/admin/vehicles" &&
    location.search.includes("tab=inventory");

  const isCategoriesActive =
    location.pathname === "/admin/categories" ||
    (location.pathname === "/admin/vehicles" && location.search.includes("tab=categories"));

  const isPaymentsActive = location.pathname === "/admin/payments";
  const isRentalsActive = location.pathname === "/admin/rentals";
  const isCancellationsActive = location.pathname === "/admin/cancellations";
  const isReturnsActive = location.pathname === "/admin/returns";

  const isFleetParentActive = isUnitsActive || isCategoriesActive;

  const activeGradientStyle = {
    background: "linear-gradient(118deg, #3B82F6, rgba(59, 130, 246, 0.75))",
    boxShadow: "0 0 10px 1px rgba(59, 130, 246, 0.45)",
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white dark:bg-[#1E293B] border-r border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between transition-all duration-300 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top: Brand Header */}
        <div>
          <div className="h-18 px-5 flex items-center justify-between border-b border-slate-100 dark:border-white/10">
            <Link
              to="/admin/vehicles?tab=overview"
              onClick={onClose}
              className="flex items-center gap-3 group"
            >
              <BrandLogo className="w-10 h-10 group-hover:scale-105 transition-transform" />
              <div>
                <span className="font-extrabold text-base tracking-tight text-[#1E293B] dark:text-[#F1F5F9] block leading-none">
                  {SITE_CONFIG.brandPrefix}
                  <span className="text-blue-500">{SITE_CONFIG.brandAccent}</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider uppercase mt-1 block">
                  Admin Control Center
                </span>
              </div>
            </Link>

            {/* Close button on mobile */}
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <IconX className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3.5 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
            {/* GROUP 1: MENU UTAMA */}
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Menu Utama
              </div>
              <Link
                to="/admin/vehicles?tab=overview"
                onClick={onClose}
                style={isDashboardActive ? activeGradientStyle : {}}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isDashboardActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </div>
              </Link>
            </div>

            {/* GROUP 2: MANAJEMEN ARMADA */}
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Manajemen Armada
              </div>

              {/* Collapsible Fleet Parent */}
              <div>
                <button
                  type="button"
                  onClick={() => setFleetExpanded(!fleetExpanded)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                    isFleetParentActive && !fleetExpanded
                      ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <IconCar className="w-4 h-4 shrink-0" />
                    <span>Armada Kendaraan</span>
                  </div>
                  {fleetExpanded ? (
                    <IconChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <IconChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>

                {/* Sub-menu Items */}
                {fleetExpanded && (
                  <div className="mt-1 ml-4 pl-3 border-l-2 border-slate-100 dark:border-white/10 space-y-1 animate-fade-in">
                    <Link
                      to="/admin/vehicles?tab=inventory"
                      onClick={onClose}
                      style={isUnitsActive ? activeGradientStyle : {}}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                        isUnitsActive
                          ? "text-white font-semibold"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isUnitsActive ? "bg-white" : "bg-slate-400"}`} />
                      <span>Unit Kendaraan</span>
                    </Link>

                    <Link
                      to="/admin/categories"
                      onClick={onClose}
                      style={isCategoriesActive ? activeGradientStyle : {}}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                        isCategoriesActive
                          ? "text-white font-semibold"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isCategoriesActive ? "bg-white" : "bg-slate-400"}`} />
                      <span>Kategori Kendaraan</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* GROUP 3: OPERASIONAL & TRANSAKSI */}
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Operasional &amp; Transaksi
              </div>

              {/* Verifikasi Pembayaran */}
              <Link
                to="/admin/payments"
                onClick={onClose}
                style={isPaymentsActive ? activeGradientStyle : {}}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isPaymentsActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconCreditCard className="w-4 h-4 shrink-0" />
                  <span>Verifikasi Pembayaran</span>
                </div>
                {pendingPaymentsCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isPaymentsActive
                        ? "bg-white text-blue-600"
                        : "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {pendingPaymentsCount}
                  </span>
                )}
              </Link>

              {/* Serah Terima Unit */}
              <Link
                to="/admin/rentals"
                onClick={onClose}
                style={isRentalsActive ? activeGradientStyle : {}}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isRentalsActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconKeyRound className="w-4 h-4 shrink-0" />
                  <span>Serah Terima Unit</span>
                </div>
                {readyHandoverCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isRentalsActive
                        ? "bg-white text-blue-600"
                        : "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400"
                    }`}
                  >
                    {readyHandoverCount}
                  </span>
                )}
              </Link>

              {/* Pengembalian & Denda */}
              <Link
                to="/admin/returns"
                onClick={onClose}
                style={isReturnsActive ? activeGradientStyle : {}}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isReturnsActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconRotateCcw className="w-4 h-4 shrink-0" />
                  <span>Pengembalian &amp; Denda</span>
                </div>
                {inspectionVehiclesCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isReturnsActive
                        ? "bg-white text-blue-600"
                        : "bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300"
                    }`}
                  >
                    {inspectionVehiclesCount}
                  </span>
                )}
              </Link>

              {/* Pembatalan & Refund */}
              <Link
                to="/admin/cancellations"
                onClick={onClose}
                style={isCancellationsActive ? activeGradientStyle : {}}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isCancellationsActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconXCircle className="w-4 h-4 shrink-0" />
                  <span>Pembatalan &amp; Refund</span>
                </div>
                {cancellationBadgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isCancellationsActive
                        ? "bg-white text-blue-600"
                        : "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {cancellationBadgeCount}
                  </span>
                )}
              </Link>
            </div>
          </nav>
        </div>

        {/* Bottom Section: Quick Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-white/10">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
          >
            <IconLogout className="w-4 h-4" />
            <span>Keluar Sesi Admin</span>
          </button>
        </div>
      </aside>
    </>
  );
}
