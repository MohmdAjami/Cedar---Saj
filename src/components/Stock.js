import { useContext, useEffect, useState } from "react";
import axios from "axios";
import SearchIcon from "@mui/icons-material/Search";
import StockCard, { stockLevel } from "./StockCard";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";
import "../styles/Menu.css";
import "../styles/Stock.css";

const CATEGORIES = ["Drinks", "Vegetables", "Meat & Fish", "Dairy", "Pantry"];
const EMPTY = { name: "", category: "Vegetables", quantity: "", unit: "kg", lowLevel: "", menuItemId: "" };
const MAX_IMAGE = 2 * 1024 * 1024; // 2 MB, the same limit as the server

function Stock() {
  const { user } = useContext(AuthContext);
  const isAdmin = user.role === "admin";
  const [items, setItems] = useState([]);
  const [drinks, setDrinks] = useState([]); // the menu items a stock item can be linked to
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = adding a new item
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);

  const fetchStock = async () => {
    try {
      const res = await axios.get(`${API}/stock`, withToken(user));
      setItems(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the stock."));
    }
  };

  // Read the stock again every 10 seconds, because each sale changes the drinks
  useEffect(() => {
    fetchStock();
    const timer = setInterval(fetchStock, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuantity = async (item, amount) => {
    setError("");
    try {
      await axios.put(`${API}/stock/${item.id}/quantity`, { amount }, withToken(user));
    } catch (err) {
      setError(errorMessage(err, "Failed to update the stock."));
    }
    await fetchStock();
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await axios.delete(`${API}/stock/${id}`, withToken(user));
    } catch (err) {
      setError(errorMessage(err, "Failed to delete the item."));
    }
    await fetchStock();
  };

  const openForm = async (item) => {
    setError("");
    setFile(null);
    setEditId(item ? item.id : null);
    setForm(item ? { ...item, menuItemId: item.menuItemId || "" } : EMPTY);
    setShowForm(true);
    window.scrollTo(0, 0);
    try {
      const res = await axios.get(`${API}/menu`);
      setDrinks(res.data.filter((dish) => dish.category === "Soft Drinks"));
    } catch (err) {
      setError(errorMessage(err, "Failed to load the menu."));
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFile = (e) => {
    const chosen = e.target.files[0] || null;
    setError("");
    if (chosen && (!chosen.type.startsWith("image/") || chosen.size > MAX_IMAGE)) {
      setError("Please choose an image smaller than 2 MB.");
      e.target.value = "";
      setFile(null);
      return;
    }
    setFile(chosen);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const formdata = new FormData();
    for (const key of Object.keys(EMPTY)) formdata.append(key, form[key]);
    if (file) formdata.append("image", file);

    try {
      if (editId === null) {
        await axios.post(`${API}/stock`, formdata, withToken(user));
      } else {
        await axios.put(`${API}/stock/${editId}`, formdata, withToken(user));
      }
      setShowForm(false);
      await fetchStock();
    } catch (err) {
      setError(errorMessage(err, "Failed to save the item."));
    }
  };

  const toBuy = items.filter((item) => stockLevel(item) !== "ok");
  const shown = items.filter((item) => {
    if (!item.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "To buy") return stockLevel(item) !== "ok";
    return filter === "All" || item.category === filter;
  });
  const sections = [...new Set([...CATEGORIES, ...items.map((item) => item.category)])];

  return (
    <>
      <div className="stock-tools">
        <div className="search-box">
          <SearchIcon />
          <input type="text" placeholder="Search the stock..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => (showForm ? setShowForm(false) : openForm(null))}>
            {showForm ? "Cancel" : "Add an Item"}
          </button>
        )}
      </div>

      <div className="category-chips">
        {["All", "To buy", ...sections].map((name) => (
          <button key={name} className={filter === name ? "chip active" : "chip"} onClick={() => setFilter(name)}>
            {name}{name === "To buy" && ` (${toBuy.length})`}
          </button>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}

      {showForm && (
        <form className="panel account-form dish-form" onSubmit={handleSubmit}>
          <h2>{editId === null ? "New item" : "Edit item"}</h2>
          <div className="form-row">
            <div className="field">
              <label htmlFor="name">Name *</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} maxLength="100" required />
            </div>
            <div className="field">
              <label htmlFor="category">Category *</label>
              <select id="category" name="category" value={form.category} onChange={handleChange}>
                {sections.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row three">
            {editId === null && (
              <div className="field">
                <label htmlFor="quantity">Quantity *</label>
                <input id="quantity" name="quantity" type="number" min="0" step="any" value={form.quantity} onChange={handleChange} required />
              </div>
            )}
            <div className="field">
              <label htmlFor="unit">Unit *</label>
              <input id="unit" name="unit" value={form.unit} onChange={handleChange} maxLength="20" placeholder="kg, L, cans..." required />
            </div>
            <div className="field">
              <label htmlFor="lowLevel">Low at *</label>
              <input id="lowLevel" name="lowLevel" type="number" min="0" step="any" value={form.lowLevel} onChange={handleChange} required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="menuItemId">Sold on the menu as</label>
            <select id="menuItemId" name="menuItemId" value={form.menuItemId} onChange={handleChange}>
              <option value="">Not sold directly</option>
              {drinks.map((drink) => <option key={drink.id} value={drink.id}>{drink.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="image">Image {editId !== null && "(leave empty to keep the current one)"}</label>
            <input id="image" name="image" type="file" accept="image/*" onChange={handleFile} />
          </div>
          <button type="submit" className="btn btn-primary">Save Item</button>
        </form>
      )}

      {sections.map((name) => {
        const list = shown.filter((item) => item.category === name);
        if (list.length === 0) return null;
        return (
          <section key={name}>
            <h2 className="stock-title">{name}</h2>
            <div className="stock-grid">
              {list.map((item) => (
                <StockCard key={item.id} item={item} isAdmin={isAdmin} onChange={handleQuantity} onEdit={openForm} onDelete={handleDelete} />
              ))}
            </div>
          </section>
        );
      })}
      {shown.length === 0 && <p className="empty-state">Nothing here.</p>}
    </>
  );
}

export default Stock;
