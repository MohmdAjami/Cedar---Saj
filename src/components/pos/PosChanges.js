import { linePrice, requestsFor } from "../../utils/pos";
import { formatPrice } from "../../utils/storage";

// "Without tomato, add cheese, well done": the changes of one line of the ticket
function PosChanges({ line, dish, extras, onChange, onSplit, onClose }) {
  const ingredients = dish?.ingredients ? dish.ingredients.split(",") : [];
  const isDrink = line.category === "Drinks" || line.category === "Soft Drinks";

  const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const toggleExtra = (extra) => {
    const exists = line.extras.some((e) => e.id === extra.id);
    onChange({
      extras: exists
        ? line.extras.filter((e) => e.id !== extra.id)
        : [...line.extras, { id: extra.id, name: extra.name, price: extra.price }],
    });
  };

  return (
    <div className="pos-sheet">
      <header>
        <h2>{line.name}</h2>
        <span>{formatPrice(linePrice(line))}</span>
        <button className="pos-primary" onClick={onClose}>Done</button>
      </header>

      {line.qty > 1 && (
        <p className="pos-split">
          These changes are for all {line.qty}.
          <button onClick={onSplit}>Change only one of them</button>
        </p>
      )}

      {ingredients.length > 0 && (
        <section>
          <h3>Leave out</h3>
          <div className="pos-chips out">
            {ingredients.map((name) => (
              <button key={name} aria-pressed={line.without.includes(name)} onClick={() => onChange({ without: toggle(line.without, name) })}>
                {name}
              </button>
            ))}
          </div>
        </section>
      )}

      {!isDrink && line.category !== "Extras" && extras.length > 0 && (
        <section>
          <h3>Add</h3>
          <div className="pos-chips add">
            {extras.map((extra) => (
              <button key={extra.id} aria-pressed={line.extras.some((e) => e.id === extra.id)} onClick={() => toggleExtra(extra)}>
                {extra.name} <small>+{formatPrice(extra.price)}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3>Requests</h3>
        <div className="pos-chips ask">
          {requestsFor(line.category).map((name) => (
            <button key={name} aria-pressed={line.requests.includes(name)} onClick={() => onChange({ requests: toggle(line.requests, name) })}>
              {name}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={line.note}
          maxLength="100"
          placeholder="Anything else, for example: cut in four"
          aria-label="Another request"
          onChange={(e) => onChange({ note: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && onClose()}
        />
      </section>
    </div>
  );
}

export default PosChanges;
