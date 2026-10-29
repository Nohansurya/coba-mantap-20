import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Cart from "./pages/Cart";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VehicleDetail from "./pages/VehicleDetail";
import Vehicles from "./pages/Vehicles";
import Rentals from "./pages/Rentals";
import RentalDetail from "./pages/RentalDetail";
import AdminPayments from "./pages/AdminPayments";
import AdminVehicles from "./pages/AdminVehicles";
import AdminCategories from "./pages/AdminCategories";
import AdminRentals from "./pages/AdminRentals";
import AdminReturns from "./pages/AdminReturns";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Halaman Utama & Katalog Armada */}
        <Route path="/" element={<Home />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/vehicles/:id" element={<VehicleDetail />} />

        {/* Keranjang Sewa & Checkout */}
        <Route path="/cart" element={<Cart />} />

        {/* Riwayat & Detail Invoice Sewa (Customer) */}
        <Route path="/rentals" element={<Rentals />} />
        <Route path="/rentals/:id" element={<RentalDetail />} />

        {/* Panel Khusus Administrator */}
        <Route path="/admin/rentals" element={<AdminRentals />} />
        <Route path="/admin/returns" element={<AdminReturns />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
        <Route path="/admin/vehicles" element={<AdminVehicles />} />
        <Route path="/admin/categories" element={<AdminCategories />} />

        {/* Autentikasi Pengguna */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
    </Routes>
  );
}
