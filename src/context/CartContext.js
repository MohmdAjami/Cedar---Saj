import { createContext, useEffect, useState } from "react";
import { KEYS, load, save } from "../utils/storage";

export const CartContext = createContext();

export const DELIVERY_FEE = 2;

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => load(KEYS.cart, []));
  const [favourites, setFavourites] = useState(() => load(KEYS.favourites, []));

  useEffect(() => save(KEYS.cart, cart), [cart]);
  useEffect(() => save(KEYS.favourites, favourites), [favourites]);

  const addToCart = (item) => {
    const exists = cart.find((c) => c.id === item.id);
    if (exists) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c)));
    } else {
      setCart([...cart, { id: item.id, name: item.name, price: item.price, qty: 1 }]);
    }
  };

  const changeQty = (id, amount) => {
    const updated = cart
      .map((c) => (c.id === id ? { ...c, qty: c.qty + amount } : c))
      .filter((c) => c.qty > 0);
    setCart(updated);
  };

  const removeFromCart = (id) => setCart(cart.filter((c) => c.id !== id));
  const clearCart = () => setCart([]);

  // Use the newest names and prices of the menu, and drop the deleted dishes
  const refreshCart = (dishes) => {
    const updated = cart
      .map((c) => {
        const dish = dishes.find((d) => d.id === c.id);
        return dish ? { ...c, name: dish.name, price: dish.price } : null;
      })
      .filter((c) => c !== null);
    setCart(updated);
  };

  const cartCount = cart.reduce((sum, c) => sum + c.qty, 0);
  const subtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);

  const toggleFavourite = (id) => {
    if (favourites.includes(id)) {
      setFavourites(favourites.filter((f) => f !== id));
    } else {
      setFavourites([...favourites, id]);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart, cartCount, subtotal, addToCart, changeQty, removeFromCart, clearCart, refreshCart,
        favourites, toggleFavourite,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
