// The footer on every page (CC-120, style guide 4): the logo, the clinic network, Help and the
// copyright line. CC-124: deep teal like the top bar; white at 80% on #083F51 is 8.7:1, mint 9.9:1.
import { Link } from 'react-router-dom';

import Logo from './ui/Logo.jsx';

export default function Footer() {
  return (
    <footer className="mt-12 bg-brand-900 text-white/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Logo size={24} tone="light" className="text-base text-white" />
          <p>The ChronoCare clinic network: find a doctor and book online.</p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <Link to="/help" className="text-mint-300 underline hover:text-white">
            Help and clinic contacts
          </Link>
          <p>© {new Date().getFullYear()} ChronoCare</p>
        </div>
      </div>
    </footer>
  );
}
