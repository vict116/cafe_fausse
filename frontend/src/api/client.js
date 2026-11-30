// Thin fetch wrapper. Errors always carry a user-friendly message (NFR-6).
const BASE = import.meta.env.VITE_API_URL || "";

export async function request(path, options = {}) {
  const { headers, ...rest } = options;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...rest,
      headers: { "Content-Type": "application/json", ...headers },
    });
  } catch {
    throw new Error("We can't reach the server right now. Please check your connection and try again.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok) {
    const err = new Error(data?.error || "Something went wrong. Please try again.");
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * POST /api/reservations
 * body: { time_slot: "YYYY-MM-DDTHH:MM", guests, name, email, phone? }
 * 201:  { message, reservation: { id, table_number, time_slot } }
 * 409:  { error }  time slot fully booked
 * 400:  { error }  validation problem
 */
export const createReservation = (payload) =>
  request("/api/reservations", { method: "POST", body: JSON.stringify(payload) });

/** POST /api/newsletter  body: { email }  ->  { message } */
export const subscribeNewsletter = (email) =>
  request("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) });

/** GET /api/menu  ->  { categories: [{ id, name, items: [{ id, name, description, price }] }] } */
export const getMenu = () => request("/api/menu");
