const configuredBaseUrl =
  import.meta.env.VITE_API_URL || "http://localhost:8000";
const baseUrl = configuredBaseUrl.replace(/\/+$/, "");
const apiBaseUrl = baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;

async function request(method, path, body) {
  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  // Jangan pasang Content-Type jika body adalah FormData agar browser mengisi boundary secara otomatis
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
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
  delete: (path) => request("DELETE", path),
  baseUrl: apiBaseUrl,
  storageUrl: (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${baseUrl}/storage/${path.replace(/^\/+/, "")}`;
  },
};

export function extractErrors(error) {
  return {
    message: error.response?.data?.message || error.message,
    errors: error.response?.data?.errors || {},
  };
}

export default api;
