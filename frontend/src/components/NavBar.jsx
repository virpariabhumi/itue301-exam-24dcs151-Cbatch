import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <nav className="navbar">
      <span className="navbar-brand">SwiftParcel</span>
      <div className="navbar-links">
        {!token && <Link to="/">Login</Link>}
        {token && role !== "agent" && <Link to="/book">Book Parcel</Link>}
        {token && role !== "agent" && <Link to="/my-parcels">My Parcels</Link>}
        {token && role === "agent" && <Link to="/agent">Agent Panel</Link>}
        {token && (
          <button className="link-button" onClick={handleLogout}>
            Logout{customer && customer.name ? ` (${customer.name})` : ""}
          </button>
        )}
      </div>
    </nav>
  );
}

export default NavBar;