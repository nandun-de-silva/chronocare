// Home page (CC-120): a hero with the logo and a doctor-name search, links that fit the visitor or
// the signed-in role, how booking works in 3 steps, and the clinics' phone numbers. The clinics
// come from GET /api/faqs, the same public data the Help page loads; if it cannot be loaded, the
// phone section is left out and the rest of the page still works.
// The API and database check that used to be here is in docs/setup-guide.md (open /api/health).
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import {
  CalendarIcon,
  CheckCircleIcon,
  HelpIcon,
  PhoneIcon,
  SearchIcon,
  UserIcon,
} from '../components/ui/Icons.jsx';
import { LogoMark } from '../components/ui/Logo.jsx';

// Where each signed-in staff role starts (the same pages the login sends them to).
const STAFF_DASHBOARD = {
  DOCTOR: { to: '/doctor', hint: "Today's appointments and your week" },
  RECEPTIONIST: { to: '/reception', hint: "Today's appointments at your clinic" },
  ADMIN: { to: '/admin', hint: 'Users, doctors, clinics and reports' },
};

const STEPS = [
  {
    icon: SearchIcon,
    title: 'Find a doctor',
    text: 'Search by name, specialisation, clinic or date.',
  },
  {
    icon: CalendarIcon,
    title: 'Choose a time',
    text: 'Log in or register, then pick a free time and check your details.',
  },
  {
    icon: CheckCircleIcon,
    title: 'Get your confirmation',
    text: 'Your booking is confirmed straight away, with a reference number.',
  },
];

// One big link: an icon, a title and a short line, the whole card clickable.
function BigLink({ to, icon: Icon, label, hint }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-brand-600 hover:bg-brand-50"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon size={22} />
      </span>
      <span>
        <span className="block font-semibold text-brand-700">{label}</span>
        <span className="block text-sm text-slate-600">{hint}</span>
      </span>
    </Link>
  );
}

export default function HomePage() {
  const user = useAuth()?.user;
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [clinics, setClinics] = useState([]);

  useEffect(() => {
    let live = true;
    apiFetch('/faqs')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => live && setClinics(body.data?.clinics ?? []))
      .catch(() => live && setClinics([]));
    return () => {
      live = false;
    };
  }, []);

  function search(event) {
    event.preventDefault();
    const trimmed = name.trim();
    navigate(trimmed ? `/doctors?${new URLSearchParams({ name: trimmed })}` : '/doctors');
  }

  const staff = STAFF_DASHBOARD[user?.role];
  return (
    <div className="space-y-10">
      {/* Hero. White on brand #0F6E8C is 5.79:1 and on brand deep #083F51 11.41:1 (style guide 2). */}
      <section className="on-brand -mx-4 -mt-8 bg-gradient-to-br from-brand-600 to-brand-900 px-4 py-10 text-white sm:mx-0 sm:mt-0 sm:rounded-2xl sm:px-10 sm:py-12">
        <div className="max-w-2xl">
          <LogoMark size={56} tone="light" />
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Welcome to ChronoCare</h1>
          <p className="mt-3 text-lg">
            Find doctors and healthcare services across our clinics, and book your appointment
            online.
          </p>
          <form onSubmit={search} role="search" className="mt-6">
            <label htmlFor="home-doctor-name" className="block font-medium">
              Doctor name
            </label>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row">
              <input
                id="home-doctor-name"
                type="search"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Perera"
                maxLength={100}
                className="cc-input sm:flex-1"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2 font-semibold text-brand-700 hover:bg-brand-50"
              >
                <SearchIcon size={20} />
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      <section aria-labelledby="start-heading">
        <h2 id="start-heading" className="text-xl font-semibold">
          {user ? `Hello, ${user.fullName}` : 'Get started'}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <BigLink
            to="/doctors"
            icon={SearchIcon}
            label="Find a doctor"
            hint="All doctors, services and clinics"
          />
          {!user && (
            <>
              <BigLink
                to="/login"
                icon={UserIcon}
                label="Log in"
                hint="See and change your bookings"
              />
              <BigLink
                to="/register"
                icon={CheckCircleIcon}
                label="Register"
                hint="Create a free patient account"
              />
            </>
          )}
          {user?.role === 'PATIENT' && (
            <BigLink
              to="/dashboard"
              icon={CalendarIcon}
              label="My appointments"
              hint="Upcoming and past bookings"
            />
          )}
          {staff && (
            <BigLink
              to={staff.to}
              icon={CalendarIcon}
              label="Go to my dashboard"
              hint={staff.hint}
            />
          )}
          <BigLink to="/help" icon={HelpIcon} label="Help" hint="Questions and clinic contacts" />
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-xl font-semibold">
          How booking works
        </h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="cc-card flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                <Icon size={22} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-600">Step {i + 1}</span>
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-slate-700">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {clinics.length > 0 && (
        <section aria-labelledby="clinics-phone-heading">
          <h2 id="clinics-phone-heading" className="text-xl font-semibold">
            Call a clinic
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {clinics.map((c) => (
              <li key={c.id} className="cc-card flex items-start gap-3">
                <PhoneIcon size={22} className="mt-0.5 shrink-0 text-brand-700" />
                <span>
                  <span className="block font-semibold">{c.name}</span>
                  <span className="block text-sm text-slate-600">{c.city}</span>
                  <a
                    href={`tel:${c.phoneNumber}`}
                    className="text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
                  >
                    {c.phoneNumber}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
