// Top bar with the logo and the menu. New menu links are added in <div className="flex flex-wrap justify-end gap-1">; it wraps onto a second line on narrow screens (CC-61).
import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/auth-context';
import NotificationLink from './NotificationLink.jsx';

const linkClass = ({ isActive }) =>
  `rounded px-3 py-2 text-sm font-medium text-white ${isActive ? 'bg-brand-700' : 'hover:bg-brand-700'}`;

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="bg-brand-600">
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-3"
        aria-label="Main"
      >
        <Link
          to="/"
          className="text-lg font-bold text-white max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ChronoCare
        </Link>
        <div className="flex flex-wrap justify-end gap-1">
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
                <NavLink to="/doctor" className={linkClass}>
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
                className="rounded px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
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
