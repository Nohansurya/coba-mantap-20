import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import CustomerSidebar from "./CustomerSidebar";
import Footer from "./Footer";

export default function Layout() {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("customer_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("customer_sidebar_collapsed", String(isCollapsed));
    } catch {}
  }, [isCollapsed]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1E293B] dark:text-[#F1F5F9] flex flex-col antialiased font-sans transition-colors duration-200">
      {/* Unified Full-Width Sticky Top Header */}
      <Navbar
        onToggleSidebar={handleToggleSidebar}
        isSidebarCollapsed={isCollapsed}
        isMobileSidebarOpen={isMobileOpen}
      />

      {/* Body Shell: Docked Sidebar + Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <CustomerSidebar
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
        />

        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
            isCollapsed ? "lg:pl-20" : "lg:pl-64"
          }`}
        >
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <Outlet />
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
}
