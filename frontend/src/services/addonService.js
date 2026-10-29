import api from './api'

// In-memory cache untuk addons (data master statis, tidak perlu di-fetch berulang kali pada setiap detail kendaraan)
let cachedAddonsPromise = null;

// GET /api/addons -> { data: [{ code, name, price_per_day }], dp_percent }
export async function getAddons() {
  if (!cachedAddonsPromise) {
    cachedAddonsPromise = api
      .get('/addons')
      .then((res) => ({
        addons: res.data.data,
        dpPercent: res.data.dp_percent,
      }))
      .catch((err) => {
        cachedAddonsPromise = null;
        throw err;
      });
  }
  return cachedAddonsPromise;
}
