# Café Fausse: Frontend

React (JSX) + Vite. Styling is plain CSS (Flexbox/Grid).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
```

In dev, Vite proxies `/api/*` to `http://localhost:5000` (the Flask server).
For production, copy `.env.example` to `.env` and set `VITE_API_URL`, then `npm run build`.

## Structure

- `src/pages/`: Home, Menu, Reservations, About, Gallery
- `src/pages/admin/`: staff area at `/admin` (sign-in, reservations, menu management)
- `src/components/`: Layout (nav and footer), NewsletterForm, Lightbox
- `src/config/restaurant.js`: address, hours, slot rules (edit assumptions here)
- `src/data/menu.js`: fallback menu, shown only if the API is unreachable (the live menu comes from `GET /api/menu`)
- `src/api/client.js`: public backend calls and the API contract; `src/api/admin.js`: admin calls

## Backend contract (what Flask must implement)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `POST /api/reservations` | `{ time_slot: "YYYY-MM-DDTHH:MM", guests, name, email, phone }` | `201 { message, reservation: { id, table_number, time_slot } }` | `409 { error }` fully booked, `400 { error }` invalid |
| `POST /api/newsletter` | `{ email }` | `201 { message }` | `400 { error }` invalid email |

## To do

- Add real photos (`/public/images`) and set `src` in `Gallery.jsx`; add a hero image on Home (FR-3)
- Fill in the founder biographies in `About.jsx`
