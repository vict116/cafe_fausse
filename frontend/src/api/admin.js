// Admin API calls. The token lives in sessionStorage, so closing the tab signs you out.
import { request } from "./client.js";

const KEY = "cf_admin_token";

export function getToken() {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
export function setToken(token) {
  try { token ? sessionStorage.setItem(KEY, token) : sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

const withAuth = (options = {}) => ({ ...options, headers: { Authorization: `Bearer ${getToken()}` } });
const json = (method, body) => withAuth({ method, body: JSON.stringify(body) });

export const login = (password) => request("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });

export const listReservations = (date) =>
  request(`/api/admin/reservations${date ? `?date=${encodeURIComponent(date)}` : ""}`, withAuth());
export const cancelReservation = (id) => request(`/api/admin/reservations/${id}`, withAuth({ method: "DELETE" }));

export const createCategory = (name) => request("/api/admin/menu/categories", json("POST", { name }));
export const renameCategory = (id, name) => request(`/api/admin/menu/categories/${id}`, json("PATCH", { name }));
export const deleteCategory = (id) => request(`/api/admin/menu/categories/${id}`, withAuth({ method: "DELETE" }));

export const createItem = (item) => request("/api/admin/menu/items", json("POST", item));
export const updateItem = (id, item) => request(`/api/admin/menu/items/${id}`, json("PATCH", item));
export const deleteItem = (id) => request(`/api/admin/menu/items/${id}`, withAuth({ method: "DELETE" }));
