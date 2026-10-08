import api from "./api";

function unwrap(res) {
  return res.data.data ?? res.data;
}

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
  return unwrap(await api.get("/categories"));
}
