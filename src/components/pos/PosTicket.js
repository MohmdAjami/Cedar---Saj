import { useContext, useState } from "react";
import axios from "axios";
import { AuthContext } from "../../context/AuthContext";
import { API, withToken } from "../../utils/api";
import { itemsText } from "../../utils/orders";
import { linePrice } from "../../utils/pos";
import { formatPrice } from "../../utils/storage";

const METHODS = [
  { value: "counter", label: "Walk-in" },
  { value: "pickup", label: "Pick-up" },
  { value: "delivery", label: "Delivery" },
];
const DISCOUNTS = [0, 5, 10, 20, 50, 100];

// The paper ticket: who the order is for, what is in it, and how much it costs
function PosTicket({ order, totals, held, error, locked, openKey, onChange, onQty, onOpen, onHold, onResume, onClear, onPay }) {
  const { user } = useContext(AuthContext);
  const [known, setKnown] = useState(""); // the phone number of a returning customer
  const [clearing, setClearing] = useState(false);
  const isPhoneOrder = order.method !== "counter";
  const isEmpty = order.lines.length === 0;

  const handleChange = (e) => onChange({ [e.target.name]: e.target.value });

  // Fill in the name and the address of a customer who ordered before
  const findCustomer = async (e) => {
    const phone = e.target.value;
    onChange({ phone });
    setKnown("");
    if (phone.replace(/[^0-9]/g, "").length < 8) return;
    try {
      const res = await axios.get(`${API}/customers`, { ...withToken(user), params: { phone } });
      if (!res.data) return;
      setKnown(phone);
      // The answer takes a moment: keep what the cashier did in the meantime
      onChange((current) => (current.phone !== phone ? {} : {
        name: current.name || res.data.name, address: current.address || res.data.address,
      }));
    } catch (err) {
      console.log(err); // the cashier can still type the name
    }
  };

  return (
    <aside className="pos-side">
      {held.length > 0 && !locked && (
        <div className="pos-held">
          <span>On hold</span>
          {held.map((o) => (
            <button key={o.heldAt} onClick={() => onResume(o)}>
              {o.name || itemsText(o.lines.reduce((sum, l) => sum + l.qty, 0))}
            </button>
          ))}
        </div>
      )}

      <fieldset className="pos-ticket" disabled={locked}>
        <div className="pos-methods">
          {METHODS.map((m) => (
            <button key={m.value} type="button" aria-pressed={order.method === m.value} onClick={() => onChange({ method: m.value })}>{m.label}</button>
          ))}
        </div>

        <div className="pos-customer">
          {isPhoneOrder && (
            <input name="phone" type="tel" value={order.phone} onChange={findCustomer} placeholder="Phone number" aria-label="Phone number" maxLength="30" />
          )}
          <input name="name" value={order.name} onChange={handleChange} placeholder={isPhoneOrder ? "Name" : "Name to call (optional)"} aria-label="Customer name" maxLength="100" />
          {order.method === "delivery" && (
            <input className="wide" name="address" value={order.address} onChange={handleChange} placeholder="Street, building, floor" aria-label="Delivery address" maxLength="255" />
          )}
          {isPhoneOrder && (
            <label className="wide">
              Ready at
              <input name="wantedAt" type="time" value={order.wantedAt} onChange={handleChange} aria-label="Ready at" />
              <small>{order.wantedAt ? "" : "Empty means as soon as possible"}</small>
            </label>
          )}
          {known && known === order.phone && <p className="wide">This customer ordered before.</p>}
        </div>

        <ul className="pos-lines">
          {isEmpty && <li className="pos-empty">Tap a dish to start the order.</li>}
          {order.lines.map((line) => (
            <li key={line.key} className={line.key === openKey ? "open" : ""}>
              <div className="pos-qty">
                <button type="button" onClick={() => onQty(line, -1)} aria-label={`One less ${line.name}`}>−</button>
                <b>{line.qty}</b>
                <button type="button" onClick={() => onQty(line, 1)} aria-label={`One more ${line.name}`}>+</button>
              </div>
              <button type="button" className="pos-line" onClick={() => onOpen(line.key)} aria-label={`Change ${line.name}`}>
                <span className="pos-line-name">{line.name}</span>
                {line.without.length > 0 && <span className="pos-out">Without {line.without.join(", ").toLowerCase()}</span>}
                {line.extras.map((extra) => <span className="pos-add" key={extra.id}>Add {extra.name.toLowerCase()}</span>)}
                {[...line.requests, line.note].filter((n) => n).map((n) => <span className="pos-ask" key={n}>{n}</span>)}
                {line.without.length + line.extras.length + line.requests.length === 0 && !line.note && <span className="pos-hint">Change</span>}
              </button>
              <span className="pos-line-price">{formatPrice(linePrice(line) * line.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="pos-bottom">
          {!isEmpty && (
            <div className="pos-more">
              <input name="notes" value={order.notes} onChange={handleChange} placeholder="Note for the whole order" aria-label="Order note" maxLength="255" />
              <select value={order.discount} onChange={(e) => onChange({ discount: Number(e.target.value) })} aria-label="Discount">
                {DISCOUNTS.map((d) => <option key={d} value={d}>{d === 0 ? "No discount" : d === 100 ? "Free" : `${d}% off`}</option>)}
              </select>
            </div>
          )}
          {(totals.discount > 0 || totals.delivery > 0) && (
            <p><span>Dishes</span><span>{formatPrice(totals.subtotal)}</span></p>
          )}
          {totals.discount > 0 && <p><span>Discount {order.discount}%</span><span>−{formatPrice(totals.discount)}</span></p>}
          {totals.delivery > 0 && <p><span>Delivery</span><span>{formatPrice(totals.delivery)}</span></p>}
          <p className="pos-total"><span>Total</span><strong>{formatPrice(totals.total)}</strong></p>
          {error && <p className="pos-error" role="alert">{error}</p>}

          {clearing ? (
            <div className="pos-actions">
              <button type="button" onClick={() => setClearing(false)}>Keep it</button>
              <button type="button" className="danger" onClick={() => { setClearing(false); onClear(); }}>Yes, delete the order</button>
            </div>
          ) : (
            <div className="pos-actions">
              <button type="button" disabled={isEmpty} onClick={() => setClearing(true)}>Clear</button>
              <button type="button" disabled={isEmpty} onClick={onHold}>Hold</button>
              <button type="button" className="pos-primary" disabled={isEmpty} onClick={onPay}>Payment</button>
            </div>
          )}
        </div>
      </fieldset>
    </aside>
  );
}

export default PosTicket;
