import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { extractErrors } from "../services/api";
import { getAdminRentals, handoverRental } from "../services/rentalService";
import ReturnModal from "../components/ReturnModal";
import { rupiah } from "../utils/format";

export default function AdminRentals() {
  const { user, loading: authLoading } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [statusTab, setStatusTab] = useState("approved"); // Default tab: approved (butuh serah terima)
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Modal Handover
  const [handoverTarget, setHandoverTarget] = useState(null);
  const [handoverChecklist, setHandoverChecklist] = useState({
    identityVerified: false,
    inspectionDone: false,
    keysDelivered: false,
  });
  const [handoverBusy, setHandoverBusy] = useState(false);
  const [handoverError, setHandoverError] = useState(null);

  // Modal Return Unit
  const [returnTargetItem, setReturnTargetItem] = useState(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchRentals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminRentals(statusTab, page, debouncedSearch);
      setRentals(data.data ?? []);
      setMeta(data);
    } catch (err) {
      setError(extractErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, [statusTab, page, debouncedSearch]);

  useEffect(() => {
    if (user?.role === "admin") {
      fetchRentals();
    }
  }, [user, fetchRentals]);

  // Auto-dismiss alert
  useEffect(() => {
    if (actionSuccess) {
      const timer = setTimeout(() => setActionSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess]);

  // Buka modal serah terima
  const handleOpenHandover = (rental) => {
    setHandoverTarget(rental);
    setHandoverChecklist({
      identityVerified: false,
      inspectionDone: false,
      keysDelivered: false,
    });
    setHandoverError(null);
  };

  // Eksekusi serah terima armada
  const handleConfirmHandover = async () => {
    if (!handoverTarget) return;
    setHandoverBusy(true);
    setHandoverError(null);

    try {
      await handoverRental(handoverTarget.id);
      setActionSuccess(
        `Serah terima invoice #${handoverTarget.booking_code} berhasil! Armada kini aktif di jalan.`
      );
      setHandoverTarget(null);
      await fetchRentals();
    } catch (err) {
      setHandoverError(extractErrors(err).message);
    } finally {
      setHandoverBusy(false);
    }
  };

  const isChecklistComplete =
    handoverChecklist.identityVerified &&
    handoverChecklist.inspectionDone &&
    handoverChecklist.keysDelivered;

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
        <h2 className="text-xl font-bold text-slate-900 mb-2">Akses Dibatasi</h2>
        <p className="text-slate-600 text-sm mb-6">
          Halaman ini khusus untuk Administrator operasional rental.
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

  const renderStatusBadge = (status) => {
    const badges = {
      pending: "bg-amber-100 text-amber-900 border-amber-300",
      approved: "bg-teal-100 text-teal-900 border-teal-300",
      active: "bg-blue-100 text-blue-900 border-blue-300",
      completed: "bg-slate-100 text-slate-800 border-slate-300",
      cancelled: "bg-rose-100 text-rose-900 border-rose-300",
    };

    const labels = {
      pending: "Menunggu DP",
      approved: "Siap Serah Terima",
      active: "Sedang Digunakan",
      completed: "Selesai",
      cancelled: "Dibatalkan",
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${
          badges[status] ?? "bg-slate-100 text-slate-800"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {labels[status] ?? status}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔑</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              Operasional Serah Terima Armada
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Pantau seluruh transaksi sewa, verifikasi dokumen KTP/SIM pelanggan, dan lakukan serah terima kunci armada fisik (*handover*).
          </p>
        </div>

        {/* Quick Links Navigasi Admin */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to="/admin/payments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-teal-800 transition"
          >
            <span>💳</span>
            <span>Verifikasi Pembayaran</span>
          </Link>
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition"
          >
            <span>🚘</span>
            <span>Kelola Armada</span>
          </Link>
        </div>
      </div>

      {/* Alert Notifikasi Sukses */}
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

      {/* Alert Notifikasi Error */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
          <button
            onClick={fetchRentals}
            className="text-xs font-bold underline hover:no-underline text-rose-900"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Tab Filter Status & Pencarian */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "approved", label: "🔑 Siap Serah Terima", badgeColor: "bg-teal-100 text-teal-800" },
              { id: "active", label: "🚗 Sedang Digunakan", badgeColor: "bg-blue-100 text-blue-800" },
              { id: "pending", label: "⏳ Menunggu DP", badgeColor: "bg-amber-100 text-amber-800" },
              { id: "completed", label: "✓ Selesai", badgeColor: "bg-slate-100 text-slate-800" },
              { id: "", label: "Semua Status", badgeColor: "bg-slate-100 text-slate-700" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  statusTab === tab.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-sm">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode booking / nama penyewa..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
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
        </div>
      </div>

      {/* Konten Daftar Transaksi */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          <div className="inline-block animate-spin text-2xl mb-2">⏳</div>
          <p>Memuat daftar transaksi sewa...</p>
        </div>
      ) : rentals.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500 space-y-2">
          <span className="text-4xl block mb-2">📋</span>
          <p className="font-bold text-slate-800 text-base">
            Tidak ada transaksi sewa pada status ini
          </p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {search
              ? "Coba gunakan kata kunci pencarian kode booking atau nama yang lain."
              : statusTab === "approved"
              ? "Tidak ada transaksi sewa yang sedang menunggu serah terima armada."
              : "Belum ada transaksi sewa pada kategori ini."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rentals.map((rental) => {
            const grandTotal = Number(rental.grand_total);
            const verifiedPaid = (rental.payments ?? [])
              .filter((p) => p.status === "verified")
              .reduce((sum, p) => sum + Number(p.amount), 0);
            const remaining = Math.max(0, grandTotal - verifiedPaid);

            return (
              <div
                key={rental.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 hover:border-slate-300 transition"
              >
                {/* Baris Atas: Info Booking, Pelanggan, Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700 text-xl font-bold shrink-0">
                      🧾
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-slate-900 text-base">
                          #{rental.booking_code}
                        </span>
                        {renderStatusBadge(rental.status)}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Penyewa:{" "}
                        <strong className="text-slate-800 font-semibold">
                          {rental.user?.name ?? "Pelanggan"}
                        </strong>{" "}
                        ({rental.user?.email ?? "-"}) &bull; Dipesan:{" "}
                        {new Date(rental.created_at).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                  </div>

                  {/* Finansial Ringkas */}
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-slate-400 block">Total Tagihan</span>
                    <span className="text-lg font-black text-teal-800">
                      {rupiah(grandTotal)}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Terbayar:{" "}
                      <span className="font-semibold text-emerald-700">
                        {rupiah(verifiedPaid)}
                      </span>{" "}
                      {remaining > 0 && `(Sisa: ${rupiah(remaining)})`}
                    </p>
                  </div>
                </div>

                {/* Baris Tengah: Rincian Unit Kendaraan */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Armada Dipesan ({rental.items?.length ?? 0} Unit):
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {rental.items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/70 text-xs space-y-2"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.vehicle?.image_url}
                            alt={item.vehicle?.name}
                            className="h-12 w-16 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="overflow-hidden">
                            <p className="font-bold text-slate-900 truncate">
                              {item.vehicle?.name ?? "Kendaraan"}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500">
                              Plat: {item.vehicle?.license_plate ?? "-"}
                            </p>
                            <p className="text-[11px] text-teal-700 font-semibold mt-0.5">
                              📅 {item.start_date} s/d {item.end_date} ({item.total_days} hari)
                            </p>
                          </div>
                        </div>

                        {/* Status Unit & Tombol Pengembalian Parsial */}
                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                          {item.status === "returned" ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              ✓ Sudah Dikembalikan {item.return_record?.fine_amount > 0 ? `(Denda: ${rupiah(item.return_record.fine_amount)})` : ''}
                            </span>
                          ) : item.status === "active" ? (
                            <div className="flex items-center justify-between w-full">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800">
                                🚗 Di Jalan
                              </span>
                              <button
                                type="button"
                                onClick={() => setReturnTargetItem({ ...item, rental })}
                                className="px-2.5 py-1 rounded-lg bg-teal-800 hover:bg-teal-900 text-white text-[10px] font-bold transition flex items-center gap-1 shadow-2xs"
                              >
                                <span>🔄</span>
                                <span>Pengembalian</span>
                              </button>
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200 text-slate-700 capitalize">
                              Status: {item.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Catatan Pemesan jika ada */}
                {rental.notes && (
                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-200/60">
                    <span className="font-bold text-slate-700">Catatan Penyewa:</span> &ldquo;{rental.notes}&rdquo;
                  </div>
                )}

                {/* Baris Bawah: Tombol Aksi */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    {rental.status === "approved" && (
                      <span className="inline-flex items-center gap-1.5 text-teal-800 font-semibold bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                        <span>✓</span>
                        <span>DP Terverifikasi & Siap diserahterimakan ke pelanggan</span>
                      </span>
                    )}
                    {rental.status === "active" && (
                      <span className="inline-flex items-center gap-1.5 text-blue-800 font-semibold bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                        <span>🚘</span>
                        <span>Armada sedang aktif disewa di jalan</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Link
                      to={`/rentals/${rental.id}`}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-teal-800 transition shadow-2xs"
                    >
                      Buka Invoice Lengkap →
                    </Link>

                    {/* Tombol Eksekusi Handover jika approved */}
                    {rental.status === "approved" && (
                      <button
                        type="button"
                        onClick={() => handleOpenHandover(rental)}
                        className="px-4 py-2 rounded-xl bg-teal-800 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition flex items-center gap-1.5"
                      >
                        <span>🔑</span>
                        <span>Proses Serah Terima (Handover)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Paginasi */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-500">
          <span>
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} Transaksi)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 transition"
            >
              ← Sebelumnya
            </button>
            <button
              disabled={page >= meta.last_page}
              onClick={() => setPage(page + 1)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 transition"
            >
              Selanjutnya →
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Serah Terima Armada (Handover) */}
      {handoverTarget && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-scale-up space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-800 text-xl font-bold">
                  🔑
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Konfirmasi Serah Terima Armada
                  </h3>
                  <p className="text-xs text-slate-500">
                    Invoice #{handoverTarget.booking_code}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHandoverTarget(null)}
                disabled={handoverBusy}
                className="text-slate-400 hover:text-slate-600 p-1 text-base transition"
              >
                ✕
              </button>
            </div>

            {/* Error jika ada */}
            {handoverError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                ⚠️ {handoverError}
              </div>
            )}

            {/* Info Penyewa & Armada */}
            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-700">
                <span>Nama Penyewa:</span>
                <span className="font-bold text-slate-900">
                  {handoverTarget.user?.name}
                </span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Unit Armada:</span>
                <span className="font-bold text-teal-800">
                  {handoverTarget.items?.map((i) => i.vehicle?.name).join(", ")}
                </span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Total Nilai Sewa:</span>
                <span className="font-black text-slate-900">
                  {rupiah(handoverTarget.grand_total)}
                </span>
              </div>
            </div>

            {/* Checklist Standar Operasional Prosedur (SOP) Serah Terima */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Checklist Verifikasi Fisik (Wajib Centang Seluruhnya):
              </p>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={handoverChecklist.identityVerified}
                  onChange={(e) =>
                    setHandoverChecklist({
                      ...handoverChecklist,
                      identityVerified: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded text-teal-800 focus:ring-teal-700 cursor-pointer"
                />
                <span className="text-xs text-slate-700 leading-relaxed font-medium">
                  <strong>Verifikasi Identitas Asli:</strong> KTP fisik asli & SIM yang sah dari penyewa ({handoverTarget.user?.name}) telah diperiksa dan sesuai.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={handoverChecklist.inspectionDone}
                  onChange={(e) =>
                    setHandoverChecklist({
                      ...handoverChecklist,
                      inspectionDone: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded text-teal-800 focus:ring-teal-700 cursor-pointer"
                />
                <span className="text-xs text-slate-700 leading-relaxed font-medium">
                  <strong>Inspeksi Kondisi Fisik Bersama:</strong> Odometer, meteran BBM, dan kondisi fisik kendaraan telah dicek serta didokumentasikan bersama pelanggan.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={handoverChecklist.keysDelivered}
                  onChange={(e) =>
                    setHandoverChecklist({
                      ...handoverChecklist,
                      keysDelivered: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded text-teal-800 focus:ring-teal-700 cursor-pointer"
                />
                <span className="text-xs text-slate-700 leading-relaxed font-medium">
                  <strong>Serah Terima Kunci & Dokumen:</strong> Kunci kontak fisik dan STNK asli telah diserahkan kepada penyewa.
                </span>
              </label>
            </div>

            <p className="text-[11px] text-slate-500 italic">
              *Tindakan ini akan mengubah status transaksi menjadi <strong>ACTIVE</strong> dan status unit kendaraan menjadi <strong>RENTED</strong>.
            </p>

            {/* Tombol Aksi Modal */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setHandoverTarget(null)}
                disabled={handoverBusy}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!isChecklistComplete || handoverBusy}
                onClick={handleConfirmHandover}
                className="px-5 py-2.5 rounded-xl bg-teal-800 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {handoverBusy ? (
                  <>
                    <span className="animate-spin text-xs">⏳</span>
                    <span>Menyimpan Serah Terima...</span>
                  </>
                ) : (
                  <>
                    <span>Konfirmasi Serah Terima Unit</span>
                    <span>✓</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Pengembalian Unit Armada & Hitung Denda */}
      {returnTargetItem && (
        <ReturnModal
          isOpen={true}
          onClose={() => setReturnTargetItem(null)}
          rentalItem={returnTargetItem}
          onSuccess={(res) => {
            setActionSuccess(res.message || "Pengembalian unit berhasil diproses.");
            fetchRentals();
          }}
        />
      )}
    </div>
  );
}
