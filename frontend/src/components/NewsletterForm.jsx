import { useState } from "react";
import { subscribeNewsletter } from "../api/client.js";
// FR-15: Implement a newsletter subscription form with email validation and submission handling.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState(null); // { type: "success" | "error", message }
  const [busy, setBusy] = useState(false);

  // FR-16: Ensure submitted emails are stored in a backend database for future marketing purposes.
  async function handleSubmit(e) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus({ type: "error", message: "Enter an email address like name@example.com." });
      return;
    }
    setBusy(true);
    try {
      const data = await subscribeNewsletter(email.trim());
      setStatus({ type: "success", message: data?.message || "You're on the list." });
      setEmail("");
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="newsletter" onSubmit={handleSubmit} noValidate>
      <label htmlFor="newsletter-email">Email address</label>
      <div className="newsletter-row">
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          aria-describedby="newsletter-status"
        />
        <button type="submit" disabled={busy}>{busy ? "Subscribing" : "Subscribe"}</button>
      </div>
      <p id="newsletter-status" role="status" className={`status ${status?.type || ""}`}>
        {status?.message}
      </p>
    </form>
  );
}
