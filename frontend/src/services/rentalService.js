import api from "./api";

/**
 * Layanan API untuk Transaksi Sewa & Pembayaran (Customer & Admin)
 */

// Customer: Ambil daftar invoice sewa milik sendiri
export async function getRentals(page = 1) {
  const res = await api.get(`/rentals?page=${page}`);
  return res.data;
}

// Customer & Admin: Ambil detail invoice sewa berdasarkan ID
export async function getRental(id) {
  const res = await api.get(`/rentals/${id}`);
  return res.data;
}

// Customer: Batalkan pesanan sewa langsung (hanya jika masih pending)
export async function cancelRental(id, reason = null) {
  const res = await api.put(`/rentals/${id}/cancel`, reason ? { reason } : {});
  return res.data;
}

// Customer: Ajukan pembatalan untuk pesanan 'approved' (>= H-1 refund 50% DP wajib rekening; < H-1 hangus 100%)
export async function requestRentalCancellation(id, payload) {
  const res = await api.post(`/rentals/${id}/cancel-request`, payload);
  return res.data;
}

// Customer: Kirim pembayaran DP atau Pelunasan (mendukung upload bukti gambar/pdf)
export async function submitPayment(formData) {
  const res = await api.post("/payments", formData);
  return res.data;
}

// =============================================================================
// MODUL OPERASIONAL ADMINISTRATOR
// =============================================================================

// Admin: Ambil daftar antrean pembayaran untuk diverifikasi
export async function getAdminPayments(status = "pending", page = 1, search = "") {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page) params.set("page", String(page));
  if (search && search.trim()) params.set("q", search.trim());
  const res = await api.get(`/admin/payments?${params.toString()}`);
  return res.data;
}

// Admin: Verifikasi / setujui pembayaran
export async function verifyPayment(paymentId) {
  const res = await api.put(`/admin/payments/${paymentId}/verify`);
  return res.data;
}

// Admin: Tolak pembayaran dengan alasan
export async function rejectPayment(paymentId, reason) {
  const res = await api.put(`/admin/payments/${paymentId}/reject`, {
    reject_reason: reason,
  });
  return res.data;
}

// Admin: Ambil daftar transaksi sewa untuk pemantauan & serah terima
export async function getAdminRentals(
  status = "",
  page = 1,
  search = "",
  perPage = null,
  cancellationStatus = "",
  dpRefundStatus = "",
  excludeCancellationRequested = false
) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (cancellationStatus) params.set("cancellation_status", cancellationStatus);
  if (dpRefundStatus) params.set("dp_refund_status", dpRefundStatus);
  if (excludeCancellationRequested) params.set("exclude_cancellation_requested", "1");
  if (page) params.set("page", String(page));
  if (search) params.set("q", search);
  if (perPage) params.set("per_page", String(perPage));

  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await api.get(`/admin/rentals${query}`);
  return res.data;
}

// Admin: Eksekusi Serah Terima Armada (Handover kunci & unit fisik).
export async function handoverRental(rentalId, items) {
  const res = await api.put(`/admin/rentals/${rentalId}/handover`, { items });
  return res.data;
}

// Admin: Setujui atau tolak pengajuan pembatalan booking dari penyewa.
export async function reviewRentalCancellation(rentalId, decision, adminNote = "") {
  const res = await api.put(`/admin/rentals/${rentalId}/cancellation-decision`, {
    decision,
    admin_note: adminNote || null,
  });
  return res.data;
}

// Admin: Selesaikan transfer refund 50% DP (Tahap 2) dengan bukti transfer.
export async function completeRentalRefund(rentalId, formData) {
  const res = await api.post(`/admin/rentals/${rentalId}/complete-refund`, formData);
  return res.data;
}

// Admin: Batalkan transaksi secara langsung tanpa pengajuan user (transaksi tidak sah).
export async function forceCancelRental(rentalId, reason) {
  const res = await api.put(`/admin/rentals/${rentalId}/force-cancel`, { reason });
  return res.data;
}
