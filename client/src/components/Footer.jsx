// The footer on every page (CC-120, style guide 4). CC-124: deep teal like the top bar.
// CC-132: a "book your next visit" band for visitors and patients, link columns (patients,
// ChronoCare, legal) and the copyright line. White at 80% on #083F51 is 8.7:1, mint-300 is 9.9:1.
import { Link } from 'react-router-dom';

import { useAuth } from '../auth/auth-context';
import Logo from './ui/Logo.jsx';

const linkClass =
  'inline-flex min-h-11 items-center text-white/80 underline-offset-4 transition-colors duration-200 hover:text-mint-300 hover:underline md:min-h-0 md:py-1';

function Column({ title, links }) {
  return (
    <div>
      <h2 className="font-sans text-base font-semibold text-white">{title}</h2>
      <ul className="mt-3 space-y-1">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className={linkClass}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const user = useAuth()?.user;
  const showBand = !user || user.role === 'PATIENT';
  const patientLinks = user
    ? [
        ['/doctors', 'Find a doctor'],
        ...(user.role === 'PATIENT' ? [['/dashboard', 'My appointments']] : []),
      ]
    : [
        ['/doctors', 'Find a doctor'],
        ['/login', 'Log in'],
        ['/register', 'Create an account'],
      ];

  return (
    <footer className="on-brand mt-16 bg-brand-900 text-white/80">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-8">
        {showBand && (
          <div className="mb-12 flex flex-col gap-6 rounded-[2rem] bg-brand-700 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <p className="max-w-xl font-display text-3xl leading-tight text-white sm:text-4xl">
              Your next visit is a few clicks away.
            </p>
            <Link
              to="/doctors"
              className="cc-press inline-flex min-h-11 shrink-0 items-center justify-center gap-3 rounded-full bg-mint-300 px-6 py-3 font-semibold text-brand-900 hover:bg-mint-400"
            >
              Book an appointment
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo size={28} tone="light" className="text-lg text-white" />
            <p className="max-w-xs text-sm">
              The ChronoCare clinic network: find a doctor and book online.
            </p>
          </div>
          <Column title="Patients" links={patientLinks} />
          <Column
            title="ChronoCare"
            links={[
              ['/about', 'About ChronoCare'],
              ['/help', 'Help and clinic contacts'],
            ]}
          />
          <Column
            title="Legal"
            links={[
              ['/privacy', 'Privacy policy'],
              ['/terms', 'Terms of use'],
              ['/accessibility', 'Accessibility'],
            ]}
          />
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} ChronoCare</p>
          <p>In an emergency, call 1990 (Suwa Seriya ambulance).</p>
        </div>
      </div>
    </footer>
  );
}
