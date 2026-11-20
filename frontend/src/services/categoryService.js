import api from "./api";
import {
  getCachedCategories,
  invalidateCategoriesCache,
  invalidateVehiclesCache,
} from "./vehicleService";

function unwrap(res) {
  return res.data.data ?? res.data;
}

export function getCachedCategoriesList() {
  return getCachedCategories();
}

/**
 * Mengambil semua kategori beserta vehicles_count
 */
export async function getCategoriesList() {
  const res = await api.get("/categories");
  const data = unwrap(res);
  try {
    sessionStorage.setItem(
      "prognet_cache_categories_all",
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {}
  return data;
}

/**
 * Tambah kategori baru (Khusus Admin)
 */
export async function createCategory(data) {
  const res = await api.post("/admin/categories", data);
  invalidateCategoriesCache();
  invalidateVehiclesCache();
  return res.data;
}

/**
 * Update nama / deskripsi kategori (Khusus Admin)
 */
export async function updateCategory(id, data) {
  const res = await api.put(`/admin/categories/${id}`, data);
  invalidateCategoriesCache();
  invalidateVehiclesCache();
  return res.data;
}

/**
 * Hapus kategori (Khusus Admin - ditolak jika masih ada kendaraan bertaut)
 */
export async function deleteCategory(id) {
  const res = await api.delete(`/admin/categories/${id}`);
  invalidateCategoriesCache();
  invalidateVehiclesCache();
  return res.data;
}
