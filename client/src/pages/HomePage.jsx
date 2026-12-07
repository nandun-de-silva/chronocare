// Home page (CC-120, redesigned in CC-122 and CC-132). ChronoCare is about appointment times, so the first
// screen shows them: on the left the welcome and the doctor-name search, on the right a board of
// real next free times from GET /api/doctors. Below: quick specialisation links, the right links
// for the visitor or the signed-in role, how booking works (a real 3-step sequence) and the
// clinics' phone numbers from GET /api/faqs (the Help page's data).
// Every section that needs data is left out quietly if its request fails; the search, the links
// and the steps always work. Staff see their dashboard link first and no booking explainer.
// CC-132: full-width photo hero with the free-times board floating over the photo, a drifting
// picture strip, why-ChronoCare points, specialisation cards with photos, and a closing call to
// book. Sections slide up as they scroll into view (Reveal); all motion stops for reduced motion.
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
  ShieldIcon,
  StethoscopeIcon,
  UserIcon,
} from '../components/ui/Icons.jsx';
import DoctorAvatar from '../components/ui/DoctorAvatar.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { PHOTOS, photoForSpecialisation } from '../assets/photos/index.js';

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
      className="cc-fade-in rounded-3xl border border-white/20 bg-brand-900/85 p-5 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 text-mint-300">
        <span aria-hidden="true" className="cc-live-dot h-2.5 w-2.5 rounded-full bg-mint-300" />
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

// Three plain promises, each one a real rule of the booking system (CC-3).
const PROMISES = [
  {
    icon: CalendarIcon,
    title: 'Only real free times',
    text: 'You only see times that are really free, and the time you pick is held for you while you confirm.',
  },
  {
    icon: ClockIcon,
    title: 'Change your mind online',
    text: 'Reschedule or cancel up to 2 hours before your visit, without a phone call.',
  },
  {
    icon: ShieldIcon,
    title: 'Your details stay private',
    text: 'Secure sign-in over HTTPS, and your visit notes are never shown to reception staff.',
  },
];

// The drifting picture strip: every photo twice, so the loop has no gap.
const STRIP = [
  PHOTOS.reception,
  PHOTOS.generalMedicine,
  PHOTOS.waitingArea,
  PHOTOS.cardiology,
  PHOTOS.bookingAtHome,
  PHOTOS.dermatology,
  PHOTOS.orthopaedics,
  PHOTOS.doctorTeam,
];

