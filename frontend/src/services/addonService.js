import api from './api'

// GET /api/addons -> { data: [{ code, name, price_per_day }], dp_percent }
export async function getAddons() {
  const res = await api.get('/addons')
  return { addons: res.data.data, dpPercent: res.data.dp_percent }
}
