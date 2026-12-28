import { useContext, useEffect, useState } from "react";
import axios from "axios";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CancelOrder from "./CancelOrder";
import OrderDetails from "./OrderDetails";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { canCancel, countItems, isFinished, itemsLine, itemsText, methodLabel, orderNumber, paymentLabel, stepsOf } from "../utils/orders";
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
  const [openId, setOpenId] = useState(null); // the order shown in the panel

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
    await fetchOrders();
    setBusyId(null);
  };

  const nextButton = (order) => {
    const steps = stepsOf(order.method);
    const isLast = steps.indexOf(order.status) === steps.length - 2;
    // The last step of an unpaid order: the cashier says how the money arrived
    if (isLast && !order.paid) {
      const choices = order.payment === "card" ? ["cash", "whish", "card"] : ["cash", "whish"];
      return (
        <div className="collect">
          <p>Collect {formatPrice(order.total)}</p>
          {choices.map((payment) => (
            <button
              key={payment}
              className={payment === order.payment ? "btn btn-primary" : "btn btn-outline"}
              data-tip={`${order.method === "delivery" ? "Delivered" : "Picked up"} and paid`}
              disabled={busyId === order.id}
              onClick={() => send(order, "next", { status: order.status, payment })}
            >
              {paymentLabel(payment)}
            </button>
          ))}
        </div>
      );
    }
    const action = nextAction(order);
    return (
      <button
        className="btn btn-primary next-btn"
        data-tip={action.tip}
        disabled={busyId === order.id}
        onClick={() => send(order, "next", { status: order.status })}
      >
        {action.label} <ArrowForwardIcon fontSize="small" />
      </button>
    );
  };

  const openOrder = orders.find((order) => order.id === openId);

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
              <div className="board-list">
              {list.length === 0 && <p className="muted">Nothing here</p>}
              {list.map((order) => {
                const waited = minutesSince(order.createdAt);
                return (
                  <article className="order-card" key={order.id}>
                    <button className="ticket" onClick={() => setOpenId(order.id)} aria-label={`Open ${orderNumber(order.id)}`}>
                      <span className="order-card-top">
                        <strong>{orderNumber(order.id)}</strong>
                        <span className={waited > order.estimate ? "waited late" : "waited"}>{waited} min</span>
                      </span>
                      <span className="ticket-info">
                        {order.name !== "Walk-in" && `${order.name}, `}{methodLabel(order.method)}, {itemsText(countItems(order))}{order.wantedAt && <b>, for {order.wantedAt}</b>}
                      </span>
                      <span className={order.paid ? "paid-mark" : "paid-mark no"}>
                        {formatPrice(order.total)} {order.paid ? `paid, ${paymentLabel(order.payment)}` : "to collect"}
                      </span>
                      <span className="ticket-items">{itemsLine(order)}</span>
                      {order.notes && <span className="order-note">{order.notes}</span>}
                    </button>
                    {nextButton(order)}
                  </article>
                );
              })}
              </div>
            </section>
          );
        })}
      </div>

      {openOrder && (
        <OrderDetails order={openOrder} onClose={() => setOpenId(null)} onPay={(payment) => send(openOrder, "pay", { payment })}>
          {!isFinished(openOrder) && nextButton(openOrder)}
          {canCancel(openOrder) && <CancelOrder order={openOrder} onCancel={() => send(openOrder, "cancel", {})} />}
        </OrderDetails>
      )}
    </>
  );
}

export default CashierBoard;
