import { useContext, useEffect, useState } from "react";
import axios from "axios";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { orderNumber } from "../utils/orders";
import { formatPrice } from "../utils/storage";

const COLUMNS = [
  { status: "received", title: "New" },
  { status: "preparing", title: "Preparing" },
  { status: "ready", title: "Ready" },
  { status: "on_the_way", title: "On the way" },
];

// The only button of a card: what the cashier does next
function nextAction(order) {
  if (order.status === "received") return { label: "Accept", tip: "Send the order to the kitchen" };
  if (order.status === "preparing") return { label: "Food is ready", tip: "The kitchen finished cooking" };
  if (order.status === "on_the_way") return { label: "Delivered", tip: "The driver gave the order to the customer" };
  if (order.method === "delivery") return { label: "Give to driver", tip: "The driver leaves with the order" };
  return { label: "Picked up", tip: "The customer took the order" };
}

function minutesSince(date) {
  return Math.max(0, Math.floor((Date.now() - new Date(date)) / 60000));
}

function CashierBoard() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null); // the order being saved
  const [cancelId, setCancelId] = useState(null); // the order waiting for a confirmation

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API}/orders`, withToken(user));
      setOrders(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the orders."));
    }
  };

  // Load the orders now, then again every 5 seconds to see the new ones
  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 5000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (order, url, data) => {
    setError("");
    setBusyId(order.id);
    try {
      await axios.put(`${API}/orders/${order.id}/${url}`, data, withToken(user));
    } catch (err) {
      setError(errorMessage(err, "Failed to update the order."));
    }
    setCancelId(null);
    await fetchOrders();
    setBusyId(null);
  };

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      <div className="board">
        {COLUMNS.map((column) => {
          // The oldest order is first: it waited the most
          const list = orders.filter((o) => o.status === column.status).sort((a, b) => a.id - b.id);
          return (
            <section className={`board-column ${column.status}`} key={column.status}>
              <h2>{column.title} <span>{list.length}</span></h2>
              {list.length === 0 && <p className="muted">Nothing here</p>}
              {list.map((order) => {
                const action = nextAction(order);
                const waited = minutesSince(order.createdAt);
                return (
                  <article className="order-card" key={order.id}>
                    <div className="order-card-top">
                      <strong>{orderNumber(order.id)}</strong>
                      <span
                        className={waited > order.estimate ? "waited late" : "waited"}
                        data-tip={`Promised in ${order.estimate} min`}
                      >
                        {waited} min
                      </span>
                    </div>
                    <ul>
                      {order.items.map((item) => <li key={item.id}><b>{item.qty}×</b> {item.name}</li>)}
                    </ul>
                    {order.notes && <p className="order-note">{order.notes}</p>}
                    <p className="muted">
                      {order.name} · {order.phone}<br />
                      {order.method === "delivery" ? order.address : "Pick-up"}<br />
                      {formatPrice(order.total)} · {order.payment === "cash" ? "Cash" : "Card"}
                    </p>
                    <button
                      className="btn btn-primary next-btn"
                      data-tip={action.tip}
                      disabled={busyId === order.id}
                      onClick={() => send(order, "next", { status: order.status })}
                    >
                      {action.label} <ArrowForwardIcon fontSize="small" />
                    </button>
                    {order.status !== "on_the_way" && (
                      cancelId === order.id ? (
                        <div className="row-buttons">
                          <button className="small-btn delete" onClick={() => send(order, "cancel", {})}>Yes, cancel</button>
                          <button className="small-btn" onClick={() => setCancelId(null)}>Keep</button>
                        </div>
                      ) : (
                        <button className="cancel-link" onClick={() => setCancelId(order.id)}>Cancel order</button>
                      )
                    )}
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}

export default CashierBoard;
