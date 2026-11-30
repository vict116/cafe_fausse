import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { login, getToken, setToken } from "../../api/admin.js";
import ReservationsAdmin from "./ReservationsAdmin.jsx";
import MenuAdmin from "./MenuAdmin.jsx";

function SignIn({ onSuccess, notice }) {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState(notice);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { token } = await login(password);
      setToken(token);
      onSuccess();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <h1>Staff sign in</h1>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password"
                 value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="button" disabled={busy || !password}>{busy ? "Signing in" : "Sign in"}</button>
        <p role="status" className="status error">{message}</p>
      </form>
    </div>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState(() => !!getToken());
  const [tab, setTab] = useState("reservations");
  const [notice, setNotice] = useState("");

  // Keep the admin area out of search results.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const signOut = useCallback((message = "") => {
    setToken(null);
    setNotice(message);
    setAuthed(false);
  }, []);
  const onAuthError = useCallback(() => signOut("Your session ended. Please sign in again."), [signOut]);

  if (!authed) return <SignIn notice={notice} onSuccess={() => { setNotice(""); setAuthed(true); }} />;

  return (
    <>
      <header className="site-header">
        <span className="wordmark">Café Fausse staff</span>
        <nav aria-label="Admin" className="admin-nav">
          <button className={`tab ${tab === "reservations" ? "active" : ""}`} aria-current={tab === "reservations"}
                  onClick={() => setTab("reservations")}>Reservations</button>
          <button className={`tab ${tab === "menu" ? "active" : ""}`} aria-current={tab === "menu"}
                  onClick={() => setTab("menu")}>Menu</button>
          <Link to="/">View site</Link>
          <button className="link-button" onClick={() => signOut()}>Sign out</button>
        </nav>
      </header>
      <main className="page">
        {tab === "reservations" ? <ReservationsAdmin onAuthError={onAuthError} /> : <MenuAdmin onAuthError={onAuthError} />}
      </main>
    </>
  );
}
