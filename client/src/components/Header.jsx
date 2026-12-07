// Top bar (CC-123): the logo, the pages of the signed-in role, Notifications, and an account
// button ("Hi, <name>") that opens Profile, Change password and Log out. New menu links are added
// inside <div id="main-menu">.
// CC-61 (style guide 4 and 7, NFR-RESP-01): on phones everything folds behind a ☰ button, and the
// account items are listed in that menu without a second click; from 768 px the bar shows the
// links and the account items open below the account button. On phones the buttons and every menu
// item are at least 44 px tall (WCAG 2.5.5). The account items stay in the page while closed (only
// hidden), so screen readers and tests find the same items as before.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/auth-context';
import NotificationLink from './NotificationLink.jsx';
import Logo from './ui/Logo.jsx';

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-2 text-sm font-medium text-white max-md:flex max-md:min-h-11 max-md:items-center ${isActive ? 'bg-white/15' : 'hover:bg-white/10'}`;

// CC-124: the one bright action in the bar (visitors and patients).
const ctaClass =
  'rounded-full bg-mint-300 px-4 py-2 text-sm font-semibold text-brand-900 hover:bg-mint-400 max-md:flex max-md:min-h-11 max-md:items-center md:ml-2';

// The account items: white panel on desktop, plain menu lines on phones.
const accountItemClass = ({ isActive } = {}) =>
  `block rounded-lg px-3 py-2 text-left text-sm font-medium max-md:min-h-11 max-md:text-white md:text-slate-800 ${
    isActive
      ? 'max-md:bg-white/15 md:bg-mint-100'
      : 'max-md:hover:bg-white/10 md:hover:bg-slate-100'
  }`;

const ROLE_NAME = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  ADMIN: 'Administrator',
};

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  // Close the menus when a new page opens.
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  // A click anywhere outside the account button and its panel closes the panel.
  useEffect(() => {
    if (!accountOpen) return undefined;
    const onDown = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [accountOpen]);

  function closeOnEscape(event) {
    if (event.key !== 'Escape') return;
    if (accountOpen) {
      setAccountOpen(false);
      document.getElementById('account-button')?.focus();
    } else if (menuOpen) {
      setMenuOpen(false);
      document.getElementById('main-menu-button')?.focus();
    }
  }

  async function handleLogout() {
    setMenuOpen(false);
    setAccountOpen(false);
    await logout();
    navigate('/login');
  }

  return (
    // CC-124: a floating deep-teal bar with rounded ends, sitting on the page's mint ground.
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-4">
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 rounded-3xl bg-brand-900 px-4 py-2 shadow-card md:rounded-full md:pl-6"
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
          className="min-h-11 min-w-11 rounded px-3 py-2 text-2xl leading-none text-white hover:bg-white/10 md:hidden"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{'☰'}</span>
        </button>
        <div
          id="main-menu"
          className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-1 md:flex md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-end`}
        >
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/doctors" className={linkClass}>
            Find a doctor
          </NavLink>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          {user ? (
            <>
              {user.role === 'PATIENT' && (
                <>
                  <NavLink to="/dashboard" className={linkClass}>
                    My appointments
                  </NavLink>
                  <NavLink to="/support" className={linkClass}>
                    Support
                  </NavLink>
                </>
              )}
              {/* CC-106 doctor dashboard */}
              {user.role === 'DOCTOR' && (
                <>
                  <NavLink to="/doctor" end className={linkClass}>
                    My appointments
                  </NavLink>
                  <NavLink to="/doctor/availability" className={linkClass}>
                    My availability
                  </NavLink>
                </>
              )}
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
              {user.role === 'ADMIN' && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
              {(user.role === 'RECEPTIONIST' || user.role === 'ADMIN') && (
                <NavLink to="/staff/support" className={linkClass}>
                  Support
                </NavLink>
              )}
              <NavLink to="/help" className={linkClass}>
                Help
              </NavLink>
              <NotificationLink className={linkClass} />
              {user.role === 'PATIENT' && (
                <NavLink to="/doctors" end className={ctaClass}>
                  Book an appointment
                </NavLink>
              )}
              <div ref={accountRef} className="relative md:ml-2">
                {/* On phones the account items are always listed in the ☰ menu, so the name is a
                    plain heading there; the button that opens and closes them is for wide
                    screens only (its aria-expanded is then always true to what is shown). */}
                <p className="flex min-h-11 items-center px-3 text-sm font-semibold text-white/90 md:hidden">
                  Hi, {user.fullName}
                </p>
                <button
                  type="button"
                  id="account-button"
                  aria-expanded={accountOpen}
                  aria-controls="account-menu"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="hidden items-center gap-2 rounded-full px-3 py-2 text-left text-sm font-medium text-white md:flex md:border md:border-white/30 md:hover:bg-white/10"
                >
                  <span>Hi, {user.fullName}</span>
                  <span aria-hidden="true" className="hidden md:inline">
                    ▾
                  </span>
                </button>
                <div
                  id="account-menu"
                  className={`flex flex-col gap-1 max-md:pl-3 md:absolute md:right-0 md:top-full md:z-20 md:mt-2 md:w-56 md:rounded-xl md:border md:border-slate-200 md:bg-white md:p-2 md:shadow-card ${
                    accountOpen ? '' : 'md:hidden'
                  }`}
                >
                  {ROLE_NAME[user.role] && (
                    <p className="hidden px-3 pt-1 pb-2 text-sm text-slate-600 md:block">
                      Signed in as {ROLE_NAME[user.role]}
                    </p>
                  )}
                  {user.role === 'PATIENT' && (
                    <NavLink to="/profile" className={accountItemClass}>
                      Profile
                    </NavLink>
                  )}
                  <NavLink to="/change-password" className={accountItemClass}>
                    Change password
                  </NavLink>
                  <button type="button" onClick={handleLogout} className={accountItemClass()}>
                    Log out
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/help" className={linkClass}>
                Help
              </NavLink>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <NavLink
                to="/register"
                className="rounded-full border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 max-md:flex max-md:min-h-11 max-md:items-center md:ml-2"
              >
                Register
              </NavLink>
              <NavLink to="/doctors" end className={ctaClass}>
                Book an appointment
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
