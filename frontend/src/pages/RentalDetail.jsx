import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import PaymentModal from "../components/PaymentModal";
import ReturnModal from "../components/ReturnModal";
import TermsAndConditionsModal from "../components/TermsAndConditionsModal";
import api, { extractErrors } from "../services/api";
import { cancelRental, getRental, handoverRental } from "../services/rentalService";
import { rupiah } from "../utils/format";

export default function RentalDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  // Modal Pembayaran
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("dp"); // 'dp' | 'settlement'
  const [modalAmount, setModalAmount] = useState(0);

  // Modal Syarat & Ketentuan Sewa
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  // Modal Pengembalian Unit Khusus Admin
  const [returnTargetItem, setReturnTargetItem] = useState(null);

  // State Handover Khusus Admin
  const [handoverBusy, setHandoverBusy] = useState(false);
  const [handoverError, setHandoverError] = useState(null);
  const [handoverSuccess, setHandoverSuccess] = useState(null);

  const fetchRental = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRental(id);
      setRental(data);
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "Invoice pesanan tidak ditemukan atau Anda tidak memiliki akses."
          : "Gagal memuat invoice pesanan. Silakan muat ulang halaman."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRental();
  }, [fetchRental]);

  const handleCancel = async () => {
    if (!window.confirm("Apakah Anda yakin ingin membatalkan pesanan sewa ini?")) {
      return;
    }
    setCancelBusy(true);
    setCancelError(null);
    try {
      await cancelRental(id);
      await fetchRental();
    } catch (err) {
      setCancelError(extractErrors(err).message);
    } finally {
      setCancelBusy(false);
    }
  };

  // Eksekusi Serah Terima oleh Admin langsung dari halaman detail invoice
  const handleDirectHandover = async () => {
    if (
      !window.confirm(
        `Konfirmasi serah terima kunci dan armada fisik untuk Invoice #${rental.booking_code}? Status akan berubah menjadi AKTIF.`
      )
    ) {
      return;
    }

    setHandoverBusy(true);
    setHandoverError(null);
    try {
      await handoverRental(rental.id);
      setHandoverSuccess("Serah terima armada berhasil dikonfirmasi! Status pesanan kini aktif.");
      await fetchRental();
    } catch (err) {
      setHandoverError(extractErrors(err).message);
    } finally {
      setHandoverBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
        <p className="mt-3 text-sm">Memuat detail invoice pesanan...</p>
      </div>
    );
  }

  if (error || !rental) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800 space-y-3">
        <p className="font-semibold text-lg">{error ?? "Invoice tidak ditemukan."}</p>
        <Link
          to={user?.role === "admin" ? "/admin/rentals" : "/rentals"}
          className="inline-block rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 transition"
        >
          ← Kembali ke Daftar Transaksi
        </Link>
      </div>
    );
  }

  const grandTotal = Number(rental.grand_total);
  const dpAmount = Math.round((grandTotal * 30) / 100);
  const payments = rental.payments ?? [];

  // Verifikasi status DP
  const dpPayment = payments.find((p) => p.payment_type === "dp");
  const isDpPending = dpPayment?.status === "pending";
  const isDpVerified = dpPayment?.status === "verified";
  const isDpRejected = dpPayment?.status === "rejected";

  // Verifikasi status Pelunasan
  const settlementPayment = payments.find((p) => p.payment_type === "settlement");
  const isSettlementPending = settlementPayment?.status === "pending";
  const isSettlementVerified = settlementPayment?.status === "verified";

  const totalVerifiedPaid = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const remainingSettlement = Math.max(0, grandTotal - totalVerifiedPaid);

  const canPayDp =
    rental.status === "pending" && (!dpPayment || isDpRejected);
  const canPaySettlement =
    isDpVerified && remainingSettlement > 0 && !isSettlementPending && !["cancelled", "completed"].includes(rental.status);
  const canCancel = rental.status === "pending";

  const openDpModal = () => {
    setModalType("dp");
    setModalAmount(dpAmount);
    setIsModalOpen(true);
  };

  const openSettlementModal = () => {
    setModalType("settlement");
    setModalAmount(remainingSettlement);
    setIsModalOpen(true);
  };

  // Steps indicator logic
  const steps = [
    { label: "Pesanan Dibuat", done: true },
    {
      label: "Verifikasi DP",
      done: isDpVerified || ["approved", "active", "completed"].includes(rental.status),
      active: rental.status === "pending",
    },
    {
      label: "Serah Terima Unit",
      done: ["active", "completed"].includes(rental.status),
      active: rental.status === "approved",
    },
    {
      label: "Armada Selesai",
      done: rental.status === "completed",
      active: rental.status === "active",
    },
  ];

  const renderBadge = (status) => {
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
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${
          badges[status] ?? "bg-slate-100 text-slate-800"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {labels[status] ?? status}
      </span>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to={user?.role === "admin" ? "/admin/rentals" : "/rentals"}
          className="text-teal-800 hover:underline font-medium"
        >
          ← {user?.role === "admin" ? "Daftar Transaksi Sewa" : "Riwayat Pesanan"}
        </Link>
        <span>/</span>
        <span className="font-mono text-slate-700 font-semibold">{rental.booking_code}</span>
      </div>

      {/* Alert Sukses Handover */}
      {handoverSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 flex items-center justify-between animate-fade-in">
          <span>✓ {handoverSuccess}</span>
          <button
            onClick={() => setHandoverSuccess(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Invoice */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-900">
                Invoice #{rental.booking_code}
              </h1>
              {renderBadge(rental.status)}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Penyewa: <strong className="text-slate-800">{rental.user?.name}</strong> ({rental.user?.email}) &bull; Dipesan pada{" "}
              {new Date(rental.created_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              WITA
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Tagihan</span>
              <span className="text-2xl font-black text-teal-800">
                {rupiah(rental.grand_total)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition shadow-2xs self-start sm:self-auto"
            >
              <span>📜</span>
              <span>Syarat & Ketentuan Sewa</span>
            </button>
          </div>
        </div>

        {/* Stepper Progress Transaksi (Jika bukan dibatalkan) */}
        {rental.status !== "cancelled" ? (
          <div className="mt-6 pt-2">
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {steps.map((st, i) => (
                <div key={i} className="flex flex-col items-center">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                      st.done
                        ? "bg-teal-700 text-white shadow-sm"
                        : st.active
                        ? "bg-amber-100 text-amber-800 ring-2 ring-amber-500 font-black"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {st.done ? "✓" : i + 1}
                  </div>
                  <span
                    className={`mt-2 font-medium leading-tight ${
                      st.done
                        ? "text-teal-900 font-semibold"
                        : st.active
                        ? "text-amber-800 font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            Pesanan ini telah dibatalkan. Armada dan jadwal yang sempat dipesan telah dibebaskan kembali.
          </div>
        )}
      </div>

      {cancelError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {cancelError}
        </div>
      )}

      {/* Grid: Unit Kendaraan & Rincian Finansial */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Kolom Kiri: Detail Kendaraan yang disewa */}
        <div className="md:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
              <span>Rincian Armada Disewa ({rental.items?.length ?? 0} Unit)</span>
            </h2>

            <div className="space-y-4">
              {rental.items?.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm transition hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        {item.vehicle?.name ?? "Kendaraan"}
                      </h3>
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        Plat: {item.vehicle?.license_plate ?? "-"}
                      </p>
                      <div className="mt-2 text-xs text-slate-600 space-y-1">
                        <p>
                          📅 <strong>Periode:</strong> {item.start_date} s/d {item.end_date} ({item.total_days} hari)
                        </p>
                        {item.addons?.length > 0 && (
                          <p>
                            🎁 <strong>Add-on:</strong>{" "}
                            {item.addons.map((a) => `${a.addon_name} (+${rupiah(a.price)})`).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1.5">
                      <span className="font-black text-teal-800 text-base block">
                        {rupiah(item.subtotal)}
                      </span>
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          item.status === "returned"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "active"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.status === "returned"
                          ? "✓ Selesai Dikembalikan"
                          : item.status === "active"
                          ? "🚗 Sedang Digunakan"
                          : `Status: ${item.status}`}
                      </span>

                      {/* Tombol pengembalian khusus admin jika rental & item active */}
                      {user?.role === "admin" && rental.status === "active" && item.status === "active" && (
                        <button
                          type="button"
                          onClick={() => setReturnTargetItem({ ...item, rental })}
                          className="mt-1 px-3 py-1 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
                        >
                          <span>🔄</span>
                          <span>Input Pengembalian</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Info Catatan Pengembalian & Denda jika sudah dikembalikan */}
                  {item.return_record && (
                    <div className="mt-3 pt-3 border-t border-slate-200/80 bg-slate-50/80 -mx-4 -mb-4 p-4 rounded-b-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span>🏁</span> Dikembalikan pada: {item.return_record.return_date}
                        </span>
                        {item.return_record.damage_notes && (
                          <p className="text-[11px] text-slate-500 italic">
                            Catatan kondisi fisik: &ldquo;{item.return_record.damage_notes}&rdquo;
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        {Number(item.return_record.fine_amount) > 0 ? (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold text-xs inline-block">
                            Denda: {rupiah(item.return_record.fine_amount)}
                            {item.return_record.late_days > 0 ? ` (Telat ${item.return_record.late_days} hari)` : ""}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold text-xs inline-block">
                            ✓ Tepat Waktu (Bebas Denda)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {rental.notes && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <span className="font-bold text-slate-800">Catatan Pemesan:</span> &ldquo;{rental.notes}&rdquo;
              </div>
            )}
          </div>

          {/* Riwayat Pembayaran */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Riwayat Pembayaran & Bukti Transfer
            </h2>

            {payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Belum ada bukti pembayaran yang diajukan untuk pesanan ini.
              </div>
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/70 p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 uppercase">
                          {p.payment_type === "dp"
                            ? "Uang Muka (DP)"
                            : p.payment_type === "fine"
                            ? "Denda Keterlambatan / Kerusakan"
                            : "Pelunasan"}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="capitalize text-slate-600">
                          Metode: {p.payment_method}
                        </span>
                      </div>
                      <p className="text-slate-500">
                        Diajukan: {new Date(p.created_at).toLocaleDateString("id-ID")}
                      </p>
                      {p.reject_reason && (
                        <p className="text-xs font-semibold text-red-700 bg-red-50 p-2 rounded border border-red-200 mt-1">
                          Alasan Ditolak: {p.reject_reason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-slate-800 block">
                          {rupiah(p.amount)}
                        </span>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            p.status === "verified"
                              ? "bg-emerald-100 text-emerald-800"
                              : p.status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.status === "verified"
                            ? "✓ Terverifikasi"
                            : p.status === "rejected"
                            ? "✕ Ditolak"
                            : "⏳ Menunggu Verifikasi"}
                        </span>
                      </div>

                      {p.payment_proof && (
                        <a
                          href={api.storageUrl(p.payment_proof)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 hover:bg-slate-100 transition"
                        >
                          Lihat Bukti
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan Tagihan & Aksi */}
        <div className="space-y-6">
          {/* PANEL KHUSUS ADMIN: SERAH TERIMA ARMADA (HANDOVER) */}
          {user?.role === "admin" && rental.status === "approved" && (
            <div className="rounded-2xl border-2 border-teal-600 bg-teal-50/80 p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🔑</span>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Aksi Admin: Serah Terima Armada
                  </h3>
                  <p className="text-[11px] text-teal-800 font-semibold">
                    DP Telah Diverifikasi & Unit Siap Diserahkan
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pastikan KTP/SIM penyewa telah diverifikasi dan kondisi fisik awal kendaraan telah dicek bersama pelanggan.
              </p>
              {handoverError && (
                <p className="text-xs text-rose-600 font-bold bg-rose-50 p-2 rounded-lg border border-rose-200">
                  ⚠️ {handoverError}
                </p>
              )}
              <button
                type="button"
                disabled={handoverBusy}
                onClick={handleDirectHandover}
                className="w-full rounded-xl bg-teal-800 py-3 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {handoverBusy ? (
                  <>
                    <span className="animate-spin text-xs">⏳</span>
                    <span>Memproses Handover...</span>
                  </>
                ) : (
                  <>
                    <span>🔑 Konfirmasi Serah Terima Unit</span>
                    <span>✓</span>
                  </>
                )}
              </button>
            </div>
          )}

          {user?.role === "admin" && rental.status === "active" && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-center space-y-1">
              <p className="text-xs font-bold text-blue-900 flex items-center justify-center gap-1.5">
                <span>🚘</span>
                <span>Armada Sedang Digunakan (Aktif)</span>
              </p>
              <p className="text-[11px] text-blue-700">
                Penyewa sedang dalam masa sewa. Pengembalian unit dicatat melalui menu Pengembalian Unit.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Ringkasan Pembayaran
            </h2>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Total Invoice:</span>
                <span className="font-bold text-slate-800">{rupiah(grandTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Minimal DP (30%):</span>
                <span className="font-bold text-teal-800">{rupiah(dpAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Terbayar (Verified):</span>
                <span className="font-bold text-emerald-700">
                  {rupiah(totalVerifiedPaid)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-black text-slate-900">
                <span>Sisa Tagihan:</span>
                <span className="text-teal-800">{rupiah(remainingSettlement)}</span>
              </div>
            </div>

            {/* Action buttons Pelanggan */}
            <div className="pt-2 space-y-2.5">
              {canPayDp && (
                <button
                  type="button"
                  onClick={openDpModal}
                  className="w-full rounded-xl bg-teal-800 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition flex items-center justify-center gap-1.5"
                >
                  <span>💳</span>
                  <span>Bayar Uang Muka DP ({rupiah(dpAmount)})</span>
                </button>
              )}

              {isDpPending && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs text-amber-900">
                  ⏳ Bukti transfer DP sedang ditinjau oleh Admin. Harap tunggu verifikasi.
                </div>
              )}

              {canPaySettlement && (
                <button
                  type="button"
                  onClick={openSettlementModal}
                  className="w-full rounded-xl bg-emerald-700 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition flex items-center justify-center gap-1.5"
                >
                  <span>💸</span>
                  <span>Bayar Pelunasan ({rupiah(remainingSettlement)})</span>
                </button>
              )}

              {isSettlementPending && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-center text-xs text-blue-900">
                  ⏳ Bukti pelunasan Anda sedang menunggu konfirmasi verifikasi admin.
                </div>
              )}

              {isDpVerified && remainingSettlement <= 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-800">
                  🎉 Invoice Telah Lunas Sepenuhnya!
                </div>
              )}

              {canCancel && (
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelBusy}
                  className="w-full rounded-xl border border-rose-300 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 transition disabled:opacity-50"
                >
                  {cancelBusy ? "Membatalkan..." : "Batalkan Pesanan Sewa"}
                </button>
              )}
            </div>
          </div>

          {/* Info Bantuan */}
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 p-5 text-xs text-slate-600 space-y-2">
            <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
              <span>💡</span>
              <span>Butuh Bantuan?</span>
            </h3>
            <p className="leading-relaxed">
              Jika mengalami kendala saat konfirmasi pembayaran atau ingin mengganti jadwal serah terima, hubungi CS kami melalui WhatsApp:
            </p>
            <p className="font-bold text-teal-800">+62 812-3456-7890 (24 Jam)</p>
          </div>
        </div>
      </div>

      {/* Modal Upload Pembayaran */}
      <PaymentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        rental={rental}
        paymentType={modalType}
        suggestedAmount={modalAmount}
        onSuccess={() => {
          fetchRental();
        }}
      />

      {/* Modal Syarat & Ketentuan Sewa */}
      <TermsAndConditionsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        showAcceptButton={false}
      />

      {/* Modal Pengembalian Unit Khusus Admin */}
      {returnTargetItem && (
        <ReturnModal
          isOpen={true}
          onClose={() => setReturnTargetItem(null)}
          rentalItem={returnTargetItem}
          onSuccess={(res) => {
            fetchRental();
          }}
        />
      )}
    </div>
  );
}
