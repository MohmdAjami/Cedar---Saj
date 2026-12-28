import { Link } from "react-router-dom";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

// Shown in place of a page that the visitor is not allowed to open
function LoginNeeded({ title, text, showLogin }) {
  return (
    <div className="container section">
      <div className="empty-state">
        <LockOutlinedIcon />
        <h2>{title}</h2>
        <p>{text}</p>
        {showLogin ? (
          <Link to="/login" className="btn btn-primary">Log In or Sign Up</Link>
        ) : (
          <Link to="/" className="btn btn-primary">Back to Home</Link>
        )}
      </div>
    </div>
  );
}

export default LoginNeeded;
