import { useState } from "react";
import { formatPrice } from "../utils/storage";

// Asks for a confirmation before the order is cancelled
function CancelOrder({ order, onCancel }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return <button className="cancel-link" onClick={() => setAsking(true)}>Cancel order</button>;
  }
  return (
    <div className="row-buttons">
      {order.paid && <strong>Give back {formatPrice(order.total)}</strong>}
      <button className="small-btn delete" onClick={onCancel}>Yes, cancel</button>
      <button className="small-btn" onClick={() => setAsking(false)}>Keep</button>
    </div>
  );
}

export default CancelOrder;
