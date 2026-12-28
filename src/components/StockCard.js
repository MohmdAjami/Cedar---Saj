import { useState } from "react";
import { imageUrl } from "../utils/api";

// "out" = nothing left, "low" = time to buy more
export function stockLevel(item) {
  if (item.quantity <= 0) return "out";
  return item.quantity <= item.lowLevel ? "low" : "ok";
}

function StockCard({ item, isAdmin, onChange, onEdit, onDelete }) {
  const [amount, setAmount] = useState("1");
  const [asking, setAsking] = useState(false);
  const level = stockLevel(item);
  // The bar is full at three times the low level
  const percent = Math.min(100, (item.quantity / (item.lowLevel * 3 || 1)) * 100);
  const valid = Number(amount) > 0;

  return (
    <article className={`stock-card ${level}`}>
      <div className="stock-image">
        <img src={imageUrl(item.image)} alt={item.name} loading="lazy" />
        {level !== "ok" && <span className="stock-badge">{level === "out" ? "Out of stock" : "Low"}</span>}
      </div>
      <div className="stock-body">
        <h3>{item.name}</h3>
        <p><strong>{item.quantity}</strong> {item.unit}</p>
        <div className="stock-bar" data-tip={`Low at ${item.lowLevel} ${item.unit}`}>
          <div style={{ width: `${percent}%` }} />
        </div>
        <div className="stock-actions">
          <button data-tip="Used or thrown away" aria-label={`Use ${item.name}`} disabled={!valid} onClick={() => onChange(item, -Number(amount))}>−</button>
          <input
            type="number" min="0" step="any" value={amount} aria-label={`Quantity of ${item.name}`}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button data-tip="Arrived" aria-label={`Add ${item.name}`} disabled={!valid} onClick={() => onChange(item, Number(amount))}>+</button>
        </div>
        {isAdmin && (
          <div className="stock-links">
            {asking ? (
              <>
                <button className="danger" onClick={() => onDelete(item.id)}>Yes, delete</button>
                <button onClick={() => setAsking(false)}>Keep</button>
              </>
            ) : (
              <>
                <button onClick={() => onEdit(item)}>Edit</button>
                <button onClick={() => setAsking(true)}>Delete</button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default StockCard;
