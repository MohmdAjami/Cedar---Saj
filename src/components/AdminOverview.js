import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { isFinished } from "../utils/orders";
import { formatPrice } from "../utils/storage";

function AdminOverview() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axios.get(`${API}/orders`, withToken(user));
        setOrders(res.data);
      } catch (err) {
        setError(errorMessage(err, "Failed to load the orders."));
      }
    };
    fetchOrders();
    const timer = setInterval(fetchOrders, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const paid = orders.filter((o) => o.status !== "cancelled");
  const sum = (list) => list.reduce((total, o) => total + o.total, 0);
  const isToday = (o) => new Date(o.createdAt).toDateString() === new Date().toDateString();
  const today = paid.filter(isToday);

  // The money that arrived today, for closing the till in the evening
  const moneyIn = (payment) => sum(today.filter((o) => o.paid && o.payment === payment));

  // Count how many times each dish was sold
  const sold = {};
  for (const order of paid) {
    for (const item of order.items) sold[item.name] = (sold[item.name] || 0) + item.qty;
  }
  const best = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      <div className="stats four">
        <div className="stat"><strong>{formatPrice(sum(today))}</strong><span>Sales today</span></div>
        <div className="stat"><strong>{today.length}</strong><span>Orders today</span></div>
        <div className="stat"><strong>{orders.filter((o) => !isFinished(o)).length}</strong><span>In progress now</span></div>
        <div className="stat"><strong>{formatPrice(sum(paid))}</strong><span>All sales</span></div>
      </div>

      <div className="stats four">
        <div className="stat"><strong>{formatPrice(moneyIn("cash"))}</strong><span>Cash today</span></div>
        <div className="stat"><strong>{formatPrice(moneyIn("whish"))}</strong><span>Whish today</span></div>
        <div className="stat"><strong>{formatPrice(moneyIn("card"))}</strong><span>Card today</span></div>
        <div className="stat"><strong>{formatPrice(sum(orders.filter((o) => !o.paid && o.status !== "cancelled")))}</strong><span>Still to collect</span></div>
      </div>

      <div className="panel">
        <h2>Best sellers</h2>
        {best.length === 0 && <p className="muted">The first orders will appear here.</p>}
        {best.map(([name, qty]) => (
          <div className="best-row" key={name}>
            <span>{name}</span>
            <div className="best-bar"><div style={{ width: (qty / best[0][1]) * 100 + "%" }}></div></div>
            <strong>{qty}</strong>
          </div>
        ))}
      </div>
    </>
  );
}

export default AdminOverview;
