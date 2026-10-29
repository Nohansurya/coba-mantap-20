import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
}

// In-memory cache untuk kategori (tidak berubah-ubah selama sesi aplikasi, mencegah request ganda ke dev server)
let cachedCategoriesPromise = null;

export function invalidateCategoriesCache() {
  cachedCategoriesPromise = null;
}

// -----------------------------------------------------------------------------
// Public Endpoints
// -----------------------------------------------------------------------------

export async function getVehicles(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.set(key, String(value));
    }
  });

  const queryString = query.size > 0 ? `?${query.toString()}` : "";
  const res = await api.get(`/vehicles${queryString}`);
  return {
    vehicles: res.data.data,
    meta: res.data.meta,
    links: res.data.links,
  };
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
  return res.data;
}

export async function updateVehicle(id, data) {
  const res = await api.put(`/admin/vehicles/${id}`, data);
  return res.data;
}

export async function deleteVehicle(id) {
  const res = await api.delete(`/admin/vehicles/${id}`);
  return res.data;
}
