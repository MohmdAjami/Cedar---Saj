import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { STATUSES, isFinished, orderNumber, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";

function AdminOrders() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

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

  const handleStatus = async (id, status) => {
    setError("");
    try {
      await axios.put(`${API}/orders/${id}/status`, { status }, withToken(user));
      await fetchOrders();
    } catch (err) {
      setError(errorMessage(err, "Failed to update the order."));
    }
  };

  const active = orders.filter((order) => !isFinished(order));
  const sales = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <>
      <div className="stats">
        <div className="stat"><strong>{active.length}</strong><span>Orders to finish</span></div>
        <div className="stat"><strong>{orders.length}</strong><span>All orders</span></div>
        <div className="stat"><strong>{formatPrice(sales)}</strong><span>Sales</span></div>
      </div>
      {error && <p className="form-error">{error}</p>}

      <div className="table-box">
        <table>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((order) => (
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
                  <select
                    className={`status-select ${order.status}`}
                    aria-label={`Status of ${orderNumber(order.id)}`}
                    value={order.status}
                    onChange={(e) => handleStatus(order.id, e.target.value)}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>{statusLabel(status, order.method)}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="empty-state">No orders yet.</p>}
      </div>
    </>
  );
}

export default AdminOrders;
