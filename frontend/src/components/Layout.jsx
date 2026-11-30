import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import NewsletterForm from "./NewsletterForm.jsx";
import { RESTAURANT } from "../config/restaurant.js";

const LINKS = [
  { to: "/menu", label: "Menu" },
  { to: "/reservations", label: "Reservations" },
  { to: "/about", label: "About Us" },
  { to: "/gallery", label: "Gallery" },
];

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <Link to="/" className="wordmark">{RESTAURANT.name}</Link>
        <nav aria-label="Primary">
          <ul className="nav-list">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={({ isActive }) => (isActive ? "active" : undefined)}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <p className="footer-name">{RESTAURANT.name}</p>
            <p>{RESTAURANT.addressLines.join(", ")}</p>
            <p>{RESTAURANT.phone}</p>
          </div>
          <div>
            <h2 className="footer-heading">Newsletter</h2>
            <NewsletterForm />
          </div>
        </div>
      </footer>
    </>
  );
}
