// The frame around every page: header at the top, footer at the bottom,
// and the current page in the middle (<Outlet />). CC-132: overflow-x-clip lets full-width bands
// (cc-bleed) reach the screen edges without a sideways scroll bar.
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import Header from './Header.jsx';
import Footer from './Footer.jsx';
import IdleWarning from './IdleWarning.jsx';
import VerifyEmailBanner from './VerifyEmailBanner.jsx';

// CC-132: a new page starts at the top (the router keeps the old scroll position otherwise, so a
// long page such as Find a doctor left the next page half scrolled). A #section link is left alone.
function useScrollToTopOnNavigate() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
}

export default function Layout() {
  useScrollToTopOnNavigate();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-mint-50 text-slate-900">
      <Header />
      <VerifyEmailBanner />
      <IdleWarning />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
