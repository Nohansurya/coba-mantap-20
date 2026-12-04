import api from "./api";

export async function getPublicStats() {
  const res = await api.get("/public/stats");
  return res.data?.data ?? res.data;
}

export async function getAdminDashboard() {
  const res = await api.get("/admin/dashboard");
  return res.data?.data ?? res.data;
}
