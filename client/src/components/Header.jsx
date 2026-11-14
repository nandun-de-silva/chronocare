// Top bar with the logo and the menu. New menu links are added in <div className="flex gap-1">.
import { Link, NavLink } from 'react-router-dom';

const linkClass = ({ isActive }) =>
  `rounded px-3 py-2 text-sm font-medium text-white ${isActive ? 'bg-brand-700' : 'hover:bg-brand-700'}`;

export default function Header() {
  return (
    <header className="bg-brand-600">
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3"
        aria-label="Main"
      >
        <Link to="/" className="text-lg font-bold text-white">
          ChronoCare
        </Link>
        <div className="flex gap-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/doctors" className={linkClass}>
            Find a doctor
          </NavLink>
          <NavLink to="/register" className={linkClass}>
            Register
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
