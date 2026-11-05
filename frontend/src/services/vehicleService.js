import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
}

// -----------------------------------------------------------------------------
// Hybrid Cache Store (In-Memory Map + Persistent SessionStorage)
// -----------------------------------------------------------------------------
const memoryCache = new Map();
const STORAGE_PREFIX = "prognet_cache_";

const VEHICLES_CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit
const VEHICLE_DETAIL_CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit
const BOOKED_DATES_CACHE_TTL_MS = 3 * 60 * 1000; // 3 menit
const CATEGORIES_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam
const ADMIN_VEHICLES_CACHE_TTL_MS = 3 * 60 * 1000; // 3 menit

function readStorage(key, ttlMs) {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== "number") return null;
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
  } catch {
    // sessionStorage bisa penuh atau dinonaktifkan di private mode
  }
}

function removeStorage(key) {
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {}
}

function clearStorageByPrefix(prefix) {
  try {
    const fullPrefix = STORAGE_PREFIX + prefix;
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

function getCache(key, ttlMs) {
  const memEntry = memoryCache.get(key);
  if (memEntry) {
    if (Date.now() - memEntry.timestamp <= ttlMs) {
      return memEntry.data;
    }
    memoryCache.delete(key);
  }

  const storedData = readStorage(key, ttlMs);
  if (storedData) {
    memoryCache.set(key, { timestamp: Date.now(), data: storedData });
    return storedData;
  }

  return null;
}

function setCache(key, data) {
  memoryCache.set(key, { timestamp: Date.now(), data });
  writeStorage(key, data);
}

function deleteCache(key) {
  memoryCache.delete(key);
  removeStorage(key);
}

function clearCachePrefix(prefix) {
  for (const k of memoryCache.keys()) {
    if (k.startsWith(prefix)) {
      memoryCache.delete(k);
    }
  }
  clearStorageByPrefix(prefix);
}

// -----------------------------------------------------------------------------
// Catalog & Categories Cache
// -----------------------------------------------------------------------------
let cachedCategoriesPromise = null;

export function invalidateCategoriesCache() {
  cachedCategoriesPromise = null;
  deleteCache("categories_all");
}

export function getCachedCategories() {
  return getCache("categories_all", CATEGORIES_CACHE_TTL_MS);
}

export function getVehicleCacheKey(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.set(key, String(value));
    }
  });
  return query.toString();
}

export function getCachedVehicles(filters = {}) {
  const key = `catalog_${getVehicleCacheKey(filters)}`;
  return getCache(key, VEHICLES_CACHE_TTL_MS);
}

export function invalidateVehiclesCache() {
  clearCachePrefix("catalog_");
  clearCachePrefix("vehicle_");
  clearCachePrefix("booked_");
  clearCachePrefix("admin_vehicles_");
  deleteCache("admin_vehicles_summary");
}

export function invalidateAdminVehiclesCache() {
  clearCachePrefix("admin_vehicles_");
  deleteCache("admin_vehicles_summary");
}

export function getCachedAdminVehicles(filters = {}) {
  const key = `admin_vehicles_${getVehicleCacheKey(filters)}`;
  return getCache(key, ADMIN_VEHICLES_CACHE_TTL_MS);
}

export function getCachedAdminVehicleSummary() {
  return getCache("admin_vehicles_summary", ADMIN_VEHICLES_CACHE_TTL_MS);
}

// -----------------------------------------------------------------------------
// Public Endpoints & Prefetching
// -----------------------------------------------------------------------------

export async function getVehicles(filters = {}) {
  const queryString = getVehicleCacheKey(filters);
  const cacheKey = `catalog_${queryString}`;
  const url = queryString ? `/vehicles?${queryString}` : "/vehicles";

  const res = await api.get(url);
  const result = {
    vehicles: res.data.data,
    meta: res.data.meta,
    links: res.data.links,
  };

  // Simpan ke hybrid cache (in-memory + sessionStorage)
  setCache(cacheKey, result);

  return result;
}

export function prefetchVehicles(filters = {}) {
  const cached = getCachedVehicles(filters);
  if (cached) return Promise.resolve(cached);
  return getVehicles(filters).catch(() => null);
}

export function getCachedVehicle(id) {
  if (!id) return null;
  return getCache(`vehicle_${id}`, VEHICLE_DETAIL_CACHE_TTL_MS);
}

export function invalidateVehicleDetailCache(id) {
  if (!id) return;
  deleteCache(`vehicle_${id}`);
  deleteCache(`booked_${id}`);
}

export async function getVehicle(id) {
  const res = await api.get(`/vehicles/${id}`);
  const data = unwrap(res);
  if (data && id) {
    setCache(`vehicle_${id}`, data);
  }
  return data;
}

export function prefetchVehicle(id) {
  if (!id) return Promise.resolve(null);
  const cached = getCachedVehicle(id);
  if (cached) return Promise.resolve(cached);
  return getVehicle(id).catch(() => null);
}

export function getCachedVehicleBookedDates(id) {
  if (!id) return null;
  return getCache(`booked_${id}`, BOOKED_DATES_CACHE_TTL_MS);
}

export async function getVehicleBookedDates(id) {
  const res = await api.get(`/vehicles/${id}/booked-dates`);
  const data = unwrap(res);
  if (data && id) {
    setCache(`booked_${id}`, data);
  }
  return data;
}

export function prefetchVehicleBookedDates(id) {
  if (!id) return Promise.resolve(null);
  const cached = getCachedVehicleBookedDates(id);
  if (cached) return Promise.resolve(cached);
  return getVehicleBookedDates(id).catch(() => null);
}

export async function getCategories() {
  const cached = getCachedCategories();
  if (cached && Array.isArray(cached) && cached.length > 0) {
    return cached;
  }

  if (!cachedCategoriesPromise) {
    cachedCategoriesPromise = api
      .get("/categories")
      .then((res) => {
        const data = unwrap(res);
        setCache("categories_all", data);
        return data;
      })
      .catch((err) => {
        cachedCategoriesPromise = null;
        throw err;
      });
  }
  return cachedCategoriesPromise;
}

// -----------------------------------------------------------------------------
// Admin CRUD Endpoints
// -----------------------------------------------------------------------------

export async function getAdminVehicles(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.set(key, String(value));
    }
  });

  const queryString = query.size > 0 ? `?${query.toString()}` : "";
  const res = await api.get(`/admin/vehicles${queryString}`);
  const key = `admin_vehicles_${getVehicleCacheKey(filters)}`;
  setCache(key, res.data);
  return res.data;
}

export async function createVehicle(data) {
  const res = await api.post("/admin/vehicles", data);
  invalidateVehiclesCache();
  return res.data;
}

export async function updateVehicle(id, data) {
  const res = await api.put(`/admin/vehicles/${id}`, data);
  invalidateVehiclesCache();
  return res.data;
}

export async function deleteVehicle(id) {
  const res = await api.delete(`/admin/vehicles/${id}`);
  invalidateVehiclesCache();
  return res.data;
}

export async function getAdminVehicleSummary() {
  const res = await api.get("/admin/vehicles/summary");
  const data = res.data?.data ?? res.data;
  setCache("admin_vehicles_summary", data);
  return data;
}

export function prefetchAdminVehicles(filters = {}) {
  const cached = getCachedAdminVehicles(filters);
  if (cached) return Promise.resolve(cached);
  return getAdminVehicles(filters).catch(() => null);
}

export function prefetchAdminVehicleSummary() {
  const cached = getCachedAdminVehicleSummary();
  if (cached) return Promise.resolve(cached);
  return getAdminVehicleSummary().catch(() => null);
}
