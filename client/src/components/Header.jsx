// Top bar with the logo and the menu. New menu links are added inside <div id="main-menu">.
// CC-61 (style guide 4 "Screen sizes" and 7, NFR-RESP-01): on phones the menu folds behind a ☰ button; from
// 768 px it is shown in the bar and wraps onto a second line when it does not fit. On phones the
// button and every menu item are at least 44 px tall (style guide 7, WCAG 2.5.5).
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/auth-context';
import NotificationLink from './NotificationLink.jsx';
import Logo from './ui/Logo.jsx';

const linkClass = ({ isActive }) =>
  `rounded px-3 py-2 text-sm font-medium text-white max-md:flex max-md:min-h-11 max-md:items-center ${isActive ? 'bg-brand-700' : 'hover:bg-brand-700'}`;

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the phone menu when a new page opens.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  function closeOnEscape(event) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false);
      document.getElementById('main-menu-button')?.focus();
    }
  }

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  }

  return (
    <header className="bg-brand-600 shadow-sm">
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-3"
        aria-label="Main"
        onKeyDown={closeOnEscape}
      >
        {/* CC-120: the logo mark is decorative, so the link's name stays "ChronoCare". */}
        <Link
          to="/"
          className="rounded text-lg text-white max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          <Logo size={30} tone="light" />
        </Link>
        <button
          type="button"
          id="main-menu-button"
          className="min-h-11 min-w-11 rounded px-3 py-2 text-2xl leading-none text-white hover:bg-brand-700 md:hidden"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{'☰'}</span>
        </button>
        <div
          id="main-menu"
          className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-1 md:flex md:w-auto md:flex-row md:flex-wrap md:justify-end`}
        >
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/doctors" className={linkClass}>
            Find a doctor
          </NavLink>
          <NavLink to="/help" className={linkClass}>
            Help
          </NavLink>
          {user ? (
            <>
              {user.role === 'PATIENT' && (
                <NavLink to="/support" className={linkClass}>
                  Support
                </NavLink>
              )}
              {(user.role === 'RECEPTIONIST' || user.role === 'ADMIN') && (
                <NavLink to="/staff/support" className={linkClass}>
                  Support
                </NavLink>
              )}
              {user.role === 'ADMIN' && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
              {/* CC-106 doctor dashboard */}
              {user.role === 'DOCTOR' && (
                <NavLink to="/doctor" end className={linkClass}>
                  My appointments
                </NavLink>
              )}
              {user.role === 'PATIENT' && (
                <>
                  <NavLink to="/dashboard" className={linkClass}>
                    My appointments
                  </NavLink>
                  <NavLink to="/profile" className={linkClass}>
                    Profile
                  </NavLink>
                </>
              )}
              {user.role === 'DOCTOR' && (
                <NavLink to="/doctor/availability" className={linkClass}>
                  My availability
                </NavLink>
              )}
              <NotificationLink className={linkClass} />
              <NavLink to="/change-password" className={linkClass}>
                Change password
              </NavLink>
              {/* CC-54 reception */}
              {user.role === 'RECEPTIONIST' && (
                <>
                  <NavLink to="/reception" end className={linkClass}>
                    Today
                  </NavLink>
                  <NavLink to="/reception/patients" className={linkClass}>
                    Find patient
                  </NavLink>
                  <NavLink to="/reception/schedules" className={linkClass}>
                    Schedules
                  </NavLink>
                </>
              )}
              <span className="px-3 py-2 text-sm text-white">Hi, {user.fullName}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded px-3 py-2 text-left text-sm font-medium text-white hover:bg-brand-700 max-md:min-h-11"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Register
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
