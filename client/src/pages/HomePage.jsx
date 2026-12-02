// Home page (CC-120, redesigned in CC-122). ChronoCare is about appointment times, so the first
// screen shows them: on the left the welcome and the doctor-name search, on the right a board of
// real next free times from GET /api/doctors. Below: quick specialisation links, the right links
// for the visitor or the signed-in role, how booking works (a real 3-step sequence) and the
// clinics' phone numbers from GET /api/faqs (the Help page's data).
// Every section that needs data is left out quietly if its request fails; the search, the links
// and the steps always work. Staff see their dashboard link first and no booking explainer.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  HelpIcon,
  MapPinIcon,
  PhoneIcon,
  SearchIcon,
  StethoscopeIcon,
  UserIcon,
} from '../components/ui/Icons.jsx';

// A short time for the board, e.g. "Thu 3 Dec, 9:00 am" (Sri Lanka time), so names keep room.
const SHORT_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
const shortTime = (iso) => SHORT_TIME.format(new Date(iso)).replace(' at ', ', ');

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

// Reads a list from a public endpoint; anything unexpected becomes an empty list.
async function loadList(path, pick = (body) => body.data) {
  try {
    const res = await apiFetch(path);
    if (!res.ok) return [];
    const list = pick(await res.json());
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function RoleLink({ to, icon: Icon, label, hint, strong = false }) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-4 rounded-xl border p-4 transition-colors ${
        strong
          ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
          : 'border-slate-200 bg-white hover:border-brand-600'
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
          strong ? 'bg-white/15 text-white' : 'bg-brand-50 text-brand-700'
        }`}
      >
        <Icon size={22} />
      </span>
      <span>
        <span className={`block font-semibold ${strong ? 'text-white' : 'text-brand-900'}`}>
          {label}
        </span>
        <span className={`block text-sm ${strong ? 'text-white/85' : 'text-slate-600'}`}>
          {hint}
        </span>
      </span>
    </Link>
  );
}

// The memorable part of the page: real next free times, shown like a clinic's day board.
function FreeTimesBoard({ doctors }) {
  return (
    <section
      aria-labelledby="free-times-heading"
      className="rounded-2xl border border-brand-100 bg-white p-5 shadow-card"
    >
      <div className="flex items-center gap-2 text-brand-900">
        <ClockIcon size={20} />
        <h2 id="free-times-heading" className="font-semibold">
          Next free times
        </h2>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {doctors.map((d) => (
          <li key={d.id}>
            <Link
              to={`/doctors/${d.id}`}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-brand-50"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold text-slate-900">Dr {d.name}</span>
                <span className="block truncate text-sm text-slate-600">
                  {d.specialisation?.name}
                  {d.clinics?.[0] ? `, ${d.clinics[0].name.replace(/^ChronoCare /, '')}` : ''}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
                {shortTime(d.nextAvailableSlot.startsAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/doctors"
        className="mt-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand-700 underline"
      >
        See all doctors and times
      </Link>
    </section>
  );
}

export default function HomePage() {
  const user = useAuth()?.user;
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [clinics, setClinics] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [specialisations, setSpecialisations] = useState([]);

  useEffect(() => {
    let live = true;
    loadList('/faqs', (body) => body.data?.clinics).then((list) => live && setClinics(list));
    loadList('/doctors?limit=12').then(
      (list) =>
        live &&
        setDoctors(
          list.filter((d) => d && d.id && d.name && d.nextAvailableSlot?.startsAt).slice(0, 4),
        ),
    );
    loadList('/specialisations').then(
      (list) => live && setSpecialisations(list.filter((s) => s && s.id && s.name).slice(0, 8)),
    );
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
    <div className="space-y-12">
      {/* Hero: a light timetable grid behind the welcome, and the free-times board beside it. */}
      <section className="hero-timetable overflow-hidden -mx-4 -mt-8 px-4 py-10 sm:mx-0 sm:mt-0 sm:rounded-3xl sm:px-10 sm:py-14">
        <div
          className={`grid items-center gap-10 ${doctors.length > 0 ? 'lg:grid-cols-[1.15fr_1fr]' : ''}`}
        >
          <div className="max-w-xl">
            <h1 className="text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
              Welcome to ChronoCare
            </h1>
            <p className="mt-4 text-lg text-slate-700">
              Find doctors and healthcare services across our clinics, and book your appointment
              online.
            </p>
            <form onSubmit={search} role="search" className="mt-8">
              <label htmlFor="home-doctor-name" className="block font-semibold text-brand-900">
                Doctor name
              </label>
              <div className="mt-2 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-card ring-1 ring-brand-100 sm:flex-row">
                <input
                  id="home-doctor-name"
                  type="search"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Perera"
                  maxLength={100}
                  className="min-h-11 w-full min-w-0 flex-1 rounded-xl border-0 px-3 text-base outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-6"
                >
                  <SearchIcon size={20} />
                  Search
                </button>
              </div>
            </form>
            {specialisations.length > 0 && (
              <nav aria-label="Specialisations" className="mt-6">
                <p className="text-sm font-medium text-slate-700">Or choose a specialisation</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {specialisations.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/doctors?specialisationId=${s.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand-100 bg-white px-4 text-sm font-medium text-brand-900 hover:border-brand-600"
                      >
                        <StethoscopeIcon size={16} />
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
          {doctors.length > 0 && <FreeTimesBoard doctors={doctors} />}
        </div>
      </section>

      <section aria-labelledby="start-heading">
        <h2 id="start-heading" className="text-2xl font-semibold text-brand-900">
          {user ? `Hello, ${user.fullName}` : 'Get started'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {staff && (
            <RoleLink
              to={staff.to}
              icon={CalendarIcon}
              label="Go to my dashboard"
              hint={staff.hint}
              strong
            />
          )}
          {user?.role === 'PATIENT' && (
            <RoleLink
              to="/dashboard"
              icon={CalendarIcon}
              label="My appointments"
              hint="Upcoming and past bookings"
              strong
            />
          )}
          <RoleLink
            to="/doctors"
            icon={SearchIcon}
            label="Find a doctor"
            hint="All doctors, services and clinics"
          />
          {!user && (
            <>
              <RoleLink
                to="/register"
                icon={CheckCircleIcon}
                label="Register"
                hint="Create a free patient account"
                strong
              />
              <RoleLink
                to="/login"
                icon={UserIcon}
                label="Log in"
                hint="See and change your bookings"
              />
            </>
          )}
          <RoleLink to="/help" icon={HelpIcon} label="Help" hint="Questions and clinic contacts" />
        </div>
      </section>

      {!staff && (
        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-2xl font-semibold text-brand-900">
            How booking works
          </h2>
          <ol className="mt-6 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative">
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-14 right-0 top-6 hidden h-px bg-brand-100 sm:block"
                  />
                )}
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white ring-8 ring-white">
                  <Icon size={22} />
                </span>
                <span className="mt-4 block text-sm font-semibold text-brand-700">
                  Step {i + 1}
                </span>
                <span className="block text-lg font-semibold text-slate-900">{title}</span>
                <span className="mt-1 block max-w-xs text-slate-700">{text}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {clinics.length > 0 && (
        <section aria-labelledby="clinics-phone-heading">
          <h2 id="clinics-phone-heading" className="text-2xl font-semibold text-brand-900">
            Call a clinic
          </h2>
          <ul className="mt-4 grid divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
            {clinics.map((c) => (
              <li key={c.id} className="flex items-start gap-3 p-5 sm:border-b sm:border-slate-100">
                <MapPinIcon size={20} className="mt-1 shrink-0 text-brand-700" />
                <span>
                  <span className="block font-semibold text-slate-900">{c.name}</span>
                  <span className="block text-sm text-slate-600">{c.city}</span>
                  <a
                    href={`tel:${c.phoneNumber}`}
                    className="mt-1 inline-flex min-h-11 items-center gap-2 font-medium text-brand-700 underline"
                  >
                    <PhoneIcon size={16} />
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
