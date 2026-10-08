import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";

const linkClass = ({ isActive }) =>
  `rounded px-2 py-1 ${isActive ? "font-semibold text-teal-800" : "text-stone-600 hover:text-stone-900"}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="border-b border-stone-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to="/" className="mr-auto text-lg font-bold text-teal-800">
          Rental Bali
        </Link>
        <NavLink to="/vehicles" className={linkClass}>
          Armada
        </NavLink>
        <NavLink to="/cart" className={linkClass}>
          Keranjang{items.length > 0 && ` (${items.length})`}
        </NavLink>
        {user ? (
          <>
            <span className="text-sm text-stone-600">Halo, {user.name}</span>
            <button
              onClick={handleLogout}
              className="rounded px-2 py-1 text-stone-600 hover:text-stone-900"
            >
              Keluar
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={linkClass}>
              Masuk
            </NavLink>
            <NavLink to="/register" className={linkClass}>
              Daftar
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
