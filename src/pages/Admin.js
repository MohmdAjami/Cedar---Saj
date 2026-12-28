import { useContext, useState } from "react";
import AdminMenu from "../components/AdminMenu";
import AdminMessages from "../components/AdminMessages";
import AdminOrders from "../components/AdminOrders";
import AdminUsers from "../components/AdminUsers";
import LoginNeeded from "../components/LoginNeeded";
import { AuthContext } from "../context/AuthContext";
import "../styles/Contact.css";
import "../styles/Account.css";
import "../styles/Admin.css";

const tabs = ["Orders", "Menu", "Messages", "Users"];

function Admin() {
  const { user } = useContext(AuthContext);
  const [tab, setTab] = useState("Orders");

  // This only hides the page. The real protection is checkAdmin in server.js.
  if (!user) {
    return <LoginNeeded title="Please log in" text="This page is for the restaurant team." showLogin />;
  }
  if (user.role !== "admin") {
    return <LoginNeeded title="Admins only" text="Your account cannot open this page." />;
  }

  return (
    <div className="admin-page">
      <header className="page-header">
        <h1>Admin Dashboard</h1>
        <p>Manage the orders, the menu, the messages and the users.</p>
      </header>

      <section className="section container">
        <div className="admin-tabs">
          {tabs.map((name) => (
            <button key={name} className={tab === name ? "active" : ""} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>

        {tab === "Orders" && <AdminOrders />}
        {tab === "Menu" && <AdminMenu />}
        {tab === "Messages" && <AdminMessages />}
        {tab === "Users" && <AdminUsers />}
      </section>
    </div>
  );
}

export default Admin;
