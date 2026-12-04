import { useEffect, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { ThemeProvider } from "../context/ThemeContext";
import { getAdminDashboard } from "../services/dashboardService";
import AdminSidebar from "./AdminSidebar";
import AdminNavbar from "./AdminNavbar";
import { IconRefresh, IconShield } from "./AdminIcons";

const EMPTY_QUEUES = {
  pending_payments: 0,
  ready_handover: 0,
  cancellation_requested: 0,
  pending_refunds: 0,
  inspection_vehicles: 0,
};

function AdminLayoutInner() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [queues, setQueues] = useState(EMPTY_QUEUES);

  useEffect(() => {
    if (user?.role !== "admin") return;
    let active = true;
    getAdminDashboard()
      .then((data) => {
        if (!active || !data?.queues) return;
        setQueues({
          pending_payments: Number(data.queues.pending_payments ?? 0),
          ready_handover: Number(data.queues.ready_handover ?? 0),
          cancellation_requested: Number(data.queues.cancellation_requested ?? 0),
          pending_refunds: Number(data.queues.pending_refunds ?? 0),
          inspection_vehicles: Number(data.queues.inspection_vehicles ?? 0),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.role, location.pathname, location.search]);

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
        queues={queues}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Floating Top Navbar */}
        <AdminNavbar
          onToggleSidebar={() => setSidebarOpen(true)}
          queues={queues}
        />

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
