import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import LoginNeeded from "../components/LoginNeeded";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import { isFinished, orderNumber, statusLabel } from "../utils/orders";
import { formatPrice } from "../utils/storage";
import "../styles/Contact.css";
import "../styles/Account.css";

// The dashboard of the customer
function Account() {
  const { user, setUser, logout } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      try {
        const res = await axios.get(`${API}/my-orders`, withToken(user));
        setOrders(res.data);
      } catch (err) {
        setError(errorMessage(err, "Failed to load your orders."));
      }
    };
    fetchOrders();
  }, [user]);

  if (!user) {
    return <LoginNeeded title="Please log in" text="Your account page is only for you." showLogin />;
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await axios.put(`${API}/profile`, form, withToken(user));
      setUser({ ...user, name: form.name.trim(), phone: form.phone.trim() });
      setMessage("Your details were saved.");
    } catch (err) {
      setError(errorMessage(err, "Update failed."));
    }
  };

  const active = orders.filter((order) => !isFinished(order));
  const spent = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="account-page">
      <header className="page-header">
        <h1>Hello, {user.name.split(" ")[0]}</h1>
        <p>Your orders and your details in one place.</p>
      </header>

      <section className="section container">
        <div className="stats">
          <div className="stat"><strong>{orders.length}</strong><span>Orders</span></div>
          <div className="stat"><strong>{active.length}</strong><span>In progress</span></div>
          <div className="stat"><strong>{formatPrice(spent)}</strong><span>Total spent</span></div>
        </div>

        <div className="account-grid">
          <div className="panel">
            <h2>Recent orders</h2>
            {orders.length === 0 && <p className="muted">You have no orders yet.</p>}
            {orders.slice(0, 5).map((order) => (
              <div className="recent-order" key={order.id}>
                <div>
                  <strong>{orderNumber(order.id)}</strong>
                  <span className="muted">{new Date(order.createdAt).toLocaleString()}</span>
                </div>
                <span className={`pill ${order.status}`}>{statusLabel(order.status, order.method)}</span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
            ))}
            <Link to={orders.length > 0 ? "/track" : "/menu"} className="btn btn-primary">
              {orders.length > 0 ? "Track My Orders" : "Browse the Menu"}
            </Link>
          </div>

          <form className="panel account-form" onSubmit={handleSubmit}>
            <h2>My details</h2>
            <div className="field">
              <label htmlFor="name">Full Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="field">
              <label htmlFor="phone">Phone</label>
              <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} required />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" value={user.email} disabled />
            </div>
            {message && <p className="form-success">{message}</p>}
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn btn-primary">Save Changes</button>
            <button type="button" className="btn btn-outline" onClick={logout}>Log Out</button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default Account;
