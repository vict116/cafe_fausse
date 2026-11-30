import { useCallback, useEffect, useState } from "react";
import { listReservations, cancelReservation } from "../../api/admin.js";
import { formatTime } from "../../config/restaurant.js";

const prettyDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export default function ReservationsAdmin({ onAuthError }) {
  const [date, setDate] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await listReservations(date);
      setRows(data.reservations);
    } catch (err) {
      if (err.status === 401) return onAuthError();
      setError(err.message);
    }
  }, [date, onAuthError]);

  useEffect(() => { load(); }, [load]);

  async function cancel(r) {
    const [d, t] = r.time_slot.split("T");
    const ok = window.confirm(
      `Cancel ${r.customer.name || r.customer.email}'s reservation on ${prettyDate(d)} at ${formatTime(t)}? Table ${r.table_number} will be released.`
    );
    if (!ok) return;
    try {
      await cancelReservation(r.id);
      await load();
    } catch (err) {
      if (err.status === 401) return onAuthError();
      setError(err.message);
    }
  }

  return (
    <section aria-labelledby="res-h">
      <h1 id="res-h">Reservations</h1>
      <div className="toolbar">
        <div className="field">
          <label htmlFor="res-date">Show a single day</label>
          <input id="res-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        {date && <button className="link-button" onClick={() => setDate("")}>Show all upcoming</button>}
      </div>

      <p role="status" className="status error">{error}</p>
      {rows === null && !error && <p>Loading reservations.</p>}
      {rows && rows.length === 0 && <p>{date ? "No reservations on this day." : "No upcoming reservations."}</p>}

      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="admin-table">
            <caption className="sr-only">{date ? `Reservations on ${prettyDate(date)}` : "Upcoming reservations"}</caption>
            <thead>
              <tr><th>Date</th><th>Time</th><th>Table</th><th>Guests</th><th>Guest</th><th>Contact</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const [d, t] = r.time_slot.split("T");
                return (
                  <tr key={r.id}>
                    <td>{prettyDate(d)}</td>
                    <td>{formatTime(t)}</td>
                    <td>{r.table_number}</td>
                    <td>{r.guests}</td>
                    <td>{r.customer.name}</td>
                    <td>
                      <a href={`mailto:${r.customer.email}`}>{r.customer.email}</a>
                      {r.customer.phone && <><br />{r.customer.phone}</>}
                    </td>
                    <td><button className="secondary" onClick={() => cancel(r)}>Cancel</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows && rows.length >= 500 && <p>Showing the first 500. Pick a single day to narrow the list.</p>}
    </section>
  );
}
