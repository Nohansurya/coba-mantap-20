const configuredBaseUrl =
  import.meta.env.VITE_API_URL || "http://localhost:8000";
const baseUrl = configuredBaseUrl.replace(/\/+$/, "");
const apiBaseUrl = baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;

async function request(method, path, body) {
  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");

  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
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
};

export function extractErrors(error) {
  return {
    message: error.response?.data?.message || error.message,
    errors: error.response?.data?.errors || {},
  };
}

export default api;
