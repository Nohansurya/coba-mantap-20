import AdminVehicles from "./AdminVehicles";

/**
 * Halaman Kelola Kategori Kendaraan
 * Terintegrasi ke dalam portal Manajemen Armada & Inventaris (Tab Kategori)
 * untuk menghilangkan redundansi tampilan dan mencegah beban muat berulang.
 */
export default function AdminCategories() {
  return <AdminVehicles initialTab="categories" />;
}
