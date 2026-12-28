import { useState } from "react";
import { cashChoices, cents, formatLbp, LBP_RATE } from "../../utils/pos";
import { formatPrice } from "../../utils/storage";

const LATER = { counter: "When the food is ready", pickup: "At pick-up", delivery: "To the driver" };

// How the order is paid: cash in dollars or pounds, or Whish, now or later
function PosPay({ order, totals, sending, error, onBack, onSend }) {
  const { total } = totals;
  const [payment, setPayment] = useState("cash");
  const [now, setNow] = useState(order.method === "counter"); // phone orders pay when they get the food
  const [dollars, setDollars] = useState("");
  const [pounds, setPounds] = useState("");
  const [paymentRef, setPaymentRef] = useState("");

  const received = cents(Number(dollars || 0) + Number(pounds || 0) / LBP_RATE);
  const change = cents(received - total);
  const needsCash = now && payment === "cash";
  const enough = !needsCash || received >= total;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!enough || sending) return;
    onSend({ payment, paid: now, received: needsCash ? received : undefined, paymentRef: now ? paymentRef : "" });
  };

  return (
    <form className="pos-sheet pos-pay" onSubmit={handleSubmit}>
      <header>
        <button type="button" onClick={onBack}>Back to the order</button>
        <div className="pos-due">
          <strong>{formatPrice(total)}</strong>
          <span>{formatLbp(total)}</span>
        </div>
      </header>

      <div className="pos-pair">
        <button type="button" className="pay-cash" aria-pressed={payment === "cash"} onClick={() => setPayment("cash")}>Cash</button>
        <button type="button" className="pay-whish" aria-pressed={payment === "whish"} onClick={() => setPayment("whish")}>Whish</button>
      </div>
      <div className="pos-pair small">
        <button type="button" aria-pressed={now} onClick={() => setNow(true)}>Pays now</button>
        <button type="button" aria-pressed={!now} onClick={() => setNow(false)}>{LATER[order.method]}</button>
      </div>

      {needsCash && (
        <section>
          <h3>Cash received</h3>
          <div className="pos-notes">
            {cashChoices(total).map((amount) => (
              <button type="button" key={amount} aria-pressed={received === amount} onClick={() => { setDollars(String(amount)); setPounds(""); }}>
                {amount === total ? "Exact" : `$${amount}`}
              </button>
            ))}
          </div>
          <div className="pos-received">
            <label>Dollars<input type="number" min="0" step="0.01" value={dollars} onChange={(e) => setDollars(e.target.value)} autoFocus /></label>
            <label>Lebanese pounds<input type="number" min="0" step="any" value={pounds} onChange={(e) => setPounds(e.target.value)} /></label>
          </div>
          <p className={received > 0 && !enough ? "pos-change short" : "pos-change"} aria-live="polite">
            <span>{received > 0 && !enough ? "Still missing" : "Change to give"}</span>
            <strong>{formatPrice(received > 0 ? Math.abs(change) : 0)}</strong>
            <span>{formatLbp(received > 0 ? Math.abs(change) : 0)}</span>
          </p>
        </section>
      )}

      {now && payment === "whish" && (
        <section>
          <h3>Whish transfer</h3>
          <input type="text" value={paymentRef} maxLength="50" onChange={(e) => setPaymentRef(e.target.value)} placeholder="Transfer number (optional)" aria-label="Transfer number" autoFocus />
          <p className="pos-help">Wait for the Whish notification on the restaurant phone before you confirm.</p>
        </section>
      )}

      {error && <p className="pos-error" role="alert">{error}</p>}
      <button type="submit" className="pos-primary pos-send" disabled={!enough || sending}>
        {sending ? "Sending..." : now ? `Take ${formatPrice(total)} and send to the kitchen` : "Send to the kitchen, not paid yet"}
      </button>
    </form>
  );
}

export default PosPay;
