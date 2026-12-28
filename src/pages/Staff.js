import { useContext, useState } from "react";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import MailOutlinedIcon from "@mui/icons-material/MailOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import AdminMenu from "../components/AdminMenu";
import AdminMessages from "../components/AdminMessages";
import AdminOrders from "../components/AdminOrders";
import AdminOverview from "../components/AdminOverview";
import AdminUsers from "../components/AdminUsers";
import CashierBoard from "../components/CashierBoard";
import Pos from "../components/pos/Pos";
import Stock from "../components/Stock";
import Logo from "../components/Logo";
import { AuthContext } from "../context/AuthContext";
import { ThemeContext } from "../context/ThemeContext";
import "../styles/Contact.css";
import "../styles/Account.css";
import "../styles/Admin.css";

const ADMIN_PAGES = [
  { name: "New order", icon: <PointOfSaleIcon />, tip: "Take an order at the counter" },
  { name: "Overview", icon: <DashboardOutlinedIcon />, tip: "Today at a glance" },
  { name: "Orders", icon: <ReceiptLongIcon />, tip: "Follow all the orders" },
  { name: "Menu", icon: <RestaurantMenuIcon />, tip: "Add, edit and delete dishes" },
  { name: "Stock", icon: <Inventory2OutlinedIcon />, tip: "Ingredients and drinks" },
  { name: "Messages", icon: <MailOutlinedIcon />, tip: "Read the contact messages" },
  { name: "Users", icon: <GroupOutlinedIcon />, tip: "Choose the cashiers and admins" },
];
const CASHIER_PAGES = [
  { name: "New order", icon: <PointOfSaleIcon />, tip: "Take an order at the counter" },
  { name: "Orders", icon: <ReceiptLongIcon />, tip: "Move the orders step by step" },
  { name: "Stock", icon: <Inventory2OutlinedIcon />, tip: "Ingredients and drinks" },
];

// The app of the restaurant team. Hiding pages here is only for comfort:
// the real protection is checkAdmin and checkCashier in server.js.
function Staff() {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const isAdmin = user.role === "admin";
  const pages = isAdmin ? ADMIN_PAGES : CASHIER_PAGES;
  const [page, setPage] = useState(isAdmin ? "Overview" : "Orders");

  return (
    <div className={page === "New order" ? "staff at-counter" : "staff"}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo size={38} />
          <span>Cedar &amp; Saj<small>{isAdmin ? "Admin" : "Cashier"}</small></span>
        </div>

        <nav>
          {pages.map((p) => (
            <button
              key={p.name}
              className={page === p.name ? "active" : ""}
              data-tip={p.tip}
              aria-label={p.name}
              onClick={() => setPage(p.name)}
            >
              {p.icon} <span>{p.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={toggleTheme} data-tip={theme === "light" ? "Dark theme" : "Light theme"} aria-label="Switch light or dark theme">
            {theme === "light" ? <DarkModeOutlinedIcon /> : <LightModeOutlinedIcon />}
          </button>
          <button onClick={logout} data-tip="Log out" aria-label="Log out"><LogoutIcon /></button>
        </div>
      </aside>

      <main className="staff-main" key={page}>
        <header className="staff-header">
          <h1>{page}</h1>
          <span className="muted">{user.name}</span>
        </header>

        {!isAdmin && page === "Orders" && <CashierBoard />}
        {page === "New order" && <Pos />}
        {page === "Stock" && <Stock />}
        {isAdmin && page === "Overview" && <AdminOverview />}
        {isAdmin && page === "Orders" && <AdminOrders />}
        {isAdmin && page === "Menu" && <AdminMenu />}
        {isAdmin && page === "Messages" && <AdminMessages />}
        {isAdmin && page === "Users" && <AdminUsers />}
      </main>
    </div>
  );
}

export default Staff;
