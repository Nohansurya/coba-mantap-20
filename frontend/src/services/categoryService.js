import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
}

/**
 * Mengambil semua kategori beserta vehicles_count
 */
export async function getCategoriesList() {
  const res = await api.get("/categories");
  return unwrap(res);
}

/**
 * Tambah kategori baru (Khusus Admin)
 */
export async function createCategory(data) {
  const res = await api.post("/admin/categories", data);
  return res.data;
}

/**
 * Update nama / deskripsi kategori (Khusus Admin)
 */
export async function updateCategory(id, data) {
  const res = await api.put(`/admin/categories/${id}`, data);
  return res.data;
}

/**
 * Hapus kategori (Khusus Admin - ditolak jika masih ada kendaraan bertaut)
 */
export async function deleteCategory(id) {
  const res = await api.delete(`/admin/categories/${id}`);
  return res.data;
}
