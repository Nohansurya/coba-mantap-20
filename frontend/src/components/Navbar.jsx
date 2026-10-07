import { Link, NavLink } from 'react-router-dom'

const linkClass = ({ isActive }) =>
  `rounded px-2 py-1 ${isActive ? 'font-semibold text-teal-800' : 'text-stone-600 hover:text-stone-900'}`

export default function Navbar() {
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
          Keranjang
        </NavLink>
        <NavLink to="/login" className={linkClass}>
          Masuk
        </NavLink>
      </nav>
    </header>
  )
}
