// Konfigurasi Base URL:
// Di mode development dengan Vite proxy, request relatif (/api) langsung diteruskan ke backend
// tanpa memicu CORS Preflight (OPTIONS request).
const rawBaseUrl = import.meta.env.VITE_API_URL || "";
const configuredBaseUrl = rawBaseUrl.includes("//localhost:")
  ? rawBaseUrl.replace("//localhost:", "//127.0.0.1:")
  : rawBaseUrl;

const baseUrl = configuredBaseUrl.replace(/\/+$/, "");
const apiBaseUrl = baseUrl ? (baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`) : "/api";

async function request(method, path, body) {
  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  // Jangan pasang Content-Type jika body adalah FormData agar browser mengisi boundary secara otomatis
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  // Route GET publik tidak memerlukan Authorization header.
  // Menghapus Authorization pada GET publik mengubahnya menjadi "CORS Simple Request",
  // sehingga browser TIDAK LAGI mengirim request OPTIONS (preflight) yang membebani server dev.
  const isPublicGet =
    method === "GET" &&
    (path.startsWith("/vehicles") ||
      path.startsWith("/categories") ||
      path.startsWith("/addons")) &&
    !path.startsWith("/admin");

  if (token && !isPublicGet) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });
  const responseBody = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      responseBody?.message || `Permintaan gagal (${response.status}).`,
    );
    error.response = { status: response.status, data: responseBody };
    throw error;
  }

  return { data: responseBody };
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path, body) => request("DELETE", path, body),
  baseUrl: apiBaseUrl,
  storageUrl: (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    const baseOrigin = baseUrl ? baseUrl.replace(/\/api\/?$/, "") : "";
    return `${baseOrigin}/storage/${path.replace(/^\/+/, "")}`;
  },
};

export function extractErrors(error) {
  return {
    message: error.response?.data?.message || error.message,
    errors: error.response?.data?.errors || {},
  };
}

export default api;
