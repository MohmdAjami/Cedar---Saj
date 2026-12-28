import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { isFinished, orderNumber, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";

function AdminOrders() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [cancelId, setCancelId] = useState(null);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API}/orders`, withToken(user));
      setOrders(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the orders."));
    }
  };

  // Load the orders now, then again every 10 seconds to see the new ones
  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = async (id) => {
    setError("");
    try {
      await axios.put(`${API}/orders/${id}/cancel`, {}, withToken(user));
    } catch (err) {
      setError(errorMessage(err, "Failed to cancel the order."));
    }
    setCancelId(null);
    await fetchOrders();
  };

  const canCancel = (order) => ["received", "preparing", "ready"].includes(order.status);
  const shown = orders.filter((order) => {
    if (filter === "active") return !isFinished(order);
    if (filter === "finished") return isFinished(order);
    return true;
  });

  return (
    <>
      <p className="muted hint">The cashiers move the orders. Here you follow every step and who did it.</p>
      <div className="admin-tabs">
        {["all", "active", "finished"].map((name) => (
          <button key={name} className={filter === name ? "active" : ""} onClick={() => setFilter(name)}>{name}</button>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}

      <div className="table-box">
        <table>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {shown.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{orderNumber(order.id)}</strong>
                  <span className="muted">{new Date(order.createdAt).toLocaleString()}</span>
                </td>
                <td>
                  <strong>{order.name}</strong>
                  <span className="muted">{order.phone}</span>
                  <span className="muted">{order.method === "delivery" ? order.address : "Pick-up"}</span>
                </td>
                <td>
                  {order.items.map((item) => (
                    <span className="line" key={item.id}>{item.qty} × {item.name}</span>
                  ))}
                  {order.notes && <span className="muted">Note: {order.notes}</span>}
                </td>
                <td>
                  <strong>{formatPrice(order.total)}</strong>
                  <span className="muted">{order.payment === "cash" ? "Cash" : "Card"}</span>
                </td>
                <td>
                  <span className={`pill ${order.status}`}>{statusLabel(order.status, order.method)}</span>
                  {order.steps.map((step) => (
                    <span className="muted" key={step.status}>
                      {new Date(step.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{" "}
                      {statusLabel(step.status, order.method)} · {step.doneBy || "Deleted user"}
                    </span>
                  ))}
                  {canCancel(order) && (
                    cancelId === order.id ? (
                      <div className="row-buttons">
                        <button className="small-btn delete" onClick={() => handleCancel(order.id)}>Yes, cancel</button>
                        <button className="small-btn" onClick={() => setCancelId(null)}>Keep</button>
                      </div>
                    ) : (
                      <button className="cancel-link" data-tip="For problems only" onClick={() => setCancelId(order.id)}>Cancel order</button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="empty-state">No orders here.</p>}
      </div>
    </>
  );
}

export default AdminOrders;
