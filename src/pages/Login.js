import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { AuthContext } from "../context/AuthContext";
import { CartContext } from "../context/CartContext";
import { API, errorMessage } from "../utils/api";
import "../styles/Contact.css";
import "../styles/Account.css";

const EMPTY = { name: "", email: "", phone: "", password: "", confirm: "" };

// One page for both forms: isSignup decides which one is shown
function Login() {
  const { user, login } = useContext(AuthContext);
  const { cartCount } = useContext(CartContext);
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const switchForm = () => {
    setIsSignup(!isSignup);
    setErrors({});
    setError("");
  };

  const validate = () => {
    const newErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = "Please enter a valid email.";
    if (!form.password) newErrors.password = "Please enter your password.";
    if (isSignup) {
      if (form.name.trim().length < 3) newErrors.name = "Please enter your full name.";
      if (!/^[0-9+\s]{8,}$/.test(form.phone)) newErrors.phone = "Please enter a valid phone number.";
      if (form.password.length < 8) newErrors.password = "Use at least 8 characters.";
      if (form.password !== form.confirm) newErrors.confirm = "The passwords are not the same.";
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSending(true);
    try {
      if (isSignup) await axios.post(`${API}/signup`, form);
      await login(form.email, form.password);
      setForm(EMPTY);
    } catch (err) {
      setError(errorMessage(err, "We couldn't reach the server. Please try again."));
    }
    setSending(false);
  };

  if (user) {
    return (
      <div className="container section">
        <div className="account-box welcome">
          <CheckCircleIcon />
          <h1>Ahla w sahla, {user.name.split(" ")[0]}!</h1>
          <p>You are logged in as {user.email}.</p>
          <div className="account-buttons">
            {user.role === "admin" && <Link to="/admin" className="btn btn-primary">Admin Dashboard</Link>}
            {cartCount > 0 && <Link to="/cart" className="btn btn-primary">Continue to Cart</Link>}
            <Link to="/menu" className="btn btn-outline">Browse the Menu</Link>
            <Link to="/account" className="btn btn-outline">My Account</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <header className="page-header">
        <h1>{isSignup ? "Create an Account" : "Welcome Back"}</h1>
        <p>{isSignup ? "Sign up to order and follow your food live." : "Log in to order and see your order history."}</p>
      </header>

      <section className="section container">
        <form className="account-box account-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <>
              <div className="field">
                <label htmlFor="name">Full Name *</label>
                <input id="name" name="name" autoComplete="name" value={form.name} onChange={handleChange} />
                {errors.name && <span className="error">{errors.name}</span>}
              </div>
              <div className="field">
                <label htmlFor="phone">Phone *</label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+961 70 000 000" value={form.phone} onChange={handleChange} />
                {errors.phone && <span className="error">{errors.phone}</span>}
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="email">Email *</label>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} />
            {errors.email && <span className="error">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="password">Password *</label>
            <input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={form.password} onChange={handleChange} />
            {errors.password && <span className="error">{errors.password}</span>}
          </div>
          {isSignup && (
            <div className="field">
              <label htmlFor="confirm">Confirm Password *</label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={handleChange} />
              {errors.confirm && <span className="error">{errors.confirm}</span>}
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? "Please wait..." : isSignup ? "Sign Up" : "Log In"}
          </button>
          <p className="switch-form">
            {isSignup ? "Already have an account?" : "New to Cedar & Saj?"}{" "}
            <button type="button" className="link-btn" onClick={switchForm}>
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </p>
        </form>
      </section>
    </div>
  );
}

export default Login;
