import { useContext, useEffect, useState } from "react";
import axios from "axios";
import CancelOrder from "./CancelOrder";
import OrderDetails from "./OrderDetails";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { canCancel, countItems, isFinished, itemsLine, itemsText, methodLabel, orderNumber, paymentLabel, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";

function AdminOrders() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null); // the order shown in the panel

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
    await fetchOrders();
  };

  const handlePay = async (id, payment) => {
    setError("");
    try {
      await axios.put(`${API}/orders/${id}/pay`, { payment }, withToken(user));
    } catch (err) {
      setError(errorMessage(err, "Failed to save the payment."));
    }
    await fetchOrders();
  };

  const openOrder = orders.find((order) => order.id === openId);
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
            <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr>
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
                  <span className="muted">{order.method === "delivery" ? order.address : methodLabel(order.method)}</span>
                </td>
                <td>
                  <strong>{itemsText(countItems(order))}</strong>
                  <span className="muted ticket-items">{itemsLine(order)}</span>
                </td>
                <td>
                  <strong>{formatPrice(order.total)}</strong>
                  <span className="muted">{paymentLabel(order.payment)}, {order.paid ? "paid" : "not paid"}</span>
                </td>
                <td>
                  <span className={`pill ${order.status}`}>{statusLabel(order.status, order.method)}</span>
                  <span className="muted">by {order.steps[order.steps.length - 1]?.doneBy || "Deleted user"}</span>
                </td>
                <td>
                  <button className="small-btn" data-tip="All the items and steps" onClick={() => setOpenId(order.id)}>Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="empty-state">No orders here.</p>}
      </div>

      {openOrder && (
        <OrderDetails order={openOrder} onClose={() => setOpenId(null)} onPay={(payment) => handlePay(openOrder.id, payment)}>
          {canCancel(openOrder) && <CancelOrder order={openOrder} onCancel={() => handleCancel(openOrder.id)} />}
        </OrderDetails>
      )}
    </>
  );
}

export default AdminOrders;
