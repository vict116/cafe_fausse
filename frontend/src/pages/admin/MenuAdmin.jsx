import { useCallback, useEffect, useState } from "react";
import { getMenu } from "../../api/client.js";
import {
  createCategory, renameCategory, deleteCategory, createItem, updateItem, deleteItem,
} from "../../api/admin.js";

function ItemForm({ initial, categories, onSave, onCancel }) {
  const [v, setV] = useState({
    category_id: initial.category_id,
    name: initial.name || "",
    description: initial.description || "",
    price: initial.price != null ? Number(initial.price).toFixed(2) : "",
  });
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const idp = `item-${initial.id || "new"}-${initial.category_id}`;

  return (
    <form className="item-form" onSubmit={(e) => { e.preventDefault(); onSave({ ...v, category_id: Number(v.category_id) }); }}>
      <div className="field">
        <label htmlFor={`${idp}-name`}>Name</label>
        <input id={`${idp}-name`} value={v.name} onChange={set("name")} maxLength={80} required />
      </div>
      <div className="field">
        <label htmlFor={`${idp}-price`}>Price (USD)</label>
        <input id={`${idp}-price`} value={v.price} onChange={set("price")} inputMode="decimal" placeholder="12.50" required />
      </div>
      <div className="field wide">
        <label htmlFor={`${idp}-desc`}>Description</label>
        <input id={`${idp}-desc`} value={v.description} onChange={set("description")} maxLength={300} />
      </div>
      {initial.id && (
        <div className="field">
          <label htmlFor={`${idp}-cat`}>Category</label>
          <select id={`${idp}-cat`} value={v.category_id} onChange={set("category_id")}>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
      )}
      <div className="form-actions">
        <button type="submit">Save</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function MenuAdmin({ onAuthError }) {
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // item id, or `new-${categoryId}`
  const [newCategory, setNewCategory] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getMenu();
      setMenu(data.categories);
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // Runs an admin action, then refreshes the menu. Returns true on success.
  async function run(action) {
    setError("");
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
      return false;
    }
  }

  async function addCategory(e) {
    e.preventDefault();
    if (await run(() => createCategory(newCategory))) setNewCategory("");
  }
  const rename = (c) => {
    const name = window.prompt("New category name", c.name);
    if (name && name.trim() !== c.name) run(() => renameCategory(c.id, name));
  };
  const removeCategory = (c) => {
    if (window.confirm(`Delete the category "${c.name}"?`)) run(() => deleteCategory(c.id));
  };
  const removeItem = (i) => {
    if (window.confirm(`Delete "${i.name}" from the menu?`)) run(() => deleteItem(i.id));
  };
  async function save(values, itemId) {
    const ok = await run(() => (itemId ? updateItem(itemId, values) : createItem(values)));
    if (ok) setEditing(null);
  }

  return (
    <section aria-labelledby="menu-h">
      <h1 id="menu-h">Menu</h1>
      <p>Changes appear on the public menu right away.</p>
      <p role="status" className="status error">{error}</p>
      {menu === null && !error && <p>Loading menu.</p>}

      {menu && menu.map((c) => (
        <section key={c.id} className="admin-category" aria-labelledby={`cat-${c.id}`}>
          <div className="category-head">
            <h2 id={`cat-${c.id}`}>{c.name}</h2>
            <button className="secondary" onClick={() => rename(c)}>Rename</button>
            <button className="secondary" onClick={() => removeCategory(c)}>Delete</button>
          </div>

          <ul className="admin-items">
            {c.items.map((i) => (
              <li key={i.id}>
                {editing === i.id ? (
                  <ItemForm initial={i} categories={menu} onCancel={() => setEditing(null)} onSave={(vals) => save(vals, i.id)} />
                ) : (
                  <div className="admin-item-row">
                    <div>
                      <strong>{i.name}</strong> <span className="menu-item-price">${i.price.toFixed(2)}</span>
                      {i.description && <p>{i.description}</p>}
                    </div>
                    <div className="row-actions">
                      <button className="secondary" onClick={() => setEditing(i.id)}>Edit</button>
                      <button className="secondary" onClick={() => removeItem(i)}>Delete</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {editing === `new-${c.id}` ? (
            <ItemForm initial={{ category_id: c.id }} categories={menu} onCancel={() => setEditing(null)} onSave={(vals) => save(vals, null)} />
          ) : (
            <button onClick={() => setEditing(`new-${c.id}`)}>Add item to {c.name}</button>
          )}
        </section>
      ))}

      <form className="toolbar" onSubmit={addCategory}>
        <div className="field">
          <label htmlFor="new-category">New category</label>
          <input id="new-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={60} />
        </div>
        <button type="submit" disabled={!newCategory.trim()}>Add category</button>
      </form>
    </section>
  );
}
