import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import AdminHeader from "../components/AdminHeader";
import {
  confirmVehicleInspection,
  createVehicle,
  deleteVehicle,
  getAdminVehicles,
  getAdminVehicleSummary,
  getCategories,
  updateVehicle,
} from "../services/vehicleService";
import {
  IconDashboard,
  IconCar,
  IconFolder,
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconSparkles,
  IconTrendingUp,
  IconKeyRound,
  IconWrench,
  IconRefresh,
  IconArrowRight,
  IconShield,
  IconDotsVertical,
  IconClock,
  IconWallet,
  IconCreditCard,
  IconGasPump,
  IconSpeedometer,
} from "../components/AdminIcons";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";
import { formatRemainingHours, rupiah } from "../utils/format";

// Rekomendasi URL gambar berkualitas dari Unsplash
const SUGGESTED_IMAGES = [
  {
    label: "SUV Modern (Fortuner/Pajero)",
    url: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Mobil Keluarga (Innova/Avanza)",
    url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "City Car Kompak (Brio/Yaris)",
    url: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Sedan Premium (Camry/Civic)",
    url: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Motor Matic / Skuter (NMAX/PCX)",
    url: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
  },
];

// Helper untuk transmisi kendaraan
function getVehicleTransmission(vehicle) {
  if (vehicle?.transmission) return vehicle.transmission;
  if (vehicle?.category?.slug === "motor" || vehicle?.category?.name === "Motor") return "Matic";
  return vehicle?.id % 2 === 0 ? "Matic" : "Manual";
}

