import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import { returnService } from "../services/returnService";
import { getAdminRentals } from "../services/rentalService";
import ReturnModal from "../components/ReturnModal";
import { rupiah } from "../utils/format";

export default function AdminReturns() {
  const { user } = useAuth();

  // Tab: 'active_units' (Siap Dikembalikan) | 'history' (Riwayat Pengembalian)
  const [activeTab, setActiveTab] = useState("active_units");

  // State untuk Tab 1: Unit Aktif
  const [activeRentals, setActiveRentals] = useState([]);
  const [loadingActive, setLoadingActive] = useState(true);

  // State untuk Tab 2: Riwayat Pengembalian
  const [returnsList, setReturnsList] = useState([]);
  const [returnsMeta, setReturnsMeta] = useState(null);
  const [returnsPage, setReturnsPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loadingReturns, setLoadingReturns] = useState(true);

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

  // Fetch Unit Aktif (Pesanan sewa yang statusnya 'active')
  const fetchActiveRentals = useCallback(async () => {
    try {
      setLoadingActive(true);
      const res = await getAdminRentals("active", 1, "", 50);
      setActiveRentals(res.data ?? []);
    } catch (err) {
      console.error("Gagal mengambil data sewa aktif:", err);
    } finally {
      setLoadingActive(false);
    }
  }, []);

  // Fetch Riwayat Pengembalian
  const fetchReturnsHistory = useCallback(async () => {
    try {
      setLoadingReturns(true);
      const params = {
        page: returnsPage,
        per_page: 10,
        q: debouncedSearch || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      };
      const res = await returnService.getReturns(params);
      setReturnsList(res.data ?? []);
      setReturnsMeta(res);
    } catch (err) {
      console.error("Gagal mengambil riwayat pengembalian:", err);
      setErrorMsg(extractErrors(err).message);
    } finally {
      setLoadingReturns(false);
    }
  }, [returnsPage, debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchActiveRentals();
      fetchReturnsHistory();
    }
  }, [user, fetchActiveRentals, fetchReturnsHistory]);

  // Hitung agregat unit aktif yang belum dikembalikan
  const activeItemsList = activeRentals.flatMap((rental) =>
    (rental.items ?? [])
      .filter((item) => item.status === "active")
      .map((item) => ({ ...item, rental }))
  );

  const totalFinesCollected = returnsList.reduce(
    (acc, curr) => acc + (Number(curr.fine_amount) || 0),
    0
  );

  const handleReturnSuccess = (res) => {
    setActionSuccess(res.message || "Pengembalian unit berhasil dicatat!");
    fetchActiveRentals();
    fetchReturnsHistory();
  };

  return (
    <div className="space-y-6">
      {/* Header Operasional */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔄</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Pemeriksaan & Pengembalian Armada
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manajemen pengembalian parsial per unit armada, inspeksi fisik, dan
            kalkulasi denda keterlambatan bertingkat otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/rentals"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-xs"
          >
            <span>🔑</span>
            <span>Semua Pesanan Sewa</span>
          </Link>
        </div>
      </div>

      {/* Alert Notifikasi Sukses / Error */}
      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{actionSuccess}</span>
          </div>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-600 hover:text-rose-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Ringkasan Metrik Singkat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
              Unit Aktif Disewa
            </span>
            <span className="text-2xl font-black text-amber-600 mt-1 block">
              {activeItemsList.length} Unit
            </span>
            <span className="text-[11px] text-slate-500">
              Menunggu jadwal pengembalian
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">
            🚗
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
              Total Pengembalian
            </span>
            <span className="text-2xl font-black text-emerald-700 mt-1 block">
              {returnsMeta?.total ?? returnsList.length} Unit
            </span>
            <span className="text-[11px] text-slate-500">
              Telah diperiksa & masuk pool
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-xl font-bold">
            🏁
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
              Formula Denda
            </span>
            <span className="text-sm font-black text-indigo-700 mt-1 block">
              10%/jam (≤6j) &bull; 100%/hari (&gt;6j)
            </span>
            <span className="text-[11px] text-slate-500">
              Otomatis dibulatkan hari penuh jika &gt; 6 jam
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl font-bold">
            ⏱️
          </div>
        </div>
      </div>

      {/* Tab Navigasi */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab("active_units")}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === "active_units"
              ? "border-teal-700 text-teal-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>🚗 Unit Sedang Disewa</span>
          <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800">
            {activeItemsList.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === "history"
              ? "border-teal-700 text-teal-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>📜 Riwayat Pengembalian & Denda</span>
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700">
            {returnsMeta?.total ?? returnsList.length}
          </span>
        </button>
      </div>

      {/* KONTEN TAB 1: UNIT AKTIF SIAP DIKEMBALIKAN */}
      {activeTab === "active_units" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Daftar Unit Armada Sedang Digunakan (Belum Dikembalikan)
            </h2>
            <button
              onClick={fetchActiveRentals}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold"
            >
              🔄 Refresh Status
            </button>
          </div>

          {loadingActive ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <span className="text-sm text-slate-500">Memuat armada aktif...</span>
            </div>
          ) : activeItemsList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
              <div className="text-3xl mb-2">🎉</div>
              <h3 className="font-bold text-slate-800 text-sm">
                Tidak ada unit armada yang sedang aktif disewa
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Semua kendaraan telah dikembalikan atau belum diserahterimakan ke penyewa.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeItemsList.map((item) => {
                const isOverdue = new Date() > new Date(`${item.end_date}T23:59:59`);
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between hover:border-slate-300 transition space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md font-mono text-xs font-semibold bg-slate-100 text-slate-700">
                          {item.vehicle?.license_plate}
                        </span>
                        {isOverdue ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 animate-pulse">
                            ⚠️ Melewati Batas Waktu
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Sedang Berjalan
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        {item.vehicle?.image_url ? (
                          <img
                            src={item.vehicle.image_url}
                            alt={item.vehicle.name}
                            className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-xl">
                            🚗
                          </div>
                        )}
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            {item.vehicle?.name}
                          </h4>
                          <span className="text-xs text-slate-500 block">
                            Tarif: {rupiah(item.vehicle?.daily_rate)}/hari
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Penyewa:</span>
                          <span className="font-semibold text-slate-800">
                            {item.rental?.user?.name}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Batas Sewa:</span>
                          <span
                            className={`font-semibold ${
                              isOverdue ? "text-rose-600" : "text-slate-800"
                            }`}
                          >
                            {item.end_date}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Kode Booking:</span>
                          <Link
                            to={`/rentals/${item.rental?.id}`}
                            className="font-mono text-indigo-600 hover:underline"
                          >
                            #{item.rental?.booking_code}
                          </Link>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedItemForReturn(item)}
                      className="w-full py-2.5 px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
                    >
                      <span>🔄</span>
                      <span>Proses Pengembalian Unit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* KONTEN TAB 2: RIWAYAT PENGEMBALIAN */}
      {activeTab === "history" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="w-full md:w-72">
              <input
                type="text"
                placeholder="Cari armada, plat, atau invoice..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-teal-700 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Dari:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Sampai:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
                />
              </div>
              {(search || dateFrom || dateTo) && (
                <button
                  onClick={() => {
                    setSearch("");
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className="px-3 py-1.5 text-xs text-rose-600 hover:text-rose-800 font-semibold"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Tabel Riwayat */}
          {loadingReturns ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <span className="text-sm text-slate-500">Memuat riwayat pengembalian...</span>
            </div>
          ) : returnsList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <span className="text-sm text-slate-500">
                Belum ada riwayat pengembalian yang sesuai kriteria.
              </span>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Tgl Pengembalian</th>
                      <th className="py-3 px-4">Armada & Plat</th>
                      <th className="py-3 px-4">Invoice & Penyewa</th>
                      <th className="py-3 px-4">Keterlambatan</th>
                      <th className="py-3 px-4">Total Denda</th>
                      <th className="py-3 px-4">Catatan Kondisi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {returnsList.map((ret) => {
                      const item = ret.rental_item || {};
                      const vehicle = item.vehicle || {};
                      const rental = item.rental || {};
                      const userObj = rental.user || {};
                      const fineNum = Number(ret.fine_amount) || 0;

                      return (
                        <tr key={ret.id} className="hover:bg-slate-50/60 transition">
                          <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            {ret.return_date}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">
                              {vehicle.name || "Kendaraan"}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {vehicle.license_plate}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/rentals/${rental.id}`}
                              className="font-mono font-semibold text-indigo-600 hover:underline block"
                            >
                              #{rental.booking_code}
                            </Link>
                            <span className="text-[11px] text-slate-500">
                              {userObj.name}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {ret.late_days > 0 ? (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700">
                                Telat {ret.late_days} Hari
                              </span>
                            ) : fineNum > 0 ? (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                                Telat Jam / Rusak
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                                Tepat Waktu
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-bold">
                            {fineNum > 0 ? (
                              <span className="text-rose-700">{rupiah(fineNum)}</span>
                            ) : (
                              <span className="text-emerald-700">Rp 0 (Bebas Denda)</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs truncate text-slate-500">
                            {ret.damage_notes || "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginasi Riwayat */}
              {returnsMeta && returnsMeta.last_page > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 p-4 text-xs text-slate-500">
                  <span>
                    Halaman {returnsMeta.current_page} dari {returnsMeta.last_page} (Total {returnsMeta.total} Data)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={returnsPage <= 1}
                      onClick={() => setReturnsPage(returnsPage - 1)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
                    >
                      ← Sebelumnya
                    </button>
                    <button
                      disabled={returnsPage >= returnsMeta.last_page}
                      onClick={() => setReturnsPage(returnsPage + 1)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
                    >
                      Selanjutnya →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL RETURN */}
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
