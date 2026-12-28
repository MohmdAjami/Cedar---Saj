import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import SearchIcon from "@mui/icons-material/Search";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import TuneIcon from "@mui/icons-material/Tune";
import CartBar from "../components/CartBar";
import MenuCard from "../components/MenuCard";
import { CartContext } from "../context/CartContext";
import { API } from "../utils/api";
import { sortCategories } from "../utils/menu";
import "../styles/MenuCard.css";
import "../styles/Menu.css";

function Menu() {
  const { favourites } = useContext(CartContext);

  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("recommended");
  const [vegOnly, setVegOnly] = useState(false);
  const [favOnly, setFavOnly] = useState(false);

  const listRef = useRef(null); // the top of the list of dishes

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await axios.get(`${API}/menu`);
        // The extras are only added to a dish at the counter
        setDishes(res.data.filter((dish) => dish.category !== "Extras"));
      } catch (err) {
        setError("Sorry, we couldn't load the menu. Please refresh the page.");
      }
      setLoading(false);
    };
    fetchMenu();
  }, []);

  const categories = ["All", ...sortCategories(new Set(dishes.map((dish) => dish.category)))];

  const filtered = dishes.filter((dish) => {
    const text = (dish.name + " " + dish.description).toLowerCase();
    const matchesSearch = text.includes(search.toLowerCase());
    const matchesCategory = category === "All" || dish.category === category;
    const matchesVeg = !vegOnly || dish.vegetarian;
    const matchesFav = !favOnly || favourites.includes(dish.id);
    return matchesSearch && matchesCategory && matchesVeg && matchesFav;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "rating") return b.rating - a.rating;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return b.popular - a.popular;
  });

  // Go back to the start of the list when the customer is already below it
  const chooseCategory = (cat) => {
    setCategory(cat);
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView();
  };

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setSortBy("recommended");
    setVegOnly(false);
    setFavOnly(false);
  };

  return (
    <div className="menu-page">
      <header className="page-header">
        <h1>Our Menu</h1>
        <p>Every dish is cooked fresh when you order. Search, filter and add your favourites to the cart.</p>
      </header>

      <div className="container section">
        <div className="menu-toolbar">
          <div className="search-box">
            <SearchIcon />
            <input
              type="text"
              placeholder="Search hummus, taouk, knefeh..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="toolbar-right">
            <label className="check">
              <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
              Vegetarian
            </label>
            <label className="check">
              <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />
              Favourites ({favourites.length})
            </label>
            <div className="sort-box">
              <TuneIcon fontSize="small" />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort dishes">
                <option value="recommended">Recommended</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Top rated</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
          </div>
        </div>

        <div className="category-chips">
          {categories.map((cat) => (
            <button
              key={cat}
              className={category === cat ? "chip active" : "chip"}
              onClick={() => chooseCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading && <div className="empty-state">Loading the menu...</div>}
        {error && <div className="empty-state">{error}</div>}

        {!loading && !error && (
          <>
            <p className="results-count" ref={listRef}>
              Showing <strong>{sorted.length}</strong> of {dishes.length} dishes
            </p>

            {sorted.length > 0 ? (
              // One section for each category that has something to show
              categories.map((cat) => {
                const list = sorted.filter((dish) => dish.category === cat);
                if (list.length === 0) return null;
                return (
                  <section className="menu-section" key={cat}>
                    <h2>{cat} <span>{list.length}</span></h2>
                    <div className="menu-grid">
                      {list.map((dish) => <MenuCard key={dish.id} item={dish} />)}
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="empty-state">
                <SearchOffIcon />
                <h3>No dishes match your search</h3>
                <p>Try another word or clear the filters.</p>
                <button className="btn btn-primary" onClick={resetFilters}>
                  Clear filters
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <CartBar />
    </div>
  );
}

export default Menu;
