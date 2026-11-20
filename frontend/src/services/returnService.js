import api from './api';
import { invalidateRentalsCache } from './rentalService';
import { invalidateVehiclesCache } from './vehicleService';

const RETURNS_CACHE_TTL_MS = 2 * 60 * 1000; // 2 menit
const memoryReturnCache = new Map();
const STORAGE_PREFIX = 'prognet_cache_returns_';

function getParamKey(params = {}) {
  const sorted = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return sorted || 'all';
}

function getCache(key, ttlMs = RETURNS_CACHE_TTL_MS) {
  const mem = memoryReturnCache.get(key);
  if (mem) {
    if (Date.now() - mem.timestamp <= ttlMs) {
      return mem.data;
    }
    memoryReturnCache.delete(key);
  }

  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== 'number') return null;
    if (Date.now() - parsed.timestamp > ttlMs) {
      sessionStorage.removeItem(STORAGE_PREFIX + key);
      return null;
    }
    memoryReturnCache.set(key, { timestamp: Date.now(), data: parsed.data });
    return parsed.data;
  } catch {
    return null;
  }
}

function setCache(key, data) {
  memoryReturnCache.set(key, { timestamp: Date.now(), data });
  try {
    sessionStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {}
}

export function invalidateReturnsCache() {
  memoryReturnCache.clear();
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

export function getCachedReturns(params = {}) {
  return getCache(`list_${getParamKey(params)}`);
}

export function getCachedStats() {
  return getCache('stats');
}

export function prefetchAdminReturns(params = {}) {
  const cached = getCachedReturns(params);
  if (cached) return Promise.resolve(cached);
  return returnService.getReturns(params).catch(() => null);
}

export function prefetchAdminReturnStats() {
  const cached = getCachedStats();
  if (cached) return Promise.resolve(cached);
  return returnService.getStats().catch(() => null);
}

export const returnService = {
  /**
   * Mengambil riwayat pengembalian unit kendaraan (khusus admin) dengan hybrid SWR caching.
   * @param {Object} params - { q, date_from, date_to, page, per_page }
   */
  async getReturns(params = {}) {
    const response = await api.get('/admin/returns', { params });
    setCache(`list_${getParamKey(params)}`, response.data);
    return response.data;
  },

  /**
   * Mengambil statistik agregat pengembalian & denda (server-side & client-side cached).
   */
  async getStats() {
    const response = await api.get('/admin/returns/stats');
    setCache('stats', response.data);
    return response.data;
  },

  /**
   * Simulasi preview kalkulasi denda keterlambatan & kerusakan.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_fine }
   */
  async calculateFine(payload) {
    const response = await api.post('/admin/returns/calculate-fine', payload);
    return response.data;
  },

  /**
   * Memproses pengembalian unit kendaraan.
   * Mengosongkan cache pengembalian, transaksi sewa, dan katalog armada.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_notes, damage_fine, fine_payment_method }
   */
  async submitReturn(payload) {
    const response = await api.post('/admin/returns', payload);
    invalidateReturnsCache();
    invalidateRentalsCache();
    invalidateVehiclesCache();
    return response.data;
  },
};

export default returnService;
