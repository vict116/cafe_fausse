# Café Fausse Web Application

React (JSX) frontend, Flask backend, PostgreSQL database.

```
frontend/   React + Vite (see frontend/README.md)
backend/    Flask API (models, booking logic, validation)
```

## Prerequisites

PostgreSQL, Node 18, Python 3.11

## 1. Database

```pgAdmin
createdb cafe_fausse        # created it in pgAdmin
```

## 2. Backend

```windows cmd terminal procedures
cd backend
python -m venv .env
source .env/bin/activate    # Windows: .env\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then edit DATABASE_URL, ADMIN_PASSWORD and SECRET_KEY
flask --app run init-db     # creates tables, the double-booking guard, and the starting menu
python run.py               # http://localhost:5000  (for debugging)
pytest                      # validation tests
```

## 3. Frontend

```windows cmd terminal procedures
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to port 5000)
```

## Admin area

Use `http://localhost:5173/admin` and sign in with `ADMIN_PASSWORD` from `backend/.env`.
(The page obviously isn't listed from the public site per non-requirement.)
- **Reservations:** upcoming bookings with guest contact details, a single-day filter, and Cancel
  (releases the table).
- **Menu:** add, edit, move, and delete items; add, rename, and delete categories. The public menu
  reads from the database, so edits show immediately.

There will be one shared password and a signed token which lasts 8 hours (kept in `sessionStorage`. 
Closing the screen will sign you out of the session).

## API

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `POST /api/reservations` | `time_slot` ("YYYY-MM-DDTHH:MM", restaurant local time), `guests`, `name`, `email`, `phone` (optional) | `201` with `message` and `reservation` | `400` invalid input, `409` fully booked |
| `POST /api/newsletter` | `email` | `201` subscribed, `200` already subscribed | `400` invalid email |
| `GET /api/menu` | | `200 { categories: [{ id, name, items }] }` | |
| `GET /api/health` | | `200` | |

Admin endpoints (all under `/api/admin`, token required except login):

| Endpoint | Purpose |
|---|---|
| `POST /login` `{ password }` | returns `{ token }`; send it as `Authorization: Bearer <token>` |
| `GET /reservations?date=YYYY-MM-DD` | list (no date = everything from today on, max 500) |
| `DELETE /reservations/<id>` | cancel |
| `POST /menu/categories`, `PATCH`/`DELETE /menu/categories/<id>` | category management (delete needs an empty category) |
| `POST /menu/items`, `PATCH`/`DELETE /menu/items/<id>` | item management (`category_id`, `name`, `description`, `price`) |

Sample test:

```bash
curl -X POST localhost:5000/api/reservations -H "Content-Type: application/json" \
  -d '{"time_slot":"2026-12-04T19:00","guests":4,"name":"Ada Lovelace","email":"ada@example.com"}'
```

## Booking rules

- 30 tables: each reservation holds one table for a fixed amount of the that is 2 hours from its start time.
- Overlaps are blocked by a Postgres exclusion constraint, so two simultaneous requests can never
  double-book a table. The app picks a random free table out of the 30 and retries if it was unable to.
- The start times: every 30 minutes, Mon to Sat 5:00 PM to 10:00 PM, Sun 5:00 PM to 8:00 PM (last seating is one
  hour before closing). Washington, DC local time is used.
- Rules live in the files: `backend/app/validation.py` and `frontend/src/config/restaurant.js`; 


