import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import { useAuth } from "../context/useAuth";
import {
  IconRotateCcw,
  IconCar,
  IconFileText,
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconCheckCircle,
  IconCreditCard,
  IconRefresh,
  IconSearch,
  IconShield,
  IconClock,
} from "../components/AdminIcons";
import { extractErrors } from "../services/api";
import { returnService } from "../services/returnService";
import { getAdminRentals } from "../services/rentalService";
import { confirmVehicleInspection, getAdminVehicles } from "../services/vehicleService";
import ReturnModal from "../components/ReturnModal";
import { formatDateTime, formatRemainingHours, rupiah } from "../utils/format";
import { getEffectiveEndDate } from "../utils/pricing";

export default function AdminReturns() {
  const { user } = useAuth();

  // Tab: 'active_units' (Siap Dikembalikan) | 'history' (Riwayat Pengembalian)
  const [activeTab, setActiveTab] = useState("active_units");

  // State untuk Tab 1: Unit Aktif
  const [activeRentals, setActiveRentals] = useState([]);
  const [loadingActive, setLoadingActive] = useState(true);
  const [isSyncingActive, setIsSyncingActive] = useState(false);

  // State untuk Tab Konfirmasi Kesiapan Unit (status 'inspection')
  const [inspectionVehicles, setInspectionVehicles] = useState([]);
  const [loadingInspection, setLoadingInspection] = useState(true);
  const [confirmingVehicleId, setConfirmingVehicleId] = useState(null);

  // State untuk Tab 2: Riwayat Pengembalian
  const [returnsList, setReturnsList] = useState([]);
  const [returnsMeta, setReturnsMeta] = useState(null);
  const [returnsPage, setReturnsPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loadingReturns, setLoadingReturns] = useState(true);
  const [isSyncingReturns, setIsSyncingReturns] = useState(false);

  // Modal Return
  const [selectedItemForReturn, setSelectedItemForReturn] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setReturnsPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Unit Aktif (Pesanan sewa status 'active')
  const fetchActiveRentals = useCallback(async (isSilent = false) => {
    if (!isSilent) {
      setLoadingActive(true);
    } else {
      setIsSyncingActive(true);
    }

    try {
      const res = await getAdminRentals("active", 1, "", 50);
      setActiveRentals(res.data ?? []);
    } catch (err) {
      console.error("Gagal mengambil data sewa aktif:", err);
    } finally {
      setLoadingActive(false);
      setIsSyncingActive(false);
    }
  }, []);

  // Fetch Unit Dalam Masa Konfirmasi Pasca-Pengembalian ('inspection')
  const fetchInspectionVehicles = useCallback(async () => {
    setLoadingInspection(true);
    try {
      const res = await getAdminVehicles({ status: "inspection", per_page: 50 });
      setInspectionVehicles(res.data ?? []);
    } catch (err) {
      console.error("Gagal memuat unit menunggu konfirmasi:", err);
    } finally {
      setLoadingInspection(false);
    }
  }, []);

  // Fetch Riwayat Pengembalian
  const fetchReturnsHistory = useCallback(async (isSilent = false) => {
    const params = {
      page: returnsPage,
      per_page: 10,
      q: debouncedSearch || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    };

    if (!isSilent) {
      setLoadingReturns(true);
    } else {
      setIsSyncingReturns(true);
    }

    try {
      setErrorMsg(null);
      const res = await returnService.getReturns(params);
      setReturnsList(res.data ?? []);
      setReturnsMeta(res);
    } catch (err) {
      console.error("Gagal mengambil riwayat pengembalian:", err);
      setErrorMsg(extractErrors(err).message);
    } finally {
      setLoadingReturns(false);
      setIsSyncingReturns(false);
    }
  }, [returnsPage, debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchActiveRentals();
      fetchInspectionVehicles();
      fetchReturnsHistory();
    }
  }, [user, fetchActiveRentals, fetchInspectionVehicles, fetchReturnsHistory]);

  // Hitung agregat unit aktif yang belum dikembalikan
  const activeItemsList = activeRentals.flatMap((rental) =>
    (rental.items ?? [])
      .filter((item) => item.status === "active")
      .map((item) => ({ ...item, rental }))
  );

  // Filter pencarian pada tab active items
  const filteredActiveItems = activeItemsList.filter((item) => {
    if (!debouncedSearch) return true;
    const q = debouncedSearch.toLowerCase();
    const plate = item.vehicle?.license_plate?.toLowerCase() || "";
    const name = item.vehicle?.name?.toLowerCase() || "";
    const customer = item.rental?.user?.name?.toLowerCase() || "";
    const booking = item.rental?.booking_code?.toLowerCase() || "";
    return plate.includes(q) || name.includes(q) || customer.includes(q) || booking.includes(q);
  });

  const totalFinesCollected = returnsList.reduce(
    (acc, curr) => acc + (Number(curr.fine_amount) || 0),
    0
  );

  const handleReturnSuccess = (res) => {
    setActionSuccess(res.message || "Pengembalian unit berhasil dicatat!");
    fetchActiveRentals();
    fetchInspectionVehicles();
    fetchReturnsHistory();
  };

  const handleConfirmVehicle = async (vehicle, decision) => {
    setConfirmingVehicleId(vehicle.id);
    setErrorMsg(null);
    try {
      const res = await confirmVehicleInspection(vehicle.id, decision);
      setActionSuccess(res.message || `Status ${vehicle.name} berhasil diperbarui.`);
      fetchInspectionVehicles();
    } catch (err) {
      setErrorMsg(extractErrors(err).message);
    } finally {
      setConfirmingVehicleId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Terpadu */}
      <AdminHeader
        title="Pengembalian & Denda (Check-Out)"
        subtitle="Pencatatan pengembalian unit fisik, kalkulator denda keterlambatan & kerusakan fisik, pelunasan sewa, dan cetak invoice pengembalian."
        icon={<IconRotateCcw className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        onRefresh={() => {
          fetchActiveRentals(false);
          fetchInspectionVehicles();
          fetchReturnsHistory(false);
        }}
        isSyncing={isSyncingActive || isSyncingReturns}
        tabs={[
          {
            id: "active_units",
            label: "Unit Aktif Siap Kembali",
            icon: <IconCar className="w-4 h-4 text-amber-500" />,
            badge: activeItemsList.length,
          },
          {
            id: "inspection_queue",
            label: "Konfirmasi Kesiapan Unit",
            icon: <IconClock className="w-4 h-4 text-indigo-500" />,
            badge: inspectionVehicles.length,
          },
          {
            id: "history",
            label: "Riwayat Pengembalian & Denda",
            icon: <IconFileText className="w-4 h-4 text-emerald-500" />,
            badge: returnsMeta?.total ?? returnsList.length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={(tabId) => setActiveTab(tabId)}
      />

      {/* Alert Notifikasi Sukses / Error */}
      {actionSuccess && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 p-1 rounded transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-800 dark:text-rose-300 rounded-xl text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-600 hover:text-rose-900 p-1 rounded transition"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ringkasan Metrik Singkat (3 Cards Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider block">
              Unit Aktif Disewa
            </span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 block">
              {activeItemsList.length} Unit
            </span>
            <span className="text-[11px] text-slate-400">
              Menunggu jadwal check-out pengembalian
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs">
            <IconCar className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider block">
              Total Pengembalian
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 block">
              {returnsMeta?.total ?? returnsList.length} Unit
            </span>
            <span className="text-[11px] text-slate-400">
              Telah diinspeksi & kembali ke pool
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
            <IconCheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider block">
              Total Denda Tercatat
            </span>
            <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1 block">
              {rupiah(totalFinesCollected)}
            </span>
            <span className="text-[11px] text-slate-400">
              Keterlambatan jam & kerusakan fisik
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-xs">
            <IconCreditCard className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Toolbar Pencarian Berdasarkan Plat Nomor / Nama Penyewa */}
      <div className="bg-white dark:bg-[#1E293B] p-4 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <IconSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari berdasarkan plat nomor atau nama penyewa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs text-[#1E293B] dark:text-[#F1F5F9] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
            >
              <IconX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activeTab === "history" && (
          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>Dari:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>Sampai:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-xs outline-none"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-3 py-1.5 text-xs text-rose-600 font-semibold"
              >
                Reset Tgl
              </button>
            )}
          </div>
        )}
      </div>

      {/* Banner Pintasan Konfirmasi Unit Pasca-Pengembalian */}
      {inspectionVehicles.length > 0 && activeTab !== "inspection_queue" && (
        <div className="p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-700/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2.5 text-indigo-900 dark:text-indigo-200">
            <IconClock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              Ada <strong>{inspectionVehicles.length} unit</strong> baru selesai dikembalikan yang menunggu konfirmasi admin (<strong>Siap Disewa</strong> atau <strong>Perlu Perbaikan</strong>). Jika lewat 24 jam tanpa konfirmasi, unit otomatis aktif kembali.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("inspection_queue")}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0 transition"
          >
            Konfirmasi Sekarang
          </button>
        </div>
      )}

      {/* KONTEN TAB 1: UNIT AKTIF SIAP DIKEMBALIKAN */}
      {activeTab === "active_units" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
              Daftar Unit Armada Sedang Digunakan (Belum Dikembalikan)
            </h3>
            <button
              onClick={fetchActiveRentals}
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              <IconRefresh className="w-3.5 h-3.5" />
              <span>Refresh Antrean</span>
            </button>
          </div>

          {loadingActive ? (
            <div className="p-12 text-center bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-sm text-slate-500">Memuat armada aktif...</span>
            </div>
          ) : filteredActiveItems.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#1E293B] rounded-xl border border-dashed border-slate-300 dark:border-white/10">
              <IconCheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                Tidak ada unit armada yang aktif sesuai pencarian
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Semua kendaraan telah dikembalikan atau belum diserahterimakan ke penyewa.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredActiveItems.map((item) => {
                const effectiveDeadline = getEffectiveEndDate(item.start_date, item.end_date, item.total_days);
                const isOverdue = effectiveDeadline ? Date.now() > effectiveDeadline.getTime() : false;
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] flex flex-col justify-between hover:translate-y-[-2px] transition space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10">
                          {item.vehicle?.license_plate}
                        </span>
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40 animate-pulse">
                            <IconAlertTriangle className="w-3 h-3" />
                            <span>Terlambat</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                            Sedang Berjalan
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        {item.vehicle?.image_url ? (
                          <img
                            src={item.vehicle.image_url}
                            alt={item.vehicle.name}
                            className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-12 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                            <IconCar className="w-6 h-6" />
                          </div>
                        )}
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {item.vehicle?.name}
                          </h4>
                          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                            Tarif: {rupiah(item.vehicle?.daily_rate)}/hari
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>Penyewa:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {item.rental?.user?.name}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-400 gap-2">
                          <span>Batas Sewa:</span>
                          <span
                            className={`font-bold text-right ${
                              isOverdue ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {formatDateTime(effectiveDeadline || item.end_date)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>Invoice:</span>
                          <Link
                            to={`/rentals/${item.rental?.id}`}
                            className="font-mono text-blue-600 dark:text-blue-400 font-bold hover:underline"
                          >
                            #{item.rental?.booking_code}
                          </Link>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedItemForReturn(item)}
                      className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2"
                    >
                      <IconRotateCcw className="w-4 h-4" />
                      <span>Inspeksi Pengembalian Unit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* KONTEN TAB 2: KONFIRMASI KESIAPAN UNIT PASCA-PENGEMBALIAN */}
      {activeTab === "inspection_queue" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                Unit Menunggu Konfirmasi Kesiapan Armada
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Konfirmasi apakah unit langsung siap disewa kembali atau perlu masuk perbaikan. Tanpa konfirmasi selama &gt; 24 jam, unit otomatis berubah menjadi Tersedia.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchInspectionVehicles}
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              <IconRefresh className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {loadingInspection ? (
            <div className="p-12 text-center bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-sm text-slate-500">Memuat daftar konfirmasi unit...</span>
            </div>
          ) : (() => {
            const q = search.trim().toLowerCase();
            const filteredInspectionVehicles = q
              ? inspectionVehicles.filter(
                  (v) =>
                    (v.name || "").toLowerCase().includes(q) ||
                    (v.license_plate || "").toLowerCase().includes(q) ||
                    (v.category?.name || "").toLowerCase().includes(q)
                )
              : inspectionVehicles;

            if (filteredInspectionVehicles.length === 0) {
              return (
                <div className="p-12 text-center bg-white dark:bg-[#1E293B] rounded-xl border border-dashed border-slate-300 dark:border-white/10">
                  <IconCheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {q
                      ? "Tidak ada unit inspeksi yang cocok dengan pencarian"
                      : "Semua unit pasca-pengembalian sudah dikonfirmasi"}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {q
                      ? "Coba sesuaikan kata kunci nama kendaraan atau plat nomor."
                      : "Tidak ada unit yang menunggu konfirmasi siap disewa / perbaikan saat ini."}
                  </p>
                </div>
              );
            }

            return (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredInspectionVehicles.map((v) => {
                const busy = confirmingVehicleId === v.id;
                return (
                  <div
                    key={v.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#1E293B] border border-indigo-200 dark:border-indigo-700/40 shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {v.license_plate}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40">
                          <IconClock className="w-3 h-3" />
                          <span>{formatRemainingHours(v.ready_at) || "Menunggu Konfirmasi"}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        <img
                          src={v.image_url}
                          alt={v.name}
                          className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                        />
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{v.name}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {v.category?.name || "Armada"} • {rupiah(v.daily_rate)}/hari
                          </p>
                        </div>
                      </div>

                      {v.ready_at && (
                        <p className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                          Otomatis aktif pada:{" "}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {formatDateTime(v.ready_at)}
                          </strong>
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleConfirmVehicle(v, "available")}
                        className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition disabled:opacity-50"
                      >
                        Siap Disewa
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleConfirmVehicle(v, "maintenance")}
                        className="py-2 px-3 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-bold text-xs transition disabled:opacity-50"
                      >
                        Perlu Perbaikan
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            );
          })()}
        </div>
      )}

      {/* KONTEN TAB 2: RIWAYAT PENGEMBALIAN */}
      {activeTab === "history" && (
        <div className="bg-white dark:bg-[#1E293B] rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] overflow-hidden">
          {loadingReturns ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <IconRefresh className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
              <span>Memuat riwayat pengembalian...</span>
            </div>
          ) : returnsList.length === 0 ? (
            <div className="p-12 text-center text-slate-500 dark:text-slate-400">
              <span>Belum ada riwayat pengembalian yang sesuai kriteria filter.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Tgl Pengembalian</th>
                    <th className="py-3 px-4">Armada & Plat</th>
                    <th className="py-3 px-4">Invoice & Penyewa</th>
                    <th className="py-3 px-4">Keterlambatan</th>
                    <th className="py-3 px-4">Total Denda</th>
                    <th className="py-3 px-4">Catatan Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium">
                  {returnsList.map((ret) => {
                    const item = ret.rental_item || {};
                    const vehicle = item.vehicle || {};
                    const rental = item.rental || {};
                    const userObj = rental.user || {};
                    const fineNum = Number(ret.fine_amount) || 0;

                    return (
                      <tr key={ret.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatDateTime(ret.return_date)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 dark:text-slate-100 block">
                            {vehicle.name || "Kendaraan"}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {vehicle.license_plate}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/rentals/${rental.id}`}
                            className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline block"
                          >
                            #{rental.booking_code}
                          </Link>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {userObj.name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {ret.late_days > 0 ? (
                            <span className="px-2 py-0.5 rounded-full font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
                              Telat {ret.late_days} Hari{ret.late_hours ? ` (${ret.late_hours} Jam)` : ""}
                            </span>
                          ) : ret.late_hours > 0 ? (
                            <span className="px-2 py-0.5 rounded-full font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                              Telat {ret.late_hours} Jam
                            </span>
                          ) : fineNum > 0 ? (
                            <span className="px-2 py-0.5 rounded-full font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                              Denda Fisik
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                              Tepat Waktu
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold">
                          {fineNum > 0 ? (
                            <span className="text-rose-600 dark:text-rose-400">{rupiah(fineNum)}</span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">Rp 0 (Bebas Denda)</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs truncate text-slate-500 dark:text-slate-400">
                          {ret.damage_notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginasi Riwayat */}
          {returnsMeta && returnsMeta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/10 p-4 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40">
              <span>
                Halaman {returnsMeta.current_page} dari {returnsMeta.last_page} (Total {returnsMeta.total} Data)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={returnsPage <= 1}
                  onClick={() => setReturnsPage(returnsPage - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button
                  disabled={returnsPage >= returnsMeta.last_page}
                  onClick={() => setReturnsPage(returnsPage + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL RETURN INSPECTOR */}
      {selectedItemForReturn && (
        <ReturnModal
          isOpen={true}
          onClose={() => setSelectedItemForReturn(null)}
          rentalItem={selectedItemForReturn}
          onSuccess={handleReturnSuccess}
        />
      )}
    </div>
  );
}
