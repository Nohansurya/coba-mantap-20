import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import {
  createVehicle,
  deleteVehicle,
  getAdminVehicles,
  getCategories,
  updateVehicle,
} from "../services/vehicleService";
import { rupiah } from "../utils/format";

// Rekomendasi URL gambar cepat & berkualitas dari Unsplash
const SUGGESTED_IMAGES = [
  {
    label: "SUV Modern",
    url: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Mobil Keluarga (MPV)",
    url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "City Car Kompak",
    url: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Sedan Elegan",
    url: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Motor Matic / Skuter",
    url: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
  },
];

export default function AdminVehicles() {
  const { user, loading: authLoading } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Debounce search input agar tidak memicu query ke backend di setiap huruf
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Modal State (Create & Edit)
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category_id: "",
    license_plate: "",
    daily_rate: "",
    status: "available",
    image_url: "",
  });
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  // Modal Delete
  const [deletingVehicle, setDeletingVehicle] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Ambil kategori sekali saat admin terautentikasi
  useEffect(() => {
    if (user?.role === "admin") {
      getCategories()
        .then((data) => setCategories(data))
        .catch(() => {});
    }
  }, [user]);

  const fetchVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAdminVehicles({
        page,
        q: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
        sort: "newest",
      });
      setVehicles(res.data ?? []);
      setMeta(res);
    } catch (err) {
      setError(extractErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchVehicles();
    }
  }, [user, fetchVehicles]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 text-sm">
        Memverifikasi hak akses administrator...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-md mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900 space-y-3">
        <span className="text-3xl">🚫</span>
        <h2 className="text-lg font-bold">Akses Ditolak</h2>
        <p className="text-xs text-rose-700">
          Halaman ini khusus diperuntukkan bagi Administrator untuk mengelola armada rental.
        </p>
        <Link
          to="/"
          className="inline-block rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 transition"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const openCreateModal = () => {
    setModalMode("create");
    setSelectedVehicle(null);
    setFormData({
      name: "",
      category_id: categories[0]?.id ?? "",
      license_plate: "",
      daily_rate: "",
      status: "available",
      image_url: SUGGESTED_IMAGES[0].url,
    });
    setFormError(null);
  };

  const openEditModal = (vehicle) => {
    setModalMode("edit");
    setSelectedVehicle(vehicle);
    setFormData({
      name: vehicle.name,
      category_id: vehicle.category_id || vehicle.category?.id || "",
      license_plate: vehicle.license_plate,
      daily_rate: Math.round(Number(vehicle.daily_rate)),
      status: vehicle.status,
      image_url: vehicle.image_url || "",
    });
    setFormError(null);
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedVehicle(null);
    setFormError(null);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormBusy(true);
    setFormError(null);

    const payload = {
      ...formData,
      category_id: Number(formData.category_id),
      daily_rate: Number(formData.daily_rate),
    };

    try {
      if (modalMode === "create") {
        await createVehicle(payload);
        setActionSuccess(`Kendaraan "${formData.name}" berhasil ditambahkan!`);
      } else {
        await updateVehicle(selectedVehicle.id, payload);
        setActionSuccess(`Kendaraan "${formData.name}" berhasil diperbarui!`);
      }
      closeModal();
      await fetchVehicles();
    } catch (err) {
      setFormError(extractErrors(err));
    } finally {
      setFormBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingVehicle) return;
    setDeleteBusy(true);
    setDeleteError(null);

    try {
      await deleteVehicle(deletingVehicle.id);
      setActionSuccess(`Kendaraan "${deletingVehicle.name}" berhasil dihapus.`);
      setDeletingVehicle(null);
      await fetchVehicles();
    } catch (err) {
      setDeleteError(extractErrors(err).message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleQuickStatusChange = async (vehicle, newStatus) => {
    try {
      await updateVehicle(vehicle.id, {
        name: vehicle.name,
        category_id: vehicle.category_id || vehicle.category?.id,
        license_plate: vehicle.license_plate,
        daily_rate: Number(vehicle.daily_rate),
        status: newStatus,
        image_url: vehicle.image_url,
      });
      setActionSuccess(
        `Status ${vehicle.name} diubah menjadi "${newStatus}".`
      );
      await fetchVehicles();
    } catch (err) {
      alert(extractErrors(err).message);
    }
  };

  // Status badges
  const renderStatus = (status) => {
    switch (status) {
      case "available":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Tersedia
          </span>
        );
      case "rented":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Disewa
          </span>
        );
      case "maintenance":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Perawatan
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🚘</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              Manajemen Armada Rental
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Tambah armada baru, perbarui tarif & status, serta ganti foto kendaraan menggunakan tautan URL gambar.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-teal-800 transition"
          >
            <span>📁</span>
            <span>Kelola Kategori</span>
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition"
          >
            <span>+</span>
            <span>Tambah Kendaraan Baru</span>
          </button>
        </div>
      </div>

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

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Filter & Pencarian */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau plat nomor..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800"
          />
        </div>
        <div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:outline-2 focus:outline-teal-800"
          >
            <option value="">Semua Status</option>
            <option value="available">Tersedia</option>
            <option value="rented">Sedang Disewa</option>
            <option value="maintenance">Perawatan</option>
          </select>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>
            Total: <strong>{meta?.total ?? vehicles.length}</strong> Armada
          </span>
          {(search || categoryFilter || statusFilter) && (
            <button
              onClick={() => {
                setSearch("");
                setCategoryFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="font-semibold text-teal-800 hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
          <p className="mt-3 text-xs">Memuat daftar armada...</p>
        </div>
      )}

      {!loading && vehicles.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <span className="text-3xl">🚘</span>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Tidak ada armada ditemukan
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan armada baru atau sesuaikan kata kunci pencarian.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900"
          >
            + Tambah Kendaraan Baru
          </button>
        </div>
      )}

      {/* Tabel Armada */}
      {!loading && vehicles.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Foto & Nama Armada</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Plat Nomor</th>
                  <th className="px-5 py-3.5">Tarif Harian</th>
                  <th className="px-5 py-3.5">Status Unit</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-200">
                          {v.image_url ? (
                            <img
                              src={v.image_url}
                              alt={v.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              🚗
                            </div>
                          )}
                        </div>
                        <div>
                          <Link
                            to={`/vehicles/${v.id}`}
                            className="font-bold text-slate-900 hover:text-teal-800 hover:underline"
                          >
                            {v.name}
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            ID: #{v.id} • Rating:{" "}
                            {v.average_rating ? Number(v.average_rating).toFixed(1) : "5.0"} ★
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {v.category?.name ?? "Umum"}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="font-mono font-bold text-slate-800">
                        {v.license_plate}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 font-black text-teal-800 text-sm">
                      {rupiah(v.daily_rate)}
                      <span className="text-[10px] text-slate-400 font-normal"> / hari</span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {renderStatus(v.status)}
                        <select
                          value={v.status}
                          onChange={(e) => handleQuickStatusChange(v, e.target.value)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 focus:outline-teal-700"
                        >
                          <option value="available">Tersedia</option>
                          <option value="rented">Disewa</option>
                          <option value="maintenance">Perawatan</option>
                        </select>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                        >
                          ✏️ Edit & Foto
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingVehicle(v);
                            setDeleteError(null);
                          }}
                          className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition shadow-2xs"
                        >
                          🗑️ Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs">
              <span className="text-slate-500">
                Halaman {meta.current_page} dari {meta.last_page} ({meta.total} unit)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-slate-300 px-3 py-1 font-semibold text-slate-700 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                  disabled={page >= meta.last_page}
                  className="rounded-lg border border-slate-300 px-3 py-1 font-semibold text-slate-700 disabled:opacity-40"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH & EDIT KENDARAAN (DENGAN KONTROL IMG URL) */}
      {/* ========================================================================= */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {modalMode === "create"
                    ? "✨ Tambah Kendaraan Baru"
                    : `✏️ Edit Kendaraan: ${selectedVehicle?.name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Kelola spesifikasi, plat nomor, tarif, dan tautan gambar armada.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={formBusy}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-6 space-y-4 max-h-[82vh] overflow-y-auto text-xs"
            >
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">
                  <p className="font-bold">{formError.message}</p>
                  {formError.errors && (
                    <ul className="mt-1 list-inside list-disc text-[11px] text-rose-700">
                      {Object.values(formError.errors).flat().map((msg, i) => (
                        <li key={i}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Kendaraan <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Toyota Raize 1.0 Turbo"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori Armada <span className="text-red-600">*</span>
                  </label>
                  <select
                    required
                    value={formData.category_id}
                    onChange={(e) =>
                      setFormData({ ...formData, category_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                  >
                    <option value="">Pilih Kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Plat Nomor <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="DK 1234 XYZ"
                    value={formData.license_plate}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        license_plate: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold focus:outline-2 focus:outline-teal-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tarif / Hari (Rp) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={10000}
                    step={10000}
                    placeholder="350000"
                    value={formData.daily_rate}
                    onChange={(e) =>
                      setFormData({ ...formData, daily_rate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold focus:outline-2 focus:outline-teal-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Unit <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-2 focus:outline-teal-800"
                  >
                    <option value="available">Tersedia</option>
                    <option value="rented">Sedang Disewa</option>
                    <option value="maintenance">Perawatan</option>
                  </select>
                </div>
              </div>

              {/* URL Gambar Armada */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700">
                  Tautan URL Foto Kendaraan (Image URL) <span className="text-red-600">*</span>
                </label>
                <input
                  type="url"
                  required
                  maxLength={255}
                  placeholder="https://images.unsplash.com/photo-..."
                  value={formData.image_url}
                  onChange={(e) =>
                    setFormData({ ...formData, image_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono focus:outline-2 focus:outline-teal-800"
                />
                <p className="text-[11px] text-slate-400">
                  Masukkan tautan URL gambar web langsung (diawali http:// atau https://).
                </p>

                {/* Tombol Saran Foto Cepat */}
                <div>
                  <p className="text-[11px] font-bold text-slate-500 mb-1.5">
                    Pilihan Contoh Foto Web Cepat:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_IMAGES.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, image_url: s.url })
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-teal-800 hover:bg-teal-50 hover:border-teal-300 transition"
                      >
                        + {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Preview Foto */}
                <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold text-slate-600 mb-2">
                    Pratinjau Foto Langsung (Live Preview):
                  </p>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-slate-200 flex items-center justify-center">
                    {formData.image_url ? (
                      <img
                        src={formData.image_url}
                        alt="Preview Foto"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <span className="text-slate-400 text-xs">
                        Masukkan URL gambar untuk melihat pratinjau foto
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={formBusy}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formBusy}
                  className="rounded-xl bg-teal-800 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-900 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {formBusy ? (
                    <>
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>
                      {modalMode === "create" ? "Simpan Armada Baru" : "Perbarui Armada"}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL KONFIRMASI HAPUS KENDARAAN */}
      {/* ========================================================================= */}
      {deletingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Konfirmasi Hapus Armada
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus armada{" "}
              <strong>{deletingVehicle.name}</strong> (Plat:{" "}
              <span className="font-mono font-bold text-slate-800">
                {deletingVehicle.license_plate}
              </span>
              )? Tindakan ini tidak dapat dibatalkan.
            </p>

            {deleteError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingVehicle(null)}
                disabled={deleteBusy}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteBusy}
                className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {deleteBusy ? "Menghapus..." : "Ya, Hapus Armada"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
