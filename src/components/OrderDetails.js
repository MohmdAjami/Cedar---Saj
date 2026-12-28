import { useEffect } from "react";
import CloseIcon from "@mui/icons-material/Close";
import Receipt from "./Receipt";
import { countItems, itemsText, methodLabel, orderNumber, paymentLabel, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";

// The full order in a panel on the right. The buttons are sent as children,
// because the cashier and the admin do not have the same ones.
function OrderDetails({ order, onClose, onPay, children }) {
  useEffect(() => {
    const closeOnEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="drawer-back" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${orderNumber(order.id)}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h2>{orderNumber(order.id)}</h2>
          <span className={`pill ${order.status}`}>{statusLabel(order.status, order.method)}</span>
          <button className="drawer-close" onClick={onClose} aria-label="Close" autoFocus><CloseIcon /></button>
        </header>

        <div className="drawer-body">
          {order.notes && <p className="order-note"><strong>Note:</strong> {order.notes}</p>}

          <h3>{itemsText(countItems(order))}</h3>
          <ul className="drawer-items">
            {order.items.map((item) => (
              <li key={item.id}>
                <b>{item.qty}×</b>
                <span>{item.name}{item.notes && <em className="item-notes">{item.notes}</em>}</span>
                <span className="muted">{formatPrice(item.price * item.qty)}</span>
              </li>
            ))}
            {order.discount > 0 && (
              <li><b /><span>Discount</span><span className="muted">−{formatPrice(order.discount)}</span></li>
            )}
            {order.deliveryFee > 0 && (
              <li><b /><span>Delivery</span><span className="muted">{formatPrice(order.deliveryFee)}</span></li>
            )}
          </ul>
          <p className="drawer-total">
            <span>Total <span className={order.paid ? "paid-mark" : "paid-mark no"}>{paymentLabel(order.payment)}, {order.paid ? "paid" : "not paid"}</span></span>
            <strong>{formatPrice(order.total)}</strong>
          </p>

          {order.cashReceived !== null && (
            <p className="muted">Received {formatPrice(order.cashReceived)}, change {formatPrice(order.cashReceived - order.total)}</p>
          )}
          {order.paymentRef && <p className="muted">Transfer number {order.paymentRef}</p>}
          <div className="row-buttons">
            {!order.paid && order.status !== "cancelled" && (
              <>
                <button className="small-btn" onClick={() => onPay("cash")}>Paid in cash</button>
                <button className="small-btn" onClick={() => onPay("whish")}>Paid with Whish</button>
              </>
            )}
            <button className="small-btn" onClick={() => window.print()}>Print</button>
          </div>

          <h3>Customer</h3>
          <p>
            {order.name}<br />
            {order.phone && <><a href={`tel:${order.phone}`}>{order.phone}</a><br /></>}
            {methodLabel(order.method)}{order.address && `: ${order.address}`}
            {order.wantedAt && <><br />Wanted at {order.wantedAt}</>}
          </p>

          <h3>Steps</h3>
          <ul className="drawer-steps">
            {order.steps.map((step) => (
              <li key={step.status}>
                <span className="muted">
                  {new Date(step.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span>{statusLabel(step.status, order.method)}</span>
                <span className="muted">{step.doneBy || "Deleted user"}</span>
              </li>
            ))}
          </ul>
        </div>

        {children && <footer>{children}</footer>}
        <div className="print-only"><Receipt order={order} /></div>
      </aside>
    </div>
  );
}

export default OrderDetails;
