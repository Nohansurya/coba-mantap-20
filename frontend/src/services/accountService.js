import api from "./api";

export async function getProfile() {
  const res = await api.get("/me/profile");
  return res.data;
}

export async function updateProfile(payload) {
  const res = await api.put("/me", payload);
  return res.data;
}

export async function deleteAccount(password) {
  const res = await api.delete("/me", { password });
  return res.data;
}
