import Receipt from "../Receipt";
import { orderNumber, paymentLabel } from "../../utils/orders";
import { cents, formatLbp } from "../../utils/pos";
import { formatPrice } from "../../utils/storage";

// The order is saved: say the number, give the change, print, next customer
function PosDone({ order, onNew }) {
  const change = order.cashReceived === null ? 0 : cents(order.cashReceived - order.total);

  return (
    <div className="pos-done">
      <div className="pos-done-text">
        <p>{order.status === "ready" ? "Ready to hand over" : "The kitchen has it"}</p>
        <h2>{orderNumber(order.id)}</h2>
        <p>{order.name}, {order.estimate} minutes{order.wantedAt && `, wanted at ${order.wantedAt}`}</p>
        {change > 0 && (
          <p className="pos-change">
            <span>Change to give</span>
            <strong>{formatPrice(change)}</strong>
            <span>{formatLbp(change)}</span>
          </p>
        )}
        {!order.paid && <p className="pos-help">Not paid yet: collect {formatPrice(order.total)} ({paymentLabel(order.payment)}).</p>}
        <div className="pos-actions">
          <button onClick={() => window.print()}>Print the receipt</button>
          <button className="pos-primary" onClick={onNew} autoFocus>Next customer</button>
        </div>
      </div>
      <Receipt order={order} />
    </div>
  );
}

export default PosDone;
