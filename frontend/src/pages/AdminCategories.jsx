import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import {
  getCategoriesList,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";

export default function AdminCategories() {
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Search filter
  const [search, setSearch] = useState("");

  // Modal State (Create / Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Modal Konfirmasi Hapus
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCategoriesList();
      setCategories(data ?? []);
    } catch (err) {
      setError(extractErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchCategories();
    }
  }, [user, fetchCategories]);

  // Filter pencarian
  const filteredCategories = useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(q) ||
        cat.slug?.toLowerCase().includes(q) ||
        cat.description?.toLowerCase().includes(q)
    );
  }, [categories, search]);

  // Statistik ringkas
  const stats = useMemo(() => {
    const totalCats = categories.length;
    const totalVehicles = categories.reduce(
      (sum, cat) => sum + (Number(cat.vehicles_count) || 0),
      0
    );
    return { totalCats, totalVehicles };
  }, [categories]);

  // Auto-dismiss alert sukses
  useEffect(() => {
    if (actionSuccess) {
      const timer = setTimeout(() => setActionSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess]);

  // Buka modal tambah
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData({ name: "", description: "" });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Buka modal edit
  const handleOpenEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || "",
      description: category.description || "",
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Tutup modal form
  const handleCloseModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingCategory(null);
    setFormData({ name: "", description: "" });
    setFormErrors({});
  };

  // Submit form tambah / edit
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormErrors({});

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, formData);
        setActionSuccess(`Kategori "${formData.name}" berhasil diperbarui.`);
      } else {
        await createCategory(formData);
        setActionSuccess(`Kategori baru "${formData.name}" berhasil ditambahkan.`);
      }
      setIsModalOpen(false);
      await fetchCategories();
    } catch (err) {
      const errObj = extractErrors(err);
      if (errObj.fieldErrors && Object.keys(errObj.fieldErrors).length > 0) {
        setFormErrors(errObj.fieldErrors);
      } else {
        setFormErrors({ general: errObj.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Eksekusi hapus kategori
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteCategory(categoryToDelete.id);
      setActionSuccess(`Kategori "${categoryToDelete.name}" berhasil dihapus.`);
      setCategoryToDelete(null);
      await fetchCategories();
    } catch (err) {
      const errObj = extractErrors(err);
      setDeleteError(errObj.message || "Gagal menghapus kategori.");
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 text-sm">
        Memverifikasi hak akses administrator...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-2xl shadow-inner">
          🚫
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          Akses Dibatasi
        </h2>
        <p className="text-slate-600 text-sm mb-6">
          Halaman ini khusus untuk Administrator operasional rental. Akun Anda
          tidak memiliki izin untuk mengelola kategori kendaraan.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition shadow"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header Halaman Khusus Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📁</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              Manajemen Kategori Kendaraan
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Kontrol pengelompokan jenis armada rental (Mobil Keluarga, Sedan, SUV, EV, Motor Matic, dll.)
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-teal-800 transition"
          >
            <span>🚘</span>
            <span>Kelola Armada</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition"
          >
            <span>+</span>
            <span>Tambah Kategori Baru</span>
          </button>
        </div>
      </div>

      {/* Notifikasi Sukses */}
      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 flex items-center justify-between animate-fade-in">
          <span>✓ {actionSuccess}</span>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* Notifikasi Error Global */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
          <button
            onClick={fetchCategories}
            className="text-xs font-bold underline hover:no-underline text-rose-900"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Metrik Statistik Mini */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center text-xl font-bold">
            📁
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Total Kategori
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.totalCats}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center text-xl font-bold">
            🚘
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Total Armada Terafiliasi
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.totalVehicles} unit
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4 sm:col-span-2 lg:col-span-1">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold">
            🛡️
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Proteksi Integritas
            </p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Kategori yang memiliki unit armada otomatis dilindungi dari penghapusan tidak sengaja.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau deskripsi kategori..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium self-end sm:self-center">
          Menampilkan <span className="font-bold text-slate-800">{filteredCategories.length}</span> dari {categories.length} kategori
        </div>
      </div>

      {/* Tabel Data Kategori */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400 text-sm">
            <div className="inline-block animate-spin text-2xl mb-2">⏳</div>
            <p>Memuat daftar kategori kendaraan...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <span className="text-3xl block mb-2">📂</span>
            <p className="font-semibold text-slate-800 text-base">
              Tidak ada kategori ditemukan
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : "Belum ada kategori yang terdaftar. Klik tombol Tambah Kategori Baru di atas."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-xs uppercase font-bold text-slate-500 tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4 w-16">
                    #ID
                  </th>
                  <th scope="col" className="px-6 py-4">
                    Nama & Slug Kategori
                  </th>
                  <th scope="col" className="px-6 py-4">
                    Deskripsi
                  </th>
                  <th scope="col" className="px-6 py-4 text-center">
                    Armada Terkait
                  </th>
                  <th scope="col" className="px-6 py-4 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => {
                  const vehiclesCount = Number(cat.vehicles_count) || 0;
                  const isProtected = vehiclesCount > 0;

                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-50/60 transition group"
                    >
                      <td className="px-6 py-4 text-xs font-mono text-slate-400">
                        #{cat.id}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900 group-hover:text-teal-700 transition">
                          {cat.name}
                        </div>
                        <div className="inline-block mt-1 font-mono text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                          slug: {cat.slug}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-xs max-w-md">
                        {cat.description || (
                          <span className="italic text-slate-400">
                            Tidak ada deskripsi
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link
                          to={`/admin/vehicles?category=${cat.slug}`}
                          title="Klik untuk menyaring armada dalam kategori ini"
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition shadow-2xs ${
                            vehiclesCount > 0
                              ? "bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          <span>🚘</span>
                          <span>{vehiclesCount} Unit</span>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cat)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-teal-700 transition shadow-2xs"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setCategoryToDelete(cat);
                            }}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition shadow-2xs ${
                              isProtected
                                ? "bg-slate-50 text-slate-400 border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                                : "bg-white text-rose-600 border-rose-200 hover:bg-rose-50"
                            }`}
                          >
                            🗑️ Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: Tambah / Edit Kategori */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-scale-up">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>{editingCategory ? "✏️" : "📁"}</span>
                <span>
                  {editingCategory ? "Edit Kategori Kendaraan" : "Tambah Kategori Baru"}
                </span>
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={submitting}
                className="text-slate-400 hover:text-slate-600 p-1 text-base transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="mt-5 space-y-4">
              {formErrors.general && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                  {formErrors.general}
                </div>
              )}

              {/* Nama Kategori */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nama Kategori <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Contoh: Electric Vehicle (EV), Mobil Mewah, City Car"
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white transition ${
                    formErrors.name
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-teal-500"
                  }`}
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formErrors.name[0]}
                  </p>
                )}
                {formData.name.trim() && (
                  <p className="mt-1.5 text-[11px] text-slate-400 font-mono">
                    Slug URL otomatis:{" "}
                    <span className="text-teal-700 font-semibold">
                      {formData.name
                        .toLowerCase()
                        .trim()
                        .replace(/[^\w\s-]/g, "")
                        .replace(/[\s_-]+/g, "-")}
                    </span>
                  </p>
                )}
              </div>

              {/* Deskripsi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Deskripsi Kategori (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Penjelasan ringkas mengenai jenis armada pada kategori ini..."
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white transition ${
                    formErrors.description
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-teal-500"
                  }`}
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formErrors.description[0]}
                  </p>
                )}
              </div>

              {/* Tombol Aksi */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 disabled:opacity-50 rounded-xl shadow-sm transition flex items-center gap-1.5"
                >
                  {submitting && <span className="animate-spin text-xs">⏳</span>}
                  <span>
                    {editingCategory ? "Simpan Perubahan" : "Buat Kategori"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Hapus Kategori */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-scale-up">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mx-auto mb-4">
              🗑️
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-1">
              Hapus Kategori Kendaraan?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-4 leading-relaxed">
              Anda akan menghapus kategori{" "}
              <span className="font-bold text-slate-800">
                "{categoryToDelete.name}"
              </span>
              .
            </p>

            {/* Proteksi jika ada armada */}
            {Number(categoryToDelete.vehicles_count) > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs mb-4 flex items-start gap-2">
                <span className="text-base leading-none">⚠️</span>
                <div>
                  <strong className="block font-semibold">
                    Kategori Sedang Digunakan!
                  </strong>
                  Kategori ini memiliki{" "}
                  <strong>{categoryToDelete.vehicles_count} unit armada</strong>.
                  Sistem melarang penghapusan kategori aktif demi integritas data
                  katalog. Silakan ubah kategori armada terkait terlebih dahulu.
                </div>
              </div>
            )}

            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium mb-4">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                disabled={deleting}
                className="w-full px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Tutup
              </button>
              {Number(categoryToDelete.vehicles_count) === 0 && (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="w-full px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 rounded-xl shadow-sm transition flex items-center justify-center gap-1.5"
                >
                  {deleting && <span className="animate-spin text-xs">⏳</span>}
                  <span>Hapus Sekarang</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
