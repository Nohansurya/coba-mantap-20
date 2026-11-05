import api from "./api";

const STORAGE_KEY = "prognet_cache_addons";
const ADDONS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

let cachedAddonsPromise = null;

function readStorage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== "number") return null;
    if (Date.now() - parsed.timestamp > ADDONS_CACHE_TTL_MS) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {}
}

export function getCachedAddons() {
  return readStorage();
}

// GET /api/addons -> { addons: [...], dpPercent: ... }
export async function getAddons() {
  const stored = readStorage();
  if (stored) {
    return stored;
  }

  if (!cachedAddonsPromise) {
    cachedAddonsPromise = api
      .get("/addons")
      .then((res) => {
        const payload = {
          addons: res.data.data,
          dpPercent: res.data.dp_percent,
        };
        writeStorage(payload);
        return payload;
      })
      .catch((err) => {
        cachedAddonsPromise = null;
        throw err;
      });
  }
  return cachedAddonsPromise;
}
