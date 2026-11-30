import api from "./api";

// GET /api/addons -> { addons: [...], dpPercent: ... }
export async function getAddons() {
  const res = await api.get("/addons");
  return {
    addons: res.data.data,
    dpPercent: res.data.dp_percent,
  };
}
