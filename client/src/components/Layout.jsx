// The frame around every page: header at the top, footer at the bottom,
// and the current page in the middle (<Outlet />).
import { Outlet } from 'react-router-dom';

import Header from './Header.jsx';
import Footer from './Footer.jsx';
import IdleWarning from './IdleWarning.jsx';
import VerifyEmailBanner from './VerifyEmailBanner.jsx';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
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
