import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SoupKitchenIcon from "@mui/icons-material/SoupKitchen";
import DeliveryDiningIcon from "@mui/icons-material/DeliveryDining";
import TakeoutDiningIcon from "@mui/icons-material/TakeoutDining";
import HomeIcon from "@mui/icons-material/Home";
import SearchIcon from "@mui/icons-material/Search";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LoginNeeded from "../components/LoginNeeded";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { isFinished, orderNumber, statusLabel, stepsOf, paymentLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";
import "../styles/TrackOrder.css";

const ICONS = {
  received: <ReceiptLongIcon />,
  preparing: <SoupKitchenIcon />,
  ready: <TakeoutDiningIcon />,
  on_the_way: <DeliveryDiningIcon />,
  delivered: <HomeIcon />,
};

function TrackOrder() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null); // null = the newest order
  const [searchId, setSearchId] = useState("");
  const [message, setMessage] = useState("");

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API}/my-orders`, withToken(user));
      setOrders(res.data);
    } catch (err) {
      setMessage(errorMessage(err, "Failed to load your orders."));
    }
    setLoading(false);
  };

  // Read the orders again every 5 seconds, to see the steps done by the cashier
  useEffect(() => {
    if (!user) return;
    fetchOrders();
    const timer = setInterval(fetchOrders, 5000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    const found = orders.find(
      (o) => orderNumber(o.id).toLowerCase() === searchId.trim().toLowerCase()
    );
    if (found) {
      setSelectedId(found.id);
      setMessage("");
    } else {
      setMessage("No order found with this number. Check the number on your confirmation.");
    }
  };

  const handleCancel = async (id) => {
    setMessage("");
    try {
      await axios.put(`${API}/my-orders/${id}/cancel`, {}, withToken(user));
    } catch (err) {
      setMessage(errorMessage(err, "Failed to cancel the order."));
    }
    await fetchOrders();
  };

  if (!user) {
    return <LoginNeeded title="Please log in" text="Log in to follow your orders." showLogin />;
  }

  if (loading) {
    return <div className="container section"><div className="empty-state">Loading your orders...</div></div>;
  }

  const order = orders.find((o) => o.id === selectedId) || orders[0];

  if (!order) {
    return (
      <div className="container section">
        <div className="empty-state">
          <Inventory2OutlinedIcon />
          <h2>{message ? "Something went wrong" : "No orders yet"}</h2>
          <p>{message || "When you place an order, you can follow it here step by step."}</p>
          <Link to="/menu" className="btn btn-primary">Order Something Delicious</Link>
        </div>
      </div>
    );
  }

  const isDelivery = order.method === "delivery";
  const steps = stepsOf(order.method);
  const currentStep = steps.indexOf(order.status); // -1 if cancelled
  const percent = currentStep === -1 ? 0 : Math.max(8, (currentStep / (steps.length - 1)) * 100);

  // The time when a step started, or "" if the order is not there yet
  const timeOf = (status) => {
    const step = order.steps.find((s) => s.status === status);
    return step ? new Date(step.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  };

  return (
    <div className="track-page">
      <header className="page-header">
        <h1>Track Your Order</h1>
        <p>Follow your food live, from our kitchen to your table.</p>
      </header>

      <section className="section container track-grid">
        <div>
          <form className="track-search" onSubmit={handleSearch}>
            <SearchIcon />
            <input
              placeholder="Enter order number, e.g. CS-0001"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">Track</button>
          </form>
          {message && <p className="error">{message}</p>}

          <div className="track-card">
            <div className="track-card-header">
              <div>
                <span className="muted">Order</span>
                <h2>{orderNumber(order.id)}</h2>
              </div>
              <div className={order.status === "delivered" ? "status done" : "status"}>
                {statusLabel(order.status, order.method)}
              </div>
            </div>

            <div className="progress-bar">
              <div style={{ width: percent + "%" }}></div>
            </div>
            <p className="eta">
              {order.status === "delivered" && "Sahtein! Enjoy your meal."}
              {order.status === "cancelled" && "This order was cancelled."}
              {!isFinished(order) && `Estimated time: ${order.estimate} minutes after ordering`}
            </p>

            <ol className={isDelivery ? "steps-track five" : "steps-track"}>
              {steps.map((step, index) => (
                <li
                  key={step}
                  className={index < currentStep ? "done" : index === currentStep ? "current" : ""}
                >
                  <span className="step-dot">{ICONS[step]}</span>
                  <span>{statusLabel(step, order.method)}<small>{timeOf(step)}</small></span>
                </li>
              ))}
            </ol>

            <div className="track-details">
              <div>
                <h3>Items</h3>
                {order.items.map((item) => (
                  <div className="summary-row" key={item.id}>
                    <span>{item.qty} × {item.name}</span>
                    <span>{formatPrice(item.price * item.qty)}</span>
                  </div>
                ))}
                <div className="summary-row total-row">
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
              <div>
                <h3>{isDelivery ? "Delivery to" : "Pick-up by"}</h3>
                <p>
                  {order.name}
                  <br />
                  {order.phone}
                  {isDelivery && <><br />{order.address}</>}
                </p>
                <p className="muted">Payment: {paymentLabel(order.payment)}{order.paid && " (paid)"}</p>
              </div>
            </div>
            {order.status === "received" && (
              <button className="btn btn-outline cancel-btn" data-tip="Possible until the kitchen starts" onClick={() => handleCancel(order.id)}>
                Cancel Order
              </button>
            )}
          </div>
        </div>

        <aside className="order-history">
          <h2>Your orders</h2>
          {orders.map((o) => (
            <button
              key={o.id}
              className={o.id === order.id ? "history-item active" : "history-item"}
              onClick={() => setSelectedId(o.id)}
            >
              <div>
                <strong>{orderNumber(o.id)}</strong>
                <span>{new Date(o.createdAt).toLocaleString()}</span>
              </div>
              <div className="history-right">
                <strong>{formatPrice(o.total)}</strong>
                <span className={o.status === "delivered" ? "pill done" : "pill"}>{statusLabel(o.status, o.method)}</span>
              </div>
            </button>
          ))}
        </aside>
      </section>
    </div>
  );
}

export default TrackOrder;
