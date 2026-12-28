import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { ADMIN_CATEGORIES } from "../utils/menu";
import { API, errorMessage, imageUrl, withToken } from "../utils/api";
import { formatPrice } from "../utils/storage";

const EMPTY = {
  name: "", arabic: "", category: "Mezze", price: "", prepTime: "", description: "", ingredients: "",
  vegetarian: false, spicy: false, popular: false,
};
const MAX_IMAGE = 2 * 1024 * 1024; // 2 MB, the same limit as the server

function AdminMenu() {
  const { user } = useContext(AuthContext);
  const [dishes, setDishes] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = adding a new dish
  const [deleteId, setDeleteId] = useState(null); // the dish waiting for a confirmation
  const [error, setError] = useState("");

  const fetchMenu = async () => {
    try {
      const res = await axios.get(`${API}/menu`);
      setDishes(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the menu."));
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleChange = (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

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

  const closeForm = () => {
    setShowForm(false);
    setEditId(null);
    setForm(EMPTY);
    setFile(null);
    setError("");
  };

  const handleEdit = (dish) => {
    setEditId(dish.id);
    setForm({
      name: dish.name, arabic: dish.arabic, category: dish.category, price: dish.price,
      prepTime: dish.prepTime, description: dish.description, ingredients: dish.ingredients, vegetarian: dish.vegetarian,
      spicy: dish.spicy, popular: dish.popular,
    });
    setFile(null);
    setError("");
    setShowForm(true);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const formdata = new FormData();
    Object.entries(form).forEach(([k, v]) => formdata.append(k, v));
    if (file) formdata.append("image", file);

    try {
      if (editId === null) {
        await axios.post(`${API}/menu`, formdata, withToken(user));
      } else {
        await axios.put(`${API}/menu/${editId}`, formdata, withToken(user));
      }
      closeForm();
      await fetchMenu(); // re-read the table
    } catch (err) {
      setError(errorMessage(err, editId === null ? "Insert failed." : "Update failed."));
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await axios.delete(`${API}/menu/${id}`, withToken(user));
      setDeleteId(null);
      await fetchMenu();
    } catch (err) {
      setError(errorMessage(err, "Failed to delete the dish."));
    }
  };

  return (
    <>
      <div className="admin-bar">
        <h2>{dishes.length} dishes</h2>
        <button className="btn btn-primary" onClick={() => (showForm ? closeForm() : setShowForm(true))}>
          {showForm ? "Cancel" : "Add a Dish"}
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}

      {showForm && (
        <form className="panel account-form dish-form" onSubmit={handleSubmit}>
          <h2>{editId === null ? "New dish" : "Edit dish"}</h2>
          <div className="form-row">
            <div className="field">
              <label htmlFor="name">Name *</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} maxLength="100" required />
            </div>
            <div className="field">
              <label htmlFor="arabic">Arabic name</label>
              <input id="arabic" name="arabic" dir="rtl" value={form.arabic} onChange={handleChange} maxLength="100" />
            </div>
          </div>
          <div className="form-row three">
            <div className="field">
              <label htmlFor="category">Category *</label>
              <select id="category" name="category" value={form.category} onChange={handleChange}>
                {ADMIN_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="price">Price ($) *</label>
              <input id="price" name="price" type="number" min="0.25" max="9999" step="0.01" value={form.price} onChange={handleChange} required />
            </div>
            <div className="field">
              <label htmlFor="prepTime">Preparation (min) *</label>
              <input id="prepTime" name="prepTime" type="number" min="1" max="240" value={form.prepTime} onChange={handleChange} required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="description">Description *</label>
            <textarea id="description" name="description" rows="3" value={form.description} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="ingredients">Can be left out (with commas between them)</label>
            <input id="ingredients" name="ingredients" value={form.ingredients} onChange={handleChange} maxLength="255" placeholder="Tomato, Onion, Garlic sauce" />
          </div>
          <div className="checks">
            <label><input type="checkbox" name="vegetarian" checked={form.vegetarian} onChange={handleChange} /> Vegetarian</label>
            <label><input type="checkbox" name="spicy" checked={form.spicy} onChange={handleChange} /> Spicy</label>
            <label><input type="checkbox" name="popular" checked={form.popular} onChange={handleChange} /> Popular</label>
          </div>
          <div className="field">
            <label htmlFor="image">Image {editId !== null && "(leave empty to keep the current one)"}</label>
            <input id="image" name="image" type="file" accept="image/*" onChange={handleFile} />
          </div>
          <button type="submit" className="btn btn-primary">
            {editId === null ? "Save Dish" : "Update Dish"}
          </button>
        </form>
      )}

      <div className="table-box">
        <table>
          <thead>
            <tr><th>Image</th><th>Dish</th><th>Category</th><th>Price</th><th>Action</th></tr>
          </thead>
          <tbody>
            {dishes.map((dish) => (
              <tr key={dish.id}>
                <td><img src={imageUrl(dish.image)} alt={dish.name} /></td>
                <td><strong>{dish.name}</strong><span className="muted">{dish.arabic}</span></td>
                <td>{dish.category}</td>
                <td>{formatPrice(dish.price)}</td>
                <td>
                  <div className="row-buttons">
                    {deleteId === dish.id ? (
                      <>
                        <button className="small-btn delete" onClick={() => handleDelete(dish.id)}>Yes, delete</button>
                        <button className="small-btn" onClick={() => setDeleteId(null)}>Keep</button>
                      </>
                    ) : (
                      <>
                        <button className="small-btn" data-tip="Change this dish" onClick={() => handleEdit(dish)}>Edit</button>
                        <button className="small-btn delete" data-tip="Remove from the menu" onClick={() => setDeleteId(dish.id)}>Delete</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdminMenu;
