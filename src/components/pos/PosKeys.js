import { useEffect, useRef, useState } from "react";
import { CATEGORIES } from "../../utils/menu";
import { formatPrice } from "../../utils/storage";

const GROUPS = [...CATEGORIES, "Extras"];
const colorOf = (category) => "key-" + category.toLowerCase().replace(/ /g, "-");

// The keys of the till. Typing anywhere searches, Enter adds the first result.
function PosKeys({ dishes, qtyOf, canAdd, onAdd }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const focusSearch = (e) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
      if (!typing && /^[a-z0-9]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) inputRef.current.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const names = [...new Set(dishes.map((dish) => dish.category))];
  const groups = [...GROUPS.filter((name) => names.includes(name)), ...names.filter((name) => !GROUPS.includes(name))];
  const word = search.trim().toLowerCase();
  const shown = dishes
    .filter((dish) => (word ? (dish.name + " " + dish.arabic).toLowerCase().includes(word) : category === "All" || dish.category === category))
    .sort((a, b) => groups.indexOf(a.category) - groups.indexOf(b.category));

  const handleKey = (e) => {
    if (e.key === "Escape") setSearch("");
    if (e.key === "Enter" && word && shown.length > 0) {
      onAdd(shown[0]);
      setSearch("");
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        className="pos-search"
        type="text"
        value={search}
        placeholder="Type a dish, then press Enter"
        aria-label="Search a dish"
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={handleKey}
      />
      <div className="pos-groups">
        {["All", ...groups].map((name) => (
          <button
            key={name}
            className={`${colorOf(name)}${category === name && !word ? " active" : ""}`}
            onClick={() => { setCategory(name); setSearch(""); }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="pos-keys">
        {shown.map((dish) => {
          const qty = qtyOf(dish.id);
          const left = dish.stock === null ? null : dish.stock - qty;
          return (
            <button key={dish.id} className={`pos-key ${colorOf(dish.category)}`} disabled={!canAdd(dish)} onClick={() => onAdd(dish)}>
              <span className="pos-key-name">{dish.name}</span>
              <span className="pos-key-price">{formatPrice(dish.price)}</span>
              {left !== null && left < 13 && <span className="pos-key-left">{left > 0 ? `${left} left` : "None left"}</span>}
              {qty > 0 && <b key={qty}>{qty}</b>}
            </button>
          );
        })}
        {shown.length === 0 && <p>No dish has this name. Press Escape to see all of them.</p>}
      </div>
    </>
  );
}

export default PosKeys;