// WCAG 2.2.2: the strip moves for more than 5 seconds, so it has a Pause / Play button.
function PictureStrip() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="space-y-3">
      <div className="cc-marquee-frame cc-bleed overflow-hidden" aria-hidden="true">
        <ul className={`cc-marquee gap-4 py-2 ${paused ? 'is-paused' : ''}`}>
          {[...STRIP, ...STRIP].map((p, i) => (
            <li
              key={i}
              className="h-44 w-64 shrink-0 overflow-hidden rounded-3xl bg-brand-100 sm:h-56 sm:w-80"
            >
              <img src={p.src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
          className="cc-press inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-medium text-brand-700 hover:border-brand-600"
        >
          {paused ? 'Play pictures' : 'Pause pictures'}
        </button>
      </div>
    </div>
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
    <div className="space-y-20">
      {/* Hero: deep teal across the full width, the welcome and search on the left, a photo on the
          right with the real next free times floating over it. */}
      <section className="hero-deep on-brand cc-bleed -mt-8 overflow-hidden px-4 pt-14 pb-20 sm:pt-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div className="max-w-xl">
            <p className="cc-rise-in text-sm font-semibold tracking-[0.12em] text-mint-300 uppercase">
              Online booking for every ChronoCare clinic
            </p>
            <h1 className="cc-rise-in mt-4 text-5xl font-medium leading-[1.05] text-white sm:text-6xl lg:text-7xl">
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
                  className="min-h-11 w-full min-w-0 flex-1 rounded-full border-0 px-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                />
                <button
                  type="submit"
                  className="cc-press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-900 px-6 font-semibold text-white hover:bg-brand-700"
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
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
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
          <div className="relative lg:pl-6">
            <div className="overflow-hidden rounded-[2rem] shadow-2xl">
              <img
                src={PHOTOS.hero.src}
                alt={PHOTOS.hero.alt}
                fetchPriority="high"
                className="cc-ken-burns aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
              />
            </div>
            {doctors.length > 0 && (
              <div className="relative -mt-24 px-3 sm:px-6 lg:absolute lg:-bottom-10 lg:-left-10 lg:mt-0 lg:w-[23rem] lg:px-0">
                <div className="cc-float">
                  <FreeTimesBoard doctors={doctors} />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <Reveal as="section" aria-labelledby="start-heading">
        <h2 id="start-heading" className="text-3xl font-medium text-brand-900 sm:text-4xl">
          {user ? `Hello, ${user.fullName}` : 'Get started'}
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
      </Reveal>

      <section aria-labelledby="about-heading" className="space-y-10">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="cc-eyebrow">Here when you need us</p>
          <h2
            id="about-heading"
            className="mt-4 text-3xl leading-snug font-medium text-brand-900 sm:text-4xl"
          >
            Every ChronoCare clinic, specialisation and doctor’s free time in one place, so booking
            a visit is as easy as choosing a time.
          </h2>
        </Reveal>
        <PictureStrip />
        <Reveal className="text-center">
          <Link to="/about" className="btn-primary cc-press rounded-full px-6 py-3">
            More about ChronoCare
          </Link>
        </Reveal>
      </section>

      <section aria-labelledby="why-heading">
        <Reveal>
          <p className="cc-eyebrow">Why patients use ChronoCare</p>
          <h2 id="why-heading" className="mt-3 text-4xl font-medium text-brand-900 sm:text-5xl">
            Booking without the phone queue
          </h2>
        </Reveal>
        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {PROMISES.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 120}>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-brand-700">
                <Icon size={28} />
              </span>
              <h3 className="mt-4 font-display text-2xl text-slate-900">{title}</h3>
              <p className="mt-2 text-slate-700">{text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {specialisations.length > 0 && (
        <section
          aria-labelledby="specialties-heading"
          className="on-brand cc-bleed bg-brand-900 px-4 py-20 text-white"
        >
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <p className="text-sm font-semibold tracking-[0.12em] text-mint-300 uppercase">
                Our specialisations
              </p>
              <h2 id="specialties-heading" className="mt-3 text-4xl font-medium sm:text-5xl">
                Care for the whole family
              </h2>
            </Reveal>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {specialisations.map((s, i) => {
                const photo = photoForSpecialisation(s.name);
                return (
                  <Reveal as="li" key={s.id} delay={(i % 3) * 120}>
                    <Link
                      to={`/doctors?specialisationId=${s.id}`}
                      className="cc-lift cc-zoom group block overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/15"
                    >
                      <span className="block h-48 overflow-hidden">
                        <img
                          src={photo.src}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="flex items-center justify-between gap-3 p-5">
                        <span className="font-display text-2xl text-white">{s.name}</span>
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-300 text-brand-900 transition-transform duration-300 group-hover:translate-x-1"
                        >
                          →
                        </span>
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {!staff && (
        <section aria-labelledby="how-heading">
          <Reveal className="grid items-center gap-10 rounded-[2rem] bg-mint-100 p-6 sm:p-12 lg:grid-cols-2">
            <div>
              <p className="cc-eyebrow">How it works</p>
              <h2 id="how-heading" className="mt-3 text-4xl font-medium text-brand-900">
                How booking works
              </h2>
              <ol className="mt-8 space-y-4">
                {STEPS.map(({ icon: Icon, title, text }, i) => (
                  <li
                    key={title}
                    className="cc-lift flex items-start gap-4 rounded-2xl bg-white p-5 shadow-card"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                      <Icon size={22} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-brand-700">
                        Step {i + 1}
                      </span>
                      <span className="block text-lg font-semibold text-slate-900">{title}</span>
                      <span className="mt-1 block text-slate-700">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="overflow-hidden rounded-3xl">
              <img
                src={PHOTOS.bookingAtHome.src}
                alt={PHOTOS.bookingAtHome.alt}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
              />
            </div>
          </Reveal>
        </section>
      )}

      {clinics.length > 0 && (
        <Reveal as="section" aria-labelledby="clinics-phone-heading">
          <p className="cc-eyebrow">Our clinics</p>
          <h2
            id="clinics-phone-heading"
            className="mt-3 text-4xl font-medium text-brand-900 sm:text-5xl"
          >
            Call a clinic
          </h2>
          <p className="mt-3 max-w-md text-slate-700">
            Prefer to talk to someone? Our reception teams can book for you by phone.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clinics.map((c) => (
              <li
                key={c.id}
                className="cc-lift flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-card"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint-100 text-brand-700">
                  <MapPinIcon size={20} />
                </span>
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
        </Reveal>
      )}
    </div>
  );
}
