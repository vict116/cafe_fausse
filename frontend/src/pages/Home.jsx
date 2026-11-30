import { Link } from "react-router-dom";
import { RESTAURANT } from "../config/restaurant.js";

export default function Home() {
  return (
    <>
      <section className="hero">
      {/* FR-1: Display Café Fausse’s name prominently. */}
        <h1 className="hero-title">{RESTAURANT.name}</h1>
        <p className="hero-lede">
          Traditional Italian flavors with a modern kitchen, served in the heart of Washington, DC.
        </p>
        <Link className="button" to="/reservations">Reserve a table</Link>
      </section>

      {/* FR-3: Include high-quality images and a consistent theme. */}
      <img className="banner" src="src/images/home-cafe-fausse.webp" alt="Café Fausse dining room" />

      <section className="info-grid" aria-label="Visit us">
        <div>
          <h2>Find us</h2>
          <address>
            {RESTAURANT.addressLines.map((l) => (<span key={l}>{l}<br /></span>))}
            <a href={`tel:${RESTAURANT.phone.replace(/\D/g, "")}`}>{RESTAURANT.phone}</a>
          </address>
        </div>
        <div>
          {/* FR-2: how contact information and hours: */}  
          <h2>Hours</h2>
          <dl className="hours">
            {RESTAURANT.hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
