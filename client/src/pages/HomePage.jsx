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
import DoctorAvatar from '../components/ui/DoctorAvatar.jsx';
import { ClinicIllustration } from '../components/ui/Illustration.jsx';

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
      className={`cc-press group flex items-center gap-4 rounded-2xl border p-5 ${
        strong
          ? 'border-brand-900 bg-brand-900 text-white hover:bg-brand-700'
          : 'border-slate-200 bg-white hover:border-brand-600'
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
          strong ? 'bg-mint-300 text-brand-900' : 'bg-mint-100 text-brand-700'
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
      style={{ animationDelay: '120ms' }}
      className="cc-fade-in rounded-3xl border border-white/20 bg-white/10 p-5 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 text-mint-300">
        <ClockIcon size={20} />
        <h2 id="free-times-heading" className="text-xl text-white">
          Next free times
        </h2>
      </div>
      <ul className="mt-3 divide-y divide-white/10">
        {doctors.map((d, i) => (
          <li key={d.id} className="cc-fade-in" style={{ animationDelay: `${160 + i * 40}ms` }}>
            <Link
              to={`/doctors/${d.id}`}
              className="group flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition-colors duration-200 ease-out hover:bg-white/10"
            >
              <DoctorAvatar name={d.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-white">Dr {d.name}</span>
                <span className="block truncate text-sm text-white/75">
                  {d.specialisation?.name}
                  {d.clinics?.[0] ? `, ${d.clinics[0].name.replace(/^ChronoCare /, '')}` : ''}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-mint-300 px-3 py-1 text-sm font-semibold text-brand-900 transition-colors duration-200 ease-out group-hover:bg-mint-400">
                {shortTime(d.nextAvailableSlot.startsAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/doctors"
        className="mt-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-mint-300 underline"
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
      <section className="hero-deep on-brand overflow-hidden -mx-4 -mt-8 px-4 py-12 sm:mx-0 sm:mt-0 sm:rounded-[2rem] sm:px-12 sm:py-16">
        <div
          className={`grid items-center gap-10 ${doctors.length > 0 ? 'lg:grid-cols-[1.15fr_1fr]' : ''}`}
        >
          <div className="max-w-xl">
            <h1 className="cc-rise-in text-5xl font-medium leading-[1.05] text-white sm:text-6xl">
              Welcome to ChronoCare
            </h1>
            <p className="cc-rise-in mt-5 max-w-lg text-lg text-white/85">
              Find doctors and healthcare services across our clinics, and book your appointment
              online.
            </p>
            <form onSubmit={search} role="search" className="mt-8">
              <label htmlFor="home-doctor-name" className="block font-semibold text-mint-300">
                Doctor name
              </label>
              <div className="mt-2 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-2xl sm:flex-row sm:rounded-full">
                <input
                  id="home-doctor-name"
                  type="search"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Perera"
                  maxLength={100}
                  className="min-h-11 w-full min-w-0 flex-1 rounded-full border-0 px-4 text-base text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-900 px-6 font-semibold text-white hover:bg-brand-700"
                >
                  <SearchIcon size={20} />
                  Search
                </button>
              </div>
            </form>
            {specialisations.length > 0 && (
              <nav aria-label="Specialisations" className="mt-6">
                <p className="text-sm font-medium text-white/80">Or choose a specialisation</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {specialisations.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/doctors?specialisationId=${s.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur hover:bg-white/20"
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
        <h2 id="start-heading" className="text-3xl font-medium text-brand-900">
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
          <h2 id="how-heading" className="text-3xl font-medium text-brand-900">
            How booking works
          </h2>
          <ol className="mt-6 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative">
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-14 right-0 top-6 hidden h-px bg-mint-300 sm:block"
                  />
                )}
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white ring-8 ring-mint-50">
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
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 id="clinics-phone-heading" className="text-3xl font-medium text-brand-900">
                Call a clinic
              </h2>
              <p className="mt-2 max-w-md text-slate-700">
                Prefer to talk to someone? Our reception teams can book for you by phone.
              </p>
            </div>
            <ClinicIllustration className="hidden h-auto w-48 shrink-0 sm:block" />
          </div>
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
