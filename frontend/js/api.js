const API_BASE = "/api";
const TOKEN_KEY = "mvt_token";
const USER_KEY = "mvt_user";

function authHeader() {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) Object.assign(headers, authHeader());

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (!location.pathname.endsWith("/login.html")) {
      window.location.replace("/login.html");
    }
    throw new Error("Session expired. Please sign in again.");
  }

  if (res.status === 204) return null;

  let data = null;
  try { data = await res.json(); } catch (_) {}

  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

const Api = {
  TOKEN_KEY,
  USER_KEY,
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),
  search: (q) => request(`/movies/search?q=${encodeURIComponent(q)}`),
  list: () => request("/movies"),
  add: (payload) => request("/movies", { method: "POST", body: payload }),
  update: (id, payload) => request(`/movies/${id}`, { method: "PUT", body: payload }),
  remove: (id) => request(`/movies/${id}`, { method: "DELETE" }),
  noteList: () => request("/notes"),
  noteCreate: (payload) => request("/notes", { method: "POST", body: payload }),
  noteUpdate: (id, payload) => request(`/notes/${id}`, { method: "PUT", body: payload }),
  noteDelete: (id) => request(`/notes/${id}`, { method: "DELETE" }),
  adminListUsers: () => request("/admin/users"),
  adminResetPassword: (id, password) => request(`/admin/users/${id}/password`, { method: "PATCH", body: { password } }),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: "DELETE" }),
};
