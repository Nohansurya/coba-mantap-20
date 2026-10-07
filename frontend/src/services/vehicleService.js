import { dummyCategories, dummyVehicles } from "../data/dummyVehicles";
import api from "./api";

// Ubah ke false setelah API kendaraan Anggota 1 ter-merge.
const USE_DUMMY = true;

// Laravel bisa membalas array langsung atau dibungkus { data: [...] }.
const unwrap = (res) => res.data.data ?? res.data;

export async function getVehicles() {
  if (USE_DUMMY) return dummyVehicles;
  return unwrap(await api.get("/vehicles"));
}

export async function getVehicle(id) {
  if (USE_DUMMY) {
    const found = dummyVehicles.find((v) => String(v.id) === String(id));
    if (!found) throw new Error("Kendaraan tidak ditemukan.");
    return found;
  }
  return unwrap(await api.get(`/vehicles/${id}`));
}

export async function getCategories() {
  if (USE_DUMMY) return dummyCategories;
  return unwrap(await api.get("/categories"));
}
