import api from './api';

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

// Customer: Batalkan pesanan sewa (hanya jika masih pending)
export async function cancelRental(id) {
  const res = await api.put(`/rentals/${id}/cancel`);
  return res.data;
}

// Customer: Kirim pembayaran DP atau Pelunasan (mendukung upload bukti gambar/pdf)
export async function submitPayment(formData) {
  const res = await api.post('/payments', formData);
  return res.data;
}

// =============================================================================
// MODUL OPERASIONAL ADMINISTRATOR
// =============================================================================

// Admin: Ambil daftar antrean pembayaran untuk diverifikasi
export async function getAdminPayments(status = 'pending', page = 1) {
  const res = await api.get(`/admin/payments?status=${status}&page=${page}`);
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
export async function getAdminRentals(status = '', page = 1, search = '') {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (page) params.set('page', String(page));
  if (search) params.set('q', search);

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await api.get(`/admin/rentals${query}`);
  return res.data;
}

// Admin: Eksekusi Serah Terima Armada (Handover kunci & unit fisik).
// items: [{ rental_item_id, checklist }] untuk SEMUA unit (lihat utils/handoverChecklist.toPayload)
export async function handoverRental(rentalId, items) {
  const res = await api.put(`/admin/rentals/${rentalId}/handover`, { items });
  return res.data;
}
