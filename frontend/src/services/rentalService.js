import api from './api';

const RENTALS_CACHE_TTL_MS = 2 * 60 * 1000; // 2 menit
const ADMIN_CACHE_TTL_MS = 2 * 60 * 1000; // 2 menit
const memoryRentalCache = new Map();
const STORAGE_PREFIX = 'prognet_cache_';

function readStorage(key, ttlMs) {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== 'number') return null;
    if (Date.now() - parsed.timestamp > ttlMs) {
      sessionStorage.removeItem(STORAGE_PREFIX + key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStorage(key, data) {
  try {
    sessionStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {}
}

function getCache(key, ttlMs) {
  const mem = memoryRentalCache.get(key);
  if (mem) {
    if (Date.now() - mem.timestamp <= ttlMs) {
      return mem.data;
    }
    memoryRentalCache.delete(key);
  }

  const stored = readStorage(key, ttlMs);
  if (stored) {
    memoryRentalCache.set(key, { timestamp: Date.now(), data: stored });
    return stored;
  }

  return null;
}

function setCache(key, data) {
  memoryRentalCache.set(key, { timestamp: Date.now(), data });
  writeStorage(key, data);
}

export function invalidateRentalsCache() {
  memoryRentalCache.clear();
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (
        k &&
        (k.startsWith(STORAGE_PREFIX + 'rentals_') ||
          k.startsWith(STORAGE_PREFIX + 'rental_') ||
          k.startsWith(STORAGE_PREFIX + 'admin_payments_') ||
          k.startsWith(STORAGE_PREFIX + 'admin_rentals_'))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

export function invalidateAdminPaymentsCache() {
  for (const k of memoryRentalCache.keys()) {
    if (k.startsWith('admin_payments_')) {
      memoryRentalCache.delete(k);
    }
  }
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX + 'admin_payments_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

export function invalidateAdminRentalsCache() {
  for (const k of memoryRentalCache.keys()) {
    if (k.startsWith('admin_rentals_')) {
      memoryRentalCache.delete(k);
    }
  }
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX + 'admin_rentals_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

/**
 * Layanan API untuk Transaksi Sewa & Pembayaran (Customer & Admin)
 */

export function getCachedRentals(page = 1) {
  return getCache(`rentals_p${page}`, RENTALS_CACHE_TTL_MS);
}

export function getCachedRental(id) {
  if (!id) return null;
  return getCache(`rental_${id}`, RENTALS_CACHE_TTL_MS);
}

// Customer: Ambil daftar invoice sewa milik sendiri (SWR Persistent)
export async function getRentals(page = 1) {
  const res = await api.get(`/rentals?page=${page}`);
  setCache(`rentals_p${page}`, res.data);
  return res.data;
}

// Customer & Admin: Ambil detail invoice sewa berdasarkan ID
export async function getRental(id) {
  const res = await api.get(`/rentals/${id}`);
  if (id) {
    setCache(`rental_${id}`, res.data);
  }
  return res.data;
}

// Customer: Batalkan pesanan sewa (hanya jika masih pending)
export async function cancelRental(id) {
  const res = await api.put(`/rentals/${id}/cancel`);
  invalidateRentalsCache();
  return res.data;
}

// Customer: Kirim pembayaran DP atau Pelunasan (mendukung upload bukti gambar/pdf)
export async function submitPayment(formData) {
  const res = await api.post('/payments', formData);
  invalidateRentalsCache();
  return res.data;
}

// =============================================================================
// MODUL OPERASIONAL ADMINISTRATOR
// =============================================================================

export function getCachedAdminPayments(status = 'pending', page = 1) {
  return getCache(`admin_payments_${status}_p${page}`, ADMIN_CACHE_TTL_MS);
}

// Admin: Ambil daftar antrean pembayaran untuk diverifikasi
export async function getAdminPayments(status = 'pending', page = 1) {
  const res = await api.get(`/admin/payments?status=${status}&page=${page}`);
  setCache(`admin_payments_${status}_p${page}`, res.data);
  return res.data;
}

// Admin: Verifikasi / setujui pembayaran
export async function verifyPayment(paymentId) {
  const res = await api.put(`/admin/payments/${paymentId}/verify`);
  invalidateRentalsCache();
  return res.data;
}

// Admin: Tolak pembayaran dengan alasan
export async function rejectPayment(paymentId, reason) {
  const res = await api.put(`/admin/payments/${paymentId}/reject`, {
    reject_reason: reason,
  });
  invalidateRentalsCache();
  return res.data;
}

export function getCachedAdminRentals(status = '', page = 1, search = '') {
  return getCache(`admin_rentals_${status}_p${page}_${search}`, ADMIN_CACHE_TTL_MS);
}

// Admin: Ambil daftar transaksi sewa untuk pemantauan & serah terima
export async function getAdminRentals(status = '', page = 1, search = '') {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (page) params.set('page', String(page));
  if (search) params.set('q', search);

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await api.get(`/admin/rentals${query}`);
  setCache(`admin_rentals_${status}_p${page}_${search}`, res.data);
  return res.data;
}

// Admin: Eksekusi Serah Terima Armada (Handover kunci & unit fisik).
export async function handoverRental(rentalId, items) {
  const res = await api.put(`/admin/rentals/${rentalId}/handover`, { items });
  invalidateRentalsCache();
  return res.data;
}

export function prefetchAdminPayments(status = 'pending', page = 1) {
  const cached = getCachedAdminPayments(status, page);
  if (cached) return Promise.resolve(cached);
  return getAdminPayments(status, page).catch(() => null);
}

export function prefetchAdminRentals(status = '', page = 1, search = '') {
  const cached = getCachedAdminRentals(status, page, search);
  if (cached) return Promise.resolve(cached);
  return getAdminRentals(status, page, search).catch(() => null);
}

