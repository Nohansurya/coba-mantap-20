import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
}

// In-memory cache untuk kategori (tidak berubah-ubah selama sesi aplikasi, mencegah request ganda ke dev server)
let cachedCategoriesPromise = null;

export function invalidateCategoriesCache() {
  cachedCategoriesPromise = null;
}

// In-memory cache untuk daftar kendaraan (Client-Side SWR Cache)
const vehiclesCache = new Map();
const VEHICLES_CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit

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
  const key = getVehicleCacheKey(filters);
  const entry = vehiclesCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > VEHICLES_CACHE_TTL_MS) {
    vehiclesCache.delete(key);
    return null;
  }
  return entry.data;
}

export function invalidateVehiclesCache() {
  vehiclesCache.clear();
}

// -----------------------------------------------------------------------------
// Public Endpoints
// -----------------------------------------------------------------------------

export async function getVehicles(filters = {}) {
  const queryString = getVehicleCacheKey(filters);
  const url = queryString ? `/vehicles?${queryString}` : "/vehicles";

  const res = await api.get(url);
  const result = {
    vehicles: res.data.data,
    meta: res.data.meta,
    links: res.data.links,
  };

  // Simpan ke client-side in-memory cache
  vehiclesCache.set(queryString, {
    timestamp: Date.now(),
    data: result,
  });

  return result;
}

export async function getVehicle(id) {
  return unwrap(await api.get(`/vehicles/${id}`));
}

export async function getVehicleBookedDates(id) {
  return unwrap(await api.get(`/vehicles/${id}/booked-dates`));
}

export async function getCategories() {
  if (!cachedCategoriesPromise) {
    cachedCategoriesPromise = api
      .get("/categories")
      .then(unwrap)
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
