import { useState, useCallback } from "react";
import Lightbox from "../components/Lightbox.jsx";

// FR-12: Display a collection of high-resolution images.
// Items without `src` render as colored placeholders.
const IMAGES = [
  { src: "src/images/gallery-cafe-interior.webp", alt: "Dining room at Café Fausse", caption: "The dining room" },
  { src: "src/images/gallery-bar.webp", alt: "Bar and wine shelves", caption: "The bar" },
  { src: "src/images/gallery-salmon.webp", alt: "Plated grilled salmon", caption: "Grilled Salmon" },
  { src: "src/images/gallery-ribeye-steak.webp", alt: "Ribeye steak with garlic mashed potatoes", caption: "Ribeye Steak" },
  { src: "src/images/gallery-tiramisu.webp", alt: "Tiramisu on a plate", caption: "Tiramisu" },
  { src: "src/images/gallery-brushetta.webp", alt: "Chefs working in the kitchen", caption: "Brushetta" },
  { src: "src/images/gallery-special-event.webp", alt: "Private dinner event", caption: "Special events" },
  { src: "src/images/gallery-kitchen.webp", alt: "Chefs working in the kitchen", caption: "Behind the scenes" },
];

// FR-14
const AWARDS = [
  "Culinary Excellence Award, 2022",
  "Restaurant of the Year, 2023",
  "Best Fine Dining Experience, Foodie Magazine, 2023",
];
const REVIEWS = [
  { quote: "\"Exceptional ambiance and unforgettable flavors.\"", source: "-- Gourmet Review" },
  { quote: "\"A must-visit restaurant for food enthusiasts.\"", source: "-- The Daily Bite" },
];

// FR-13: Implement a lightbox feature for enlarged image viewing.
export default function Gallery() {
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <div className="page">
      <h1>Gallery</h1>
      <ul className="gallery-grid">
        {IMAGES.map((img, i) => (
          <li key={img.caption}>
            <button className="tile" onClick={() => setOpen(i)} aria-label={`Enlarge: ${img.alt}`}>
              {img.src ? <img src={img.src} alt="" loading="lazy" /> : <span className={`placeholder tone-${i % 4}`} />}
              <span className="tile-caption">{img.caption}</span>
            </button>
          </li>
        ))}
      </ul>

      {/* FR-14: Include a section highlighting awards and positive reviews. */}
      <div className="recognition">
        <section aria-labelledby="awards-h">
          <h2 id="awards-h">Awards</h2>
          <ul className="plain">{AWARDS.map((a) => (<li key={a}>{a}</li>))}</ul>
        </section>
        <section aria-labelledby="reviews-h">
          <h2 id="reviews-h">What guests say</h2>
          {REVIEWS.map((r) => (
            <figure key={r.source}>
              <blockquote>{r.quote}</blockquote>
              <figcaption>{r.source}</figcaption>
            </figure>
          ))}
        </section>
      </div>

      {open !== null && <Lightbox items={IMAGES} index={open} onClose={close} onChange={setOpen} />}
    </div>
  );
}
