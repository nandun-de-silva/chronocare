// The footer on every page (CC-120, style guide 4): the logo, the clinic network, Help and the
// copyright line. Muted text #475569 on white is 7.6:1 (style guide 2).
import { Link } from 'react-router-dom';

import Logo from './ui/Logo.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Logo size={24} className="text-base text-slate-900" />
          <p>The ChronoCare clinic network: find a doctor and book online.</p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <Link to="/help" className="text-brand-700 underline hover:text-brand-600">
            Help and clinic contacts
          </Link>
          <p>© {new Date().getFullYear()} ChronoCare</p>
        </div>
      </div>
    </footer>
  );
}
