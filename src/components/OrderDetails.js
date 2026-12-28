import { useEffect } from "react";
import CloseIcon from "@mui/icons-material/Close";
import { countItems, orderNumber, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";

// The full order in a panel on the right. The buttons are sent as children,
// because the cashier and the admin do not have the same ones.
function OrderDetails({ order, onClose, children }) {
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

          <h3>{countItems(order)} items</h3>
          <ul className="drawer-items">
            {order.items.map((item) => (
              <li key={item.id}>
                <b>{item.qty}×</b>
                <span>{item.name}</span>
                <span className="muted">{formatPrice(item.price * item.qty)}</span>
              </li>
            ))}
            {order.deliveryFee > 0 && (
              <li><b /><span>Delivery</span><span className="muted">{formatPrice(order.deliveryFee)}</span></li>
            )}
          </ul>
          <p className="drawer-total">
            <span>Total · {order.payment === "cash" ? "Cash" : "Card"}</span>
            <strong>{formatPrice(order.total)}</strong>
          </p>

          <h3>Customer</h3>
          <p>
            {order.name}<br />
            <a href={`tel:${order.phone}`}>{order.phone}</a><br />
            {order.method === "delivery" ? order.address : "Pick-up"}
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
      </aside>
    </div>
  );
}

export default OrderDetails;