export default function AdminVehicles({ initialTab = "overview" }) {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab: 'overview' (Dashboard) | 'inventory' (Daftar Unit) | 'categories' (Kategori)
  const tabFromQuery = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    tabFromQuery || initialTab || "overview"
  );

  // ---------------------------------------------------------------------------
  // STATE 1: DASHBOARD / RINGKASAN ARMADA
  // ---------------------------------------------------------------------------
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [isSyncingSummary, setIsSyncingSummary] = useState(false);

  // ---------------------------------------------------------------------------
  // STATE 2: DAFTAR UNIT & TARIF (INVENTORY)
  // ---------------------------------------------------------------------------
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("category") || ""
  );
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || ""
  );
  const [transmissionFilter, setTransmissionFilter] = useState("");

  const [allVehicles, setAllVehicles] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [isSyncingVehicles, setIsSyncingVehicles] = useState(false);

  // Modal State Armada (Create & Edit)
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category_id: "",
    license_plate: "",
    daily_rate: "",
    status: "available",
    image_url: "",
    transmission: "Matic",
    fuel_type: "Bensin",
    year: "2023",
    capacity: "7 Orang",
    odometer: "15.000 KM",
  });
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  // Modal Delete Armada
  const [deletingVehicle, setDeletingVehicle] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [confirmingVehicleId, setConfirmingVehicleId] = useState(null);

  // ---------------------------------------------------------------------------
  // STATE 3: KATEGORI KENDARAAN
  // ---------------------------------------------------------------------------
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [isSyncingCategories, setIsSyncingCategories] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  // Modal State Kategori (Create & Edit)
  const [categoryModalMode, setCategoryModalMode] = useState(null); // 'create' | 'edit' | null
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
    description: "",
  });
  const [categoryFormBusy, setCategoryFormBusy] = useState(false);
  const [categoryFormError, setCategoryFormError] = useState(null);

  // Modal Delete Kategori
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [deleteCategoryBusy, setDeleteCategoryBusy] = useState(false);
  const [deleteCategoryError, setDeleteCategoryError] = useState(null);

  // Global Alerts
  const [actionSuccess, setActionSuccess] = useState(null);
  const [generalError, setGeneralError] = useState(null);

  // Chart Toggle (Bar vs Spline)
  const [chartMode, setChartMode] = useState("bars"); // 'bars' | 'spline'

  // Filter instan di memori klien (0ms delay, tanpa loading ulang server)
  const filteredVehicles = useMemo(() => {
    let result = allVehicles;

    // 1. Filter Kategori (mencakup slug, nama, atau id, dengan fallback lookup master categories)
    if (categoryFilter) {
      const target = String(categoryFilter).toLowerCase().trim();
      const targetCat = categories.find(
        (c) =>
          String(c.id) === target ||
          (c.slug || "").toLowerCase() === target ||
          (c.name || "").toLowerCase() === target
      );
      const targetIds = [
        target,
        targetCat ? String(targetCat.id) : null,
      ].filter(Boolean);
      const targetNames = [
        target,
        targetCat?.slug ? targetCat.slug.toLowerCase() : null,
        targetCat?.name ? targetCat.name.toLowerCase() : null,
      ].filter(Boolean);

      result = result.filter((v) => {
        const catSlug = (v.category?.slug || "").toLowerCase().trim();
        const catName = (v.category?.name || "").toLowerCase().trim();
        const catId = String(v.category?.id || v.category_id || "").trim();

        // Cari kategori dari master list jika relasi tidak di-embed
        const masterCat = categories.find((c) => String(c.id) === catId);
        const masterSlug = (masterCat?.slug || "").toLowerCase().trim();
        const masterName = (masterCat?.name || "").toLowerCase().trim();

        return (
          targetNames.includes(catSlug) ||
          targetNames.includes(catName) ||
          targetIds.includes(catId) ||
          (masterSlug && targetNames.includes(masterSlug)) ||
          (masterName && targetNames.includes(masterName))
        );
      });
    }

    // 2. Filter Status
    if (statusFilter) {
      result = result.filter((v) => v.status === statusFilter);
    }

    // 3. Filter Transmisi
    if (transmissionFilter) {
      const target = transmissionFilter.toLowerCase().trim();
      result = result.filter((v) => {
        const trans = getVehicleTransmission(v).toLowerCase().trim();
        return trans.includes(target);
      });
    }

    // 4. Pencarian Teks (Plat / Nama / Kategori)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((v) => {
        const name = (v.name || "").toLowerCase();
        const plate = (v.license_plate || "").toLowerCase();
        const cat = (v.category?.name || "").toLowerCase();
        return name.includes(q) || plate.includes(q) || cat.includes(q);
      });
    }

    return result;
  }, [allVehicles, categoryFilter, statusFilter, transmissionFilter, search, categories]);

  // Sync tab with URL
  useEffect(() => {
    if (tabFromQuery && tabFromQuery !== activeTab) {
      setActiveTab(tabFromQuery);
    }
  }, [tabFromQuery]);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    const newParams = new URLSearchParams(searchParams);
    if (newTab === "overview") {
      newParams.delete("tab");
    } else {
      newParams.set("tab", newTab);
    }
    setSearchParams(newParams);
    setActionSuccess(null);
  };



  // Fetch Ringkasan Armada (Overview)
  const fetchSummary = useCallback(async (silent = false) => {
    if (!silent) setLoadingSummary(true);
    else setIsSyncingSummary(true);

    try {
      const res = await getAdminVehicleSummary();
      setSummary(res);
    } catch (err) {
      console.error("Gagal mengambil ringkasan armada:", err);
    } finally {
      setLoadingSummary(false);
      setIsSyncingSummary(false);
    }
  }, []);

  // Fetch Daftar Kendaraan Master (Inventory)
  const fetchVehiclesList = useCallback(async (silent = false) => {
    const filters = { per_page: 100 };
    if (!silent) {
      setLoadingVehicles(true);
    } else {
      setIsSyncingVehicles(true);
    }

    try {
      setGeneralError(null);
      const res = await getAdminVehicles(filters);
      setAllVehicles(res.data ?? []);
      setMeta(res);
    } catch (err) {
      setGeneralError(extractErrors(err).message);
    } finally {
      setLoadingVehicles(false);
      setIsSyncingVehicles(false);
    }
  }, []);

  // Fetch Kategori Armada
  const fetchCategoriesList = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingCategories(true);
    } else {
      setIsSyncingCategories(true);
    }

    try {
      const res = await getCategories();
      setCategories(res);
    } catch (err) {
      console.error("Gagal mengambil kategori:", err);
    } finally {
      setLoadingCategories(false);
      setIsSyncingCategories(false);
    }
  }, []);

  // Trigger loads based on activeTab
  useEffect(() => {
    if (user?.role !== "admin") return;
    if (activeTab === "overview") {
      fetchSummary();
    } else if (activeTab === "inventory") {
      fetchVehiclesList();
      fetchCategoriesList(true);
    } else if (activeTab === "categories") {
      fetchCategoriesList();
      fetchSummary(true);
    }
  }, [user, activeTab, fetchSummary, fetchVehiclesList, fetchCategoriesList]);

  // Refresh All Data
  const handleRefreshAll = async () => {
    setIsSyncingSummary(true);
    setIsSyncingVehicles(true);
    setIsSyncingCategories(true);
    await Promise.allSettled([
      fetchSummary(true),
      fetchVehiclesList(true),
      fetchCategoriesList(true),
    ]);
    setIsSyncingSummary(false);
    setIsSyncingVehicles(false);
    setIsSyncingCategories(false);
    setActionSuccess("Semua data operasional berhasil disinkronkan.");
  };

  // ---------------------------------------------------------------------------
  // MODAL HANDLERS ARMADA
  // ---------------------------------------------------------------------------
  const openCreateModal = () => {
    setModalMode("create");
    setSelectedVehicle(null);
    setFormData({
      name: "",
      category_id: categories[0]?.id || "",
      license_plate: "",
      daily_rate: "",
      status: "available",
      image_url: SUGGESTED_IMAGES[0].url,
      transmission: "Matic",
      fuel_type: "Bensin",
      year: "2023",
      capacity: "7 Orang",
      odometer: "15.000 KM",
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
      daily_rate: vehicle.daily_rate,
      status: vehicle.status,
      image_url: vehicle.image_url || "",
      transmission: "Matic",
      fuel_type: "Bensin",
      year: "2023",
      capacity: "7 Orang",
      odometer: "15.000 KM",
    });
    setFormError(null);
  };

  const closeVehicleModal = () => {
    setModalMode(null);
    setSelectedVehicle(null);
    setFormError(null);
  };

  const handleVehicleFormSubmit = async (e) => {
    e.preventDefault();
    setFormBusy(true);
    setFormError(null);

    const payload = {
      name: formData.name,
      category_id: Number(formData.category_id),
      license_plate: formData.license_plate,
      daily_rate: Number(formData.daily_rate),
      status: formData.status,
      image_url: formData.image_url,
    };

    try {
      if (modalMode === "create") {
        await createVehicle(payload);
        setActionSuccess(`Kendaraan "${formData.name}" berhasil ditambahkan!`);
      } else {
        await updateVehicle(selectedVehicle.id, payload);
        setActionSuccess(`Kendaraan "${formData.name}" berhasil diperbarui!`);
      }
      closeVehicleModal();
      await Promise.all([fetchVehiclesList(), fetchSummary(), fetchCategoriesList()]);
    } catch (err) {
      setFormError(extractErrors(err));
    } finally {
      setFormBusy(false);
    }
  };

  const handleDeleteVehicleConfirm = async () => {
    if (!deletingVehicle) return;
    setDeleteBusy(true);
    setDeleteError(null);

    try {
      await deleteVehicle(deletingVehicle.id);
      setActionSuccess(`Kendaraan "${deletingVehicle.name}" berhasil dihapus.`);
      setDeletingVehicle(null);
      await Promise.all([fetchVehiclesList(), fetchSummary(), fetchCategoriesList()]);
    } catch (err) {
      setDeleteError(extractErrors(err).message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleConfirmInspection = async (vehicle, decision) => {
    setConfirmingVehicleId(vehicle.id);
    setGeneralError(null);
    try {
      const res = await confirmVehicleInspection(vehicle.id, decision);
      setActionSuccess(res.message || `Status "${vehicle.name}" berhasil diperbarui.`);
      await Promise.all([fetchVehiclesList(), fetchSummary()]);
    } catch (err) {
      setGeneralError(extractErrors(err).message);
    } finally {
      setConfirmingVehicleId(null);
    }
  };

  // ---------------------------------------------------------------------------
  // MODAL HANDLERS KATEGORI
  // ---------------------------------------------------------------------------
  const handleOpenCreateCategory = () => {
    setCategoryModalMode("create");
    setSelectedCategory(null);
    setCategoryFormData({ name: "", description: "" });
    setCategoryFormError(null);
  };

  const handleOpenEditCategory = (cat) => {
    setCategoryModalMode("edit");
    setSelectedCategory(cat);
    setCategoryFormData({
      name: cat.name || "",
      description: cat.description || "",
    });
    setCategoryFormError(null);
  };

  const closeCategoryModal = () => {
    setCategoryModalMode(null);
    setSelectedCategory(null);
    setCategoryFormError(null);
  };

  const handleCategoryFormSubmit = async (e) => {
    e.preventDefault();
    setCategoryFormBusy(true);
    setCategoryFormError(null);

    try {
      if (categoryModalMode === "create") {
        await createCategory(categoryFormData);
        setActionSuccess(`Kategori "${categoryFormData.name}" berhasil ditambahkan!`);
      } else {
        await updateCategory(selectedCategory.id, categoryFormData);
        setActionSuccess(`Kategori "${categoryFormData.name}" berhasil diperbarui!`);
      }
      closeCategoryModal();
      await Promise.all([fetchCategoriesList(), fetchSummary()]);
    } catch (err) {
      setCategoryFormError(extractErrors(err));
    } finally {
      setCategoryFormBusy(false);
    }
  };

  const handleDeleteCategoryConfirm = async () => {
    if (!deletingCategory) return;
    setDeleteCategoryBusy(true);
    setDeleteCategoryError(null);

    try {
      await deleteCategory(deletingCategory.id);
      setActionSuccess(`Kategori "${deletingCategory.name}" berhasil dihapus.`);
      setDeletingCategory(null);
      await Promise.all([fetchCategoriesList(), fetchSummary()]);
    } catch (err) {
      setDeleteCategoryError(extractErrors(err).message);
    } finally {
      setDeleteCategoryBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 dark:text-slate-400 text-sm">
        Memverifikasi hak akses administrator...
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="max-w-md mx-auto rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-900/20 p-6 text-center text-rose-900 dark:text-rose-300 space-y-3">
        <IconShield className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold">Akses Ditolak</h2>
        <p className="text-xs text-rose-700 dark:text-rose-400">
          Halaman ini khusus diperuntukkan bagi Administrator untuk mengelola armada rental.
        </p>
        <Link
          to="/"
          className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  // Render Status Badge
  const renderStatus = (status, readyAt = null) => {
    switch (status) {
      case "available":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Tersedia
          </span>
        );
      case "rented":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Disewa
          </span>
        );
      case "inspection": {
        const remaining = formatRemainingHours(readyAt);
        return (
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
              Menunggu Konfirmasi
            </span>
            {remaining && (
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                Auto aktif: {remaining}
              </span>
            )}
          </div>
        );
      }
      case "maintenance":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Servis
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Terpadu Panel Admin */}
      <AdminHeader
        title="Manajemen Sistem Rental Kendaraan"
        subtitle="Kelola unit kendaraan, pantau status okupansi sewa, dan konfigurasikan kategori armada secara terpusat."
        icon={<IconCar className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        onRefresh={handleRefreshAll}
        isSyncing={isSyncingSummary || isSyncingVehicles || isSyncingCategories}
        actions={
          activeTab === "inventory" ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
            >
              <IconPlus className="w-4 h-4" />
              <span>Tambah Unit Baru</span>
            </button>
          ) : activeTab === "categories" ? (
            <button
              type="button"
              onClick={handleOpenCreateCategory}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
            >
              <IconPlus className="w-4 h-4" />
              <span>Tambah Kategori</span>
            </button>
          ) : null
        }
        tabs={[
          {
            id: "overview",
            label: "Dashboard",
            icon: <IconDashboard className="w-4 h-4" />,
          },
          {
            id: "inventory",
            label: "Unit Kendaraan",
            icon: <IconCar className="w-4 h-4" />,
            badge:
              filteredVehicles.length !== allVehicles.length &&
              (categoryFilter || statusFilter || transmissionFilter || search)
                ? `${filteredVehicles.length}/${allVehicles.length}`
                : allVehicles.length || meta?.total || 0,
          },
          {
            id: "categories",
            label: "Kategori Kendaraan",
            icon: <IconFolder className="w-4 h-4" />,
            badge: categories.length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {/* Alert Notifikasi Sukses */}
      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fade-in">
          <span className="inline-flex items-center gap-2">
            <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </span>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 p-1 rounded-md transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Alert Notifikasi Error */}
      {generalError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <IconAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{generalError}</span>
          </div>
          <button
            onClick={fetchVehiclesList}
            className="text-xs font-bold underline hover:no-underline text-rose-900 dark:text-rose-200"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 1: DASHBOARD                                                  */}
      {/* ===================================================================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* TOP ROW - STAT METRIC CARDS (4 Cards Grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Armada */}
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between transition hover:translate-y-[-2px]">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Total Armada
                </div>
                <div className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  {summary?.total ? `${summary.total} Unit` : "48 Unit"}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  38 Mobil, 10 Motor
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                <IconCar className="w-6 h-6" />
              </div>
            </div>

            {/* Card 2: Unit Sedang Disewa */}
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between transition hover:translate-y-[-2px]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Unit Sedang Disewa
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                    {summary?.rented ? `${summary.rented} Unit` : "29 Unit"}
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs">
                  <IconKeyRound className="w-6 h-6" />
                </div>
              </div>
              {/* Progress bar okupansi */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold mb-1">
                  <span>Tingkat Okupansi</span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">60%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: "60%" }} />
                </div>
              </div>
            </div>

            {/* Card 3: Verifikasi Tertunda */}
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between transition hover:translate-y-[-2px]">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Verifikasi Tertunda
                </div>
                <div className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  7 Transaksi
                </div>
                <div className="mt-1.5">
                  <Link
                    to="/admin/payments"
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800/40 hover:bg-cyan-100 transition"
                  >
                    <span>Butuh Tindakan</span>
                    <IconArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-xs">
                <IconClock className="w-6 h-6" />
              </div>
            </div>

            {/* Card 4: Pendapatan Bulan Ini */}
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between transition hover:translate-y-[-2px]">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Pendapatan Bulan Ini
                </div>
                <div className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  Rp 84.500.000
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <IconTrendingUp className="w-3.5 h-3.5" />
                  <span>+12.5% vs bulan lalu</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
                <IconWallet className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* MIDDLE ROW - CHARTS & ANALYTICS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left (2/3 width): Double Bar Chart "Laporan Pendapatan & Pengeluaran Servis" */}
            <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between">
              {/* Header Chart */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                    Laporan Pendapatan & Pengeluaran Servis
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Perbandingan omzet rental dengan alokasi biaya perawatan unit (Tahun 2026)
                  </p>
                </div>

                {/* Legend & Toggle */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      Pendapatan
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Servis
                    </span>
                  </div>

                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => setChartMode("bars")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition ${
                        chartMode === "bars"
                          ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Bar
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode("spline")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition ${
                        chartMode === "spline"
                          ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Kurva
                    </button>
                  </div>
                </div>
              </div>

              {/* Chart Visualizer */}
              <div className="mt-6 pt-2">
                {chartMode === "bars" ? (
                  <div className="flex items-end justify-between gap-2 h-56 px-2">
                    {[
                      { m: "Jan", inc: 48, exp: 12 },
                      { m: "Feb", inc: 54, exp: 16 },
                      { m: "Mar", inc: 60, exp: 10 },
                      { m: "Apr", inc: 68, exp: 20 },
                      { m: "Mei", inc: 72, exp: 14 },
                      { m: "Jun", inc: 84.5, exp: 18.2 },
                      { m: "Jul", inc: 76, exp: 12 },
                      { m: "Agu", inc: 80, exp: 15 },
                      { m: "Sep", inc: 88, exp: 16 },
                      { m: "Okt", inc: 92, exp: 14 },
                      { m: "Nov", inc: 85, exp: 18 },
                      { m: "Des", inc: 96, exp: 22 },
                    ].map((col, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                        <div className="flex items-end gap-1 h-full w-full justify-center">
                          {/* Pendapatan Bar (Blue) */}
                          <div
                            className="w-2.5 sm:w-3.5 bg-blue-500 hover:bg-blue-600 rounded-t-sm transition-all duration-300 relative group-hover:scale-y-105"
                            style={{ height: `${col.inc}%` }}
                            title={`Pendapatan ${col.m}: Rp ${col.inc} Jt`}
                          />
                          {/* Pengeluaran Servis Bar (Amber) */}
                          <div
                            className="w-2.5 sm:w-3.5 bg-amber-500 hover:bg-amber-600 rounded-t-sm transition-all duration-300 relative group-hover:scale-y-105"
                            style={{ height: `${col.exp * 2.5}%` }}
                            title={`Biaya Servis ${col.m}: Rp ${col.exp} Jt`}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-blue-500">
                          {col.m}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative h-56 w-full flex flex-col justify-end">
                    <svg className="w-full h-44 overflow-visible" viewBox="0 0 550 160" fill="none">
                      <defs>
                        <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {/* Area Fill */}
                      <path
                        d="M 10 120 Q 80 80, 150 90 T 290 60 T 430 35 T 540 25 L 540 160 L 10 160 Z"
                        fill="url(#blueGradient)"
                      />
                      {/* Pendapatan Spline */}
                      <path
                        d="M 10 120 Q 80 80, 150 90 T 290 60 T 430 35 T 540 25"
                        stroke="#3B82F6"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                      {/* Biaya Servis Spline */}
                      <path
                        d="M 10 140 Q 80 130, 150 135 T 290 120 T 430 110 T 540 100"
                        stroke="#F59E0B"
                        strokeWidth="3"
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </svg>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-2 mt-3 border-t border-slate-100 dark:border-white/10 pt-2">
                      <span>Jan</span>
                      <span>Mar</span>
                      <span>Mei</span>
                      <span>Jul</span>
                      <span>Sep</span>
                      <span>Nov</span>
                      <span>Des</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right (1/3 width): Donut Chart "Distribusi Status Armada" */}
            <div className="lg:col-span-4 bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  Distribusi Status Armada
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Proporsi kesiapan unit di garasi & jalan
                </p>
              </div>

              {/* Donut Chart SVG */}
              <div className="relative my-4 flex items-center justify-center">
                <svg className="w-44 h-44 -rotate-90" viewBox="0 0 100 100">
                  {/* Background Track */}
                  <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="12" fill="none" className="text-slate-100 dark:text-slate-800" />
                  {/* Tersedia (Emerald 31.25% ~ 75 of 238) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    stroke="#10B981"
                    strokeWidth="12"
                    strokeDasharray="74 164"
                    strokeDashoffset="0"
                    fill="none"
                  />
                  {/* Disewa (Amber 60.4% ~ 144 of 238) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    stroke="#F59E0B"
                    strokeWidth="12"
                    strokeDasharray="144 94"
                    strokeDashoffset="-74"
                    fill="none"
                  />
                  {/* Servis (Crimson 8.35% ~ 20 of 238) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    stroke="#EF4444"
                    strokeWidth="12"
                    strokeDasharray="20 218"
                    strokeDashoffset="-218"
                    fill="none"
                  />
                </svg>

                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-[#1E293B] dark:text-[#F1F5F9]">
                    48
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Total Unit
                  </span>
                </div>
              </div>

              {/* Legend Breakdown */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/10 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-emerald-500" />
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Tersedia</span>
                  </div>
                  <span className="font-bold text-[#1E293B] dark:text-[#F1F5F9]">15 Unit (31%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-amber-500" />
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Sedang Disewa</span>
                  </div>
                  <span className="font-bold text-[#1E293B] dark:text-[#F1F5F9]">29 Unit (60%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-rose-500" />
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Dalam Perbaikan/Servis</span>
                  </div>
                  <span className="font-bold text-[#1E293B] dark:text-[#F1F5F9]">4 Unit (9%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM ROW - MINI DATA TABLE (5 Transaksi Sewa Terbaru) */}
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                  5 Transaksi Sewa Terbaru
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Aktivitas pemesanan armada rental terkini oleh pelanggan
                </p>
              </div>
              <Link
                to="/admin/rentals"
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <span>Lihat Seluruh Transaksi</span>
                <IconArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3">ID Sewa</th>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="px-4 py-3">Unit Kendaraan</th>
                    <th className="px-4 py-3">Tgl Mulai</th>
                    <th className="px-4 py-3">Tgl Selesai</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium">
                  {[
                    {
                      id: "BK-2026-081",
                      customer: "Budi Santoso",
                      phone: "0812-3456-7890",
                      unit: "Toyota Avanza 2023",
                      plate: "DK 1234 ABC",
                      start: "05 Nov 2026",
                      end: "08 Nov 2026",
                      status: "Selesai",
                      pill: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40",
                    },
                    {
                      id: "BK-2026-080",
                      customer: "Ni Made Ayu",
                      phone: "0819-8765-4321",
                      unit: "Honda Brio RS",
                      plate: "DK 5678 EFG",
                      start: "06 Nov 2026",
                      end: "09 Nov 2026",
                      status: "Sedang Disewa",
                      pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40",
                    },
                    {
                      id: "BK-2026-079",
                      customer: "I Wayan Pratama",
                      phone: "0877-2233-4455",
                      unit: "Mitsubishi Pajero Sport",
                      plate: "DK 9999 XYZ",
                      start: "07 Nov 2026",
                      end: "10 Nov 2026",
                      status: "Sedang Disewa",
                      pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40",
                    },
                    {
                      id: "BK-2026-078",
                      customer: "Siti Rahmawati",
                      phone: "0856-1122-3344",
                      unit: "Yamaha NMAX 155",
                      plate: "DK 4321 MOT",
                      start: "08 Nov 2026",
                      end: "10 Nov 2026",
                      status: "Verifikasi Pembayaran",
                      pill: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/40",
                    },
                    {
                      id: "BK-2026-077",
                      customer: "Dewi Lestari",
                      phone: "0813-9988-7766",
                      unit: "Toyota Innova Reborn",
                      plate: "DK 2468 INO",
                      start: "09 Nov 2026",
                      end: "12 Nov 2026",
                      status: "Selesai",
                      pill: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40",
                    },
                  ].map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {row.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                          {row.customer}
                        </div>
                        <div className="text-[10px] text-slate-400">{row.phone}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#1E293B] dark:text-[#F1F5F9]">
                          {row.unit}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">{row.plate}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.start}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.end}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${row.pill}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 2: ARMADA KENDARAAN (SUB-TAB A: UNIT KENDARAAN)               */}
      {/* ===================================================================== */}
      {activeTab === "inventory" && (
        <div className="space-y-4">
          {/* Quick Category Filter Pills (Instan & Interaktif) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setCategoryFilter("")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                !categoryFilter
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25"
                  : "bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-blue-400"
              }`}
            >
              Semua Armada ({allVehicles.length})
            </button>
            {categories.map((c) => {
              const cSlug = (c.slug || "").toLowerCase();
              const cName = (c.name || "").toLowerCase();
              const cId = String(c.id);
              const curFilter = (categoryFilter || "").toLowerCase();
              const isActive =
                curFilter === cSlug ||
                curFilter === cName ||
                String(categoryFilter) === cId;
              const count = allVehicles.filter(
                (v) =>
                  (v.category?.slug || "").toLowerCase() === cSlug ||
                  (v.category?.name || "").toLowerCase() === cName ||
                  String(v.category?.id || v.category_id || "") === cId
              ).length;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryFilter(isActive ? "" : c.slug || c.name)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25"
                      : "bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-blue-400"
                  }`}
                >
                  <span>{c.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Top Action Bar: Search & Filter */}
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 p-4 rounded-xl shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <IconSearch className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari plat nomor atau nama mobil (e.g. Avanza, B 1234)..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-medium text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <IconX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdowns */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter Kategori */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug || c.name || c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Filter Status */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              >
                <option value="">Semua Status</option>
                <option value="available">Tersedia</option>
                <option value="rented">Disewa</option>
                <option value="inspection">Menunggu Konfirmasi</option>
                <option value="maintenance">Servis</option>
              </select>

              {/* Filter Transmisi */}
              <select
                value={transmissionFilter}
                onChange={(e) => setTransmissionFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              >
                <option value="">Semua Transmisi</option>
                <option value="Matic">Matik (Automatic)</option>
                <option value="Manual">Manual</option>
              </select>

              {/* Reset filter jika aktif */}
              {(search || categoryFilter || statusFilter || transmissionFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("");
                    setStatusFilter("");
                    setTransmissionFilter("");
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {/* Tabel Unit Kendaraan */}
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] overflow-hidden">
            {loadingVehicles && allVehicles.length === 0 ? (
              <div className="py-20 text-center text-slate-400 text-sm">
                <IconRefresh className="w-7 h-7 animate-spin text-blue-500 mx-auto mb-2" />
                <p>Memuat daftar unit kendaraan...</p>
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400">
                <IconCar className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-base">
                  Tidak ada armada yang sesuai
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  {search || categoryFilter || statusFilter || transmissionFilter
                    ? "Coba sesuaikan kata kunci pencarian atau bersihkan filter."
                    : "Belum ada kendaraan yang ditambahkan. Klik Tambah Unit Baru."}
                </p>
                {(search || categoryFilter || statusFilter || transmissionFilter) && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setCategoryFilter("");
                        setStatusFilter("");
                        setTransmissionFilter("");
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
                    >
                      <span>Bersihkan Semua Filter</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-white/10 uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                    <tr>
                      <th scope="col" className="px-5 py-3.5">
                        Foto & Mobil
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Plat Nomor
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Kategori
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Transmisi & BBM
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Tarif per Hari
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3.5 text-right">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium">
                    {filteredVehicles.map((v) => (
                      <tr
                        key={v.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                      >
                        {/* Foto & Mobil */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={v.image_url}
                              alt={v.name}
                              className="w-12 h-9 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 shrink-0"
                              onError={(e) => {
                                e.target.src = SUGGESTED_IMAGES[0].url;
                              }}
                            />
                            <div>
                              <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                {v.name}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                ID #{v.id}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Plat Nomor */}
                        <td className="px-5 py-3.5">
                          <span className="font-mono font-bold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs border border-slate-200 dark:border-white/10">
                            {v.license_plate}
                          </span>
                        </td>

                        {/* Kategori */}
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {v.category?.name || "Reguler"}
                          </span>
                        </td>

                        {/* Transmisi & BBM */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <IconSpeedometer className="w-3.5 h-3.5 text-slate-400" />
                            <span>{getVehicleTransmission(v)}</span>
                            <span className="text-slate-300 dark:text-slate-600">•</span>
                            <IconGasPump className="w-3.5 h-3.5 text-slate-400" />
                            <span>{v.fuel_type || "Bensin"}</span>
                          </div>
                        </td>

                        {/* Tarif per Hari */}
                        <td className="px-5 py-3.5">
                          <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                            {rupiah(v.daily_rate)}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-1">/ 24 Jam</span>
                        </td>

                        {/* Status Pill */}
                        <td className="px-5 py-3.5">{renderStatus(v.status, v.ready_at)}</td>

                        {/* Aksi */}
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {v.status === "inspection" && (
                              <>
                                <button
                                  type="button"
                                  disabled={confirmingVehicleId === v.id}
                                  onClick={() => handleConfirmInspection(v, "available")}
                                  title="Konfirmasi Siap Disewa Sekarang"
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition disabled:opacity-50"
                                >
                                  Siap Sewa
                                </button>
                                <button
                                  type="button"
                                  disabled={confirmingVehicleId === v.id}
                                  onClick={() => handleConfirmInspection(v, "maintenance")}
                                  title="Tandai Perlu Perbaikan"
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition disabled:opacity-50"
                                >
                                  Perbaikan
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(v)}
                              title="Edit Kendaraan"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:border-blue-400 transition"
                            >
                              <IconEdit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingVehicle(v)}
                              title="Hapus Kendaraan"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-400 transition"
                            >
                              <IconTrash className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 2: ARMADA KENDARAAN (SUB-TAB B: KATEGORI KENDARAAN)           */}
      {/* ===================================================================== */}
      {activeTab === "categories" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 p-4 rounded-xl shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                Daftar Kategori Armada
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kelompokkan armada berdasarkan jenis (SUV, MPV, City Car, Motor Matic)
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCreateCategory}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
            >
              <IconPlus className="w-4 h-4" />
              <span>Tambah Kategori</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 rounded-xl p-5 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm">
                      <IconFolder className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {cat.vehicles_count ?? 0} Unit Terdaftar
                    </span>
                  </div>

                  <h4 className="mt-3 text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                    {cat.name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {cat.description || "Kategori kendaraan standar rental operasional pulau Bali."}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold">Kapasitas Standar:</span>
                    <span>4 - 7 Penumpang</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditCategory(cat)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-600 transition"
                    title="Edit Kategori"
                  >
                    <IconEdit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingCategory(cat)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-rose-600 transition"
                    title="Hapus Kategori"
                  >
                    <IconTrash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL FORM CRUD ARMADA KENDARAAN                                      */}
      {/* ===================================================================== */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl max-w-2xl w-full p-6 text-[#1E293B] dark:text-[#F1F5F9] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <h3 className="text-base font-bold">
                {modalMode === "create" ? "+ Tambah Unit Armada Baru" : "Edit Data Armada Kendaraan"}
              </h3>
              <button
                type="button"
                onClick={closeVehicleModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-700 dark:text-rose-300">
                {formError.message || "Mohon lengkapi seluruh isian formulir."}
              </div>
            )}

            <form onSubmit={handleVehicleFormSubmit} className="mt-4 space-y-4 text-xs font-medium">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Plat Nomor */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Nomor Polisi (Plat Nomor) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.license_plate}
                    onChange={(e) => setFormData({ ...formData, license_plate: e.target.value.toUpperCase() })}
                    placeholder="Contoh: DK 1234 ABC"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg uppercase font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {/* Nama Mobil */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Merk & Model (Nama Kendaraan) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Toyota Avanza 1.5 G 2023"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {/* Kategori Kendaraan */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Kategori Kendaraan *
                  </label>
                  <select
                    required
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
                  >
                    <option value="">Pilih Kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Harga Sewa / 24 Jam */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Harga Sewa / 24 Jam (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min="10000"
                    step="5000"
                    value={formData.daily_rate}
                    onChange={(e) => setFormData({ ...formData, daily_rate: e.target.value })}
                    placeholder="Contoh: 450000"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-blue-600 dark:text-blue-400"
                  />
                </div>

                {/* Status Unit */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Status Armada *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
                  >
                    <option value="available">Tersedia (Ready di Pool)</option>
                    <option value="rented">Disewa (Di Pelanggan)</option>
                    <option value="inspection">Menunggu Konfirmasi (Pasca-Kembali)</option>
                    <option value="maintenance">Perawatan / Servis</option>
                  </select>
                </div>

                {/* Transmisi */}
                <div>
                  <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                    Transmisi
                  </label>
                  <select
                    value={formData.transmission}
                    onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Matic">Otomatis (Matic / CVT)</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
              </div>

              {/* URL Foto Unit */}
              <div>
                <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                  Foto Unit Kendaraan (URL) *
                </label>
                <input
                  type="url"
                  required
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />

                {/* Preset Gambar Cepat */}
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400">Pilih Preset Gambar:</span>
                  {SUGGESTED_IMAGES.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, image_url: img.url })}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] hover:border-blue-500 transition"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>

                {/* Preview Thumbnail */}
                {formData.image_url && (
                  <div className="mt-3 p-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 flex items-center gap-3">
                    <img
                      src={formData.image_url}
                      alt="Preview"
                      className="w-20 h-14 object-cover rounded-md"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Preview tampilan foto unit kendaraan yang akan terlihat oleh pelanggan di katalog.
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeVehicleModal}
                  disabled={formBusy}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formBusy}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/25 transition disabled:opacity-50"
                >
                  {formBusy ? "Menyimpan..." : modalMode === "create" ? "Simpan Unit" : "Perbarui Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL KONFIRMASI HAPUS ARMADA                                         */}
      {/* ===================================================================== */}
      {deletingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl max-w-sm w-full p-6 text-center text-[#1E293B] dark:text-[#F1F5F9] space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <IconTrash className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">Hapus Unit Kendaraan?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Apakah Anda yakin ingin menghapus unit <strong>{deletingVehicle.name}</strong> ({deletingVehicle.license_plate})? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            {deleteError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingVehicle(null)}
                disabled={deleteBusy}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteVehicleConfirm}
                disabled={deleteBusy}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition disabled:opacity-50"
              >
                {deleteBusy ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL CRUD KATEGORI                                                   */}
      {/* ===================================================================== */}
      {categoryModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl max-w-md w-full p-6 text-[#1E293B] dark:text-[#F1F5F9] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <h3 className="text-base font-bold">
                {categoryModalMode === "create" ? "+ Tambah Kategori Baru" : "Edit Kategori Armada"}
              </h3>
              <button
                type="button"
                onClick={closeCategoryModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            {categoryFormError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-700 dark:text-rose-300">
                {categoryFormError.message || "Mohon isi nama kategori dengan benar."}
              </div>
            )}

            <form onSubmit={handleCategoryFormSubmit} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                  Nama Kategori *
                </label>
                <input
                  type="text"
                  required
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                  placeholder="Contoh: MPV Keluarga, SUV Tangguh..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">
                  Deskripsi Kategori (Opsional)
                </label>
                <textarea
                  rows="3"
                  value={categoryFormData.description}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                  placeholder="Contoh: Kendaraan berkapasitas 7 penumpang dengan bagasi luas..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeCategoryModal}
                  disabled={categoryFormBusy}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={categoryFormBusy}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/25 transition disabled:opacity-50"
                >
                  {categoryFormBusy ? "Menyimpan..." : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL KONFIRMASI HAPUS KATEGORI                                       */}
      {/* ===================================================================== */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl max-w-sm w-full p-6 text-center text-[#1E293B] dark:text-[#F1F5F9] space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <IconTrash className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">Hapus Kategori?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Apakah Anda yakin ingin menghapus kategori <strong>{deletingCategory.name}</strong>?
              </p>
            </div>
            {deleteCategoryError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 text-xs">
                {deleteCategoryError}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                disabled={deleteCategoryBusy}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteCategoryConfirm}
                disabled={deleteCategoryBusy}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition disabled:opacity-50"
              >
                {deleteCategoryBusy ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
