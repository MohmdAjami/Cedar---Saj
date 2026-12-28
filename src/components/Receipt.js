import { methodLabel, orderNumber, paymentLabel } from "../utils/orders";
import { cents } from "../utils/pos";
import { formatPrice } from "../utils/storage";
import "../styles/Receipt.css";

// The paper given to the customer. When the page is printed, only this part is on the paper.
function Receipt({ order }) {
  const subtotal = cents(order.total - order.deliveryFee + order.discount);
  const change = order.cashReceived === null ? 0 : cents(order.cashReceived - order.total);

  return (
    <div className="receipt">
      <h3>Cedar &amp; Saj</h3>
      <p>Hamra Street, Beirut<br />+961 1 000 000</p>
      <p className="receipt-number">{orderNumber(order.id)}</p>
      <p>
        {new Date(order.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}<br />
        {methodLabel(order.method)}{order.wantedAt && ` for ${order.wantedAt}`}
      </p>
      <p>
        {order.name !== "Walk-in" && order.name}
        {order.phone && <><br />{order.phone}</>}
        {order.address && <><br />{order.address}</>}
      </p>

      <ul>
        {order.items.map((item) => (
          <li key={item.id}>
            <span>{item.qty} {item.name}{item.notes && <small>{item.notes}</small>}</span>
            <span>{formatPrice(item.price * item.qty)}</span>
          </li>
        ))}
      </ul>

      <ul>
        {(order.discount > 0 || order.deliveryFee > 0) && <li><span>Dishes</span><span>{formatPrice(subtotal)}</span></li>}
        {order.discount > 0 && <li><span>Discount</span><span>−{formatPrice(order.discount)}</span></li>}
        {order.deliveryFee > 0 && <li><span>Delivery</span><span>{formatPrice(order.deliveryFee)}</span></li>}
        <li className="receipt-total"><span>Total</span><span>{formatPrice(order.total)}</span></li>
        <li><span>{paymentLabel(order.payment)}</span><span>{order.paid ? "Paid" : "Not paid yet"}</span></li>
        {order.cashReceived !== null && <li><span>Received</span><span>{formatPrice(order.cashReceived)}</span></li>}
        {change > 0 && <li><span>Change</span><span>{formatPrice(change)}</span></li>}
        {order.paymentRef && <li><span>Transfer</span><span>{order.paymentRef}</span></li>}
      </ul>
      {order.notes && <p>Note: {order.notes}</p>}
      <p>{order.takenBy && <>Served by {order.takenBy}<br /></>}Shukran, see you soon!</p>
    </div>
  );
}

export default Receipt;
