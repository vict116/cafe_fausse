import { useEffect, useRef } from "react";

// Modal image viewer (FR-13). Esc closes, arrow keys move between images.
export default function Lightbox({ items, index, onClose, onChange }) {
  const closeRef = useRef(null);
  const item = items[index];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % items.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + items.length) % items.length);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, items.length, onChange, onClose]);

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.alt} onClick={onClose}>
      <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
        {item.src ? (
          <img src={item.src} alt={item.alt} />
        ) : (
          <div className="placeholder large" role="img" aria-label={item.alt} />
        )}
        <p className="lightbox-caption">{item.caption}</p>
        <div className="lightbox-controls">
          <button onClick={() => onChange((index - 1 + items.length) % items.length)}>Previous</button>
          <button onClick={() => onChange((index + 1) % items.length)}>Next</button>
          <button ref={closeRef} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
