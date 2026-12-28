import { useContext } from "react";
import { Link } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import { CartContext } from "../context/CartContext";
import { formatPrice } from "../utils/storage";
import "../styles/CartBar.css";

// Floats at the bottom of the menu while the cart has something in it
function CartBar() {
  const { cartCount, subtotal } = useContext(CartContext);
  if (cartCount === 0) return null;

  return (
    <div className="cart-bar-place">
      <Link to="/cart" className="cart-bar">
        <span className="cart-bar-icon">
          <ShoppingBagOutlinedIcon />
          {/* The key changes with the number, so the animation plays again */}
          <b key={cartCount}>{cartCount}</b>
        </span>
        <span className="cart-bar-total">{formatPrice(subtotal)}</span>
        <span className="cart-bar-go">Checkout <ArrowForwardIcon fontSize="small" /></span>
      </Link>
    </div>
  );
}

export default CartBar;
