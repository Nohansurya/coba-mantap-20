import { Route, Routes, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import AdminLayout from "./components/AdminLayout";
import Cart from "./pages/Cart";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VehicleDetail from "./pages/VehicleDetail";
import Vehicles from "./pages/Vehicles";
import Rentals from "./pages/Rentals";
import RentalDetail from "./pages/RentalDetail";
import Profile from "./pages/Profile";
import AdminPayments from "./pages/AdminPayments";
import AdminVehicles from "./pages/AdminVehicles";
import AdminCategories from "./pages/AdminCategories";
import AdminRentals from "./pages/AdminRentals";
import AdminReturns from "./pages/AdminReturns";
import AdminCancellations from "./pages/AdminCancellations";

export default function App() {
  return (
    <Routes>
      {/* 1. Halaman Publik & Pelanggan (Customer Storefront Layout) */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/vehicles/:id" element={<VehicleDetail />} />

        {/* Keranjang Sewa & Checkout */}
        <Route path="/cart" element={<Cart />} />

        {/* Riwayat & Detail Invoice Sewa (Customer) */}
        <Route path="/rentals" element={<Rentals />} />
        <Route path="/rentals/:id" element={<RentalDetail />} />
        <Route path="/profile" element={<Profile />} />

        {/* Autentikasi Pengguna */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* 2. Panel Khusus Administrator (Standalone Sidebar Layout - Vuexy Style) */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="/admin/vehicles" replace />} />
        <Route path="vehicles" element={<AdminVehicles />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="rentals" element={<AdminRentals />} />
        <Route path="cancellations" element={<AdminCancellations />} />
        <Route path="returns" element={<AdminReturns />} />
      </Route>
    </Routes>
  );
}
