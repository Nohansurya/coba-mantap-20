import { useState, useEffect } from "react";
import { Outlet, Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { ThemeProvider } from "../context/ThemeContext";
import AdminSidebar from "./AdminSidebar";
import AdminNavbar from "./AdminNavbar";
import {
  prefetchAdminVehicleSummary,
  getCategories,
} from "../services/vehicleService";
import {
  prefetchAdminPayments,
  prefetchAdminRentals,
} from "../services/rentalService";
import {
  prefetchAdminReturns,
  prefetchAdminReturnStats,
} from "../services/returnService";
import { IconRefresh, IconShield } from "./AdminIcons";

function AdminLayoutInner() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Background idle warmup: setelah layout admin aktif, hangatkan data operasional secara bertahap
  useEffect(() => {
    if (!user || user.role !== "admin") return;

    const timer = setTimeout(() => {
      prefetchAdminVehicleSummary();
      getCategories();

      const t1 = setTimeout(() => {
        prefetchAdminPayments("pending", 1);
      }, 350);

      const t2 = setTimeout(() => {
        prefetchAdminRentals("approved", 1);
        prefetchAdminRentals("active", 1);
      }, 700);

      const t3 = setTimeout(() => {
        prefetchAdminReturns({ page: 1, per_page: 10 });
        prefetchAdminReturnStats();
      }, 1050);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }, 600);

    return () => clearTimeout(timer);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A]">
        <div className="text-center space-y-3">
          <IconRefresh className="w-10 h-10 animate-spin text-blue-500 mx-auto" />
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Memuat Sistem Administrasi...
          </p>
        </div>
      </div>
    );
  }

  // Proteksi hak akses: Hanya Administrator yang boleh mengakses layout ini
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] p-4">
        <div className="max-w-md w-full bg-white dark:bg-[#1E293B] p-8 rounded-xl border border-slate-200 dark:border-white/10 shadow-lg text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner">
            <IconShield className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">Akses Dibatasi</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Halaman ini khusus diperuntukkan bagi Administrator operasional rental. Anda tidak memiliki izin untuk mengakses area ini.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-md shadow-blue-500/20"
            >
              Kembali ke Beranda Publik
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1E293B] dark:text-[#F1F5F9] flex flex-col lg:flex-row antialiased font-sans transition-colors duration-200">
      {/* Left Collapsible Vuexy Sidebar */}
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Floating Top Navbar */}
        <AdminNavbar onToggleSidebar={() => setSidebarOpen(true)} />

        {/* Dynamic Route Content */}
        <main className="flex-1 px-4 sm:px-6 py-4 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <ThemeProvider>
      <AdminLayoutInner />
    </ThemeProvider>
  );
}
