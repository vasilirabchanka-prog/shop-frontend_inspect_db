let backendUrl = "http://localhost:3000";

export async function loadConfig() {
  const res = await fetch("/config.json");
  const cfg = await res.json();
  backendUrl = cfg.backendUrl || backendUrl;
  return backendUrl;
}

export function getBackendUrl() {
  return backendUrl;
}

async function request(path, options = {}) {
  const url = `${backendUrl}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || res.statusText || "Request failed");
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export const api = {
  health: () => request("/api/health"),
  listCategories: () => request("/api/categories"),
  createCategory: (data) =>
    request("/api/categories", { method: "POST", body: JSON.stringify(data) }),
  deleteCategory: (id) =>
    request(`/api/categories/${id}`, { method: "DELETE" }),
  listProducts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== "" && v != null) q.set(k, v);
    });
    const qs = q.toString();
    return request(`/api/products${qs ? `?${qs}` : ""}`);
  },
  searchProducts: (body) =>
    request("/api/products/search", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  createProduct: (data) =>
    request("/api/products", { method: "POST", body: JSON.stringify(data) }),
  deleteProduct: (id) =>
    request(`/api/products/${id}`, { method: "DELETE" }),
};
