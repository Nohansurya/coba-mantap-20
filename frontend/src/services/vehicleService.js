import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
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

export async function getVehicles(filters = {}) {
  const queryString = getVehicleCacheKey(filters);
  const url = queryString ? `/vehicles?${queryString}` : "/vehicles";

  const res = await api.get(url);
  return {
    vehicles: res.data.data,
    meta: res.data.meta,
    links: res.data.links,
  };
}

export async function getVehicle(id) {
  const res = await api.get(`/vehicles/${id}`);
  return unwrap(res);
}

export async function getVehicleBookedDates(id) {
  const res = await api.get(`/vehicles/${id}/booked-dates`);
  return {
    ranges: res.data?.data ?? [],
    inspectionReadyAt: res.data?.inspection_ready_at ?? null,
  };
}

export async function getCategories() {
  const res = await api.get("/categories");
  return unwrap(res);
}

// -----------------------------------------------------------------------------
// Admin CRUD Endpoints
// -----------------------------------------------------------------------------

export async function getAdminVehicles(filters = {}) {
  const queryString = getVehicleCacheKey(filters);
  const url = queryString ? `/admin/vehicles?${queryString}` : "/admin/vehicles";
  const res = await api.get(url);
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

export async function getAdminVehicleSummary() {
  const res = await api.get("/admin/vehicles/summary");
  return res.data?.data ?? res.data;
}

export async function confirmVehicleInspection(id, decision) {
  const res = await api.put(`/admin/vehicles/${id}/confirm-inspection`, { decision });
  return res.data;
}
