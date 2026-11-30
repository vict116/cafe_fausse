import { useMemo, useState } from "react";
import { createReservation } from "../api/client.js";
import { slotsForDate, formatTime, MAX_GUESTS } from "../config/restaurant.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pad = (n) => String(n).padStart(2, "0");

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const EMPTY = { date: "", time: "", guests: "2", name: "", email: "", phone: "" };

export default function Reservations() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null); // { type, message }
  const [busy, setBusy] = useState(false);

  const slots = useMemo(() => slotsForDate(form.date), [form.date]);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value, ...(field === "date" ? { time: "" } : {}) }));
  };

  function validate() {
    const e = {};
    if (!form.date) e.date = "Choose a date.";
    else if (form.date < todayString()) e.date = "Choose today or a future date.";
    if (!form.time) e.time = "Choose a time.";
    const guests = Number(form.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS)
      e.guests = `Enter between 1 and ${MAX_GUESTS} guests. For larger parties, call us.`;
    if (!form.name.trim()) e.name = "Enter your name.";
    if (!EMAIL_RE.test(form.email.trim())) e.email = "Enter an email address like name@example.com.";
    if (form.phone && form.phone.replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number or leave it blank.";
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setResult(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const data = await createReservation({
        time_slot: `${form.date}T${form.time}`,
        guests: Number(form.guests),
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
      });
      const table = data?.reservation?.table_number;
      setResult({
        type: "success",
        message: data?.message || `You're booked${table ? ` at table ${table}` : ""}. We look forward to seeing you.`,
      });
      setForm(EMPTY);
    } catch (err) {
      setResult({
        type: "error",
        message: err.status === 409
          ? "That time is fully booked. Please choose another time or date."
          : err.message,
      });
    } finally {
      setBusy(false);
    }
  }

  const field = (id, label, input, optional) => (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="optional"> (optional)</span>}</label>
      {input}
      {errors[id] && <p className="field-error" id={`${id}-error`}>{errors[id]}</p>}
    </div>
  );

  const aria = (id) => ({ "aria-invalid": !!errors[id], "aria-describedby": errors[id] ? `${id}-error` : undefined });

  return (
    <div className="page narrow">
      {/* FR-6: Include a form with specific fields indicated */}
      <h1>Reserve a table</h1>
      <p>Tables are held for two hours from your start time.</p>
      <form className="form" onSubmit={handleSubmit} noValidate>
        {field("date", "Date",
          <input id="date" type="date" min={todayString()} value={form.date} onChange={set("date")} {...aria("date")} />)}
        {field("time", "Time",
          <select id="time" value={form.time} onChange={set("time")} disabled={!form.date} {...aria("time")}>
            <option value="">{form.date ? "Select a time" : "Choose a date first"}</option>
            {slots.map((s) => (<option key={s} value={s}>{formatTime(s)}</option>))}
          </select>)}
        {field("guests", "Number of guests",
          <input id="guests" type="number" min="1" max={MAX_GUESTS} value={form.guests} onChange={set("guests")} {...aria("guests")} />)}
        {field("name", "Name",
          <input id="name" type="text" autoComplete="name" value={form.name} onChange={set("name")} {...aria("name")} />)}
        {field("email", "Email address",
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} {...aria("email")} />)}
        {field("phone", "Phone number",
          <input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} {...aria("phone")} />, true)}

        <button type="submit" className="button" disabled={busy}>{busy ? "Booking" : "Book table"}</button>
        {/* FR-9: Display a success message on booking or an error message if the time slot is fully booked */}
        <p role="status" className={`status ${result?.type || ""}`}>{result?.message}</p>
      </form>
    </div>
  );
}
