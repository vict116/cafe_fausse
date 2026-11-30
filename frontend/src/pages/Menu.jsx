import { useEffect, useState } from "react";
import { getMenu } from "../api/client.js";
import { MENU } from "../data/menu.js";

const money = (n) => `$${Number(n).toFixed(2)}`;

// NFR-6: Shown only if the server can't be reached, so the menu is never blank.
const FALLBACK = MENU.map((s) => ({
  id: s.category,
  name: s.category,
  items: s.items.map((i) => ({ ...i, id: i.name })),
}));

export default function Menu() {
  const [categories, setCategories] = useState(null);

  useEffect(() => {
    let alive = true;
    getMenu()
      .then((d) => alive && setCategories(d.categories.length ? d.categories : FALLBACK))
      .catch(() => alive && setCategories(FALLBACK));
    return () => { alive = false; };
  }, []);

  return (
    <div className="page">
    {/* FR-5: Display the menu segmented into the following categories with specific items and prices*/}
      <h1>Menu</h1>
      {categories === null && <p>Loading the menu.</p>}
      {categories && categories.map((section) => (
        <section key={section.id} className="menu-section" aria-labelledby={`cat-${section.id}`}>
          <h2 id={`cat-${section.id}`}>{section.name}</h2>
          <ul className="menu-list">
            {section.items.map((item) => (
              <li key={item.id}>
                <div className="menu-item-head">
                  <span className="menu-item-name">{item.name}</span>
                  <span className="menu-item-price">{money(item.price)}</span>
                </div>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
