// Patient dashboard (CC-51, UC-11; CC-5 FR-PDASH-01 to 10; wireframe search/patient-dashboard).
// The page a patient lands on after logging in. Read only: nothing here changes data.
// The verify-email banner (UC-11 3b) is shown by Layout on every page (CC-38).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { formatSlot } from '../utils/format';
import { DashboardHero, StatCards } from '../components/ui/Dashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { CalendarIcon } from '../components/ui/Icons.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/PageStates.jsx';

export default function PatientDashboardPage() {
  const { user } = useAuth() || {};
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [data, setData] = useState(null);

  useEffect(() => {
    let current = true;
    apiFetch('/patients/me/dashboard')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => {
        if (!current) return;
        setData(body);
        setStatus('ready');
      })
      .catch(() => current && setStatus('error'));
    return () => {
      current = false;
    };
  }, []);

  const firstName = user?.fullName?.split(' ')[0];

  if (status === 'loading') {
    return <LoadingState message="Loading your appointments…" />;
  }

  if (status === 'error') {
    return (
      <section>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome{firstName ? `, ${firstName}` : ''}
        </h1>
        <ErrorState
          message="Your appointments could not be loaded. Check your connection and refresh the page."
          className="mt-4"
        />
      </section>
    );
  }

  const { upcoming, upcomingTotal, previous, notifications, services } = data;

  return (
    <section>
      <DashboardHero title={`Welcome${firstName ? `, ${firstName}` : ''}`} user={user} />

      {/* CC-120: the next appointment (the first upcoming one, already in the dashboard data). */}
      {upcoming.length > 0 && (
        <aside
          aria-label="Your next appointment"
          className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
            <CalendarIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-600">Your next appointment</p>
            <p className="text-lg font-semibold text-slate-900">
              {formatSlot(upcoming[0].startsAt)}
            </p>
            <p className="text-sm text-slate-700">
              {[upcoming[0].doctor?.name, upcoming[0].clinic?.name].filter(Boolean).join(' · ')}
            </p>
          </div>
          <StatusBadge status={upcoming[0].status} />
          <Link to={`/appointments/${upcoming[0].id}`} className="btn-primary rounded-lg">
            Open this appointment
          </Link>
        </aside>
      )}

      <div className="mt-6">
        <StatCards
          label="Your numbers"
          items={[
            { label: 'Upcoming bookings', value: upcomingTotal ?? upcoming.length },
            { label: 'Unread notifications', value: notifications?.unread ?? 0 },
          ]}
        />
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-3">
        <div className="space-y-8 md:col-span-2">
          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="text-xl font-semibold">
              Upcoming appointments
            </h2>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                className="mt-3"
                message="You have no upcoming appointments."
                action={
                  <Link to="/doctors" className="btn-primary rounded-lg">
                    Find a doctor
                  </Link>
                }
              />
            ) : (
              <ul className="mt-3 space-y-3">
                {upcoming.map((a) => (
                  <AppointmentCard key={a.id} appointment={a} />
                ))}
              </ul>
            )}
            {upcomingTotal > upcoming.length && (
              <Link
                to="/appointments?when=upcoming"
                className="mt-2 inline-block text-sm font-medium text-brand-700 underline"
              >
                See all {upcomingTotal} upcoming appointments
              </Link>
            )}
          </section>

          <section aria-labelledby="previous-heading">
            <h2 id="previous-heading" className="text-xl font-semibold">
              Previous appointments
            </h2>
            {previous.length === 0 ? (
              <EmptyState message="No previous appointments yet." className="mt-3" />
            ) : (
              <>
                <ul className="mt-3 space-y-3">
                  {previous.map((a) => (
                    <AppointmentCard key={a.id} appointment={a} />
                  ))}
                </ul>
                <Link
                  to="/appointments?when=previous"
                  className="mt-2 inline-block text-sm font-medium text-brand-700 underline"
                >
                  See all appointments
                </Link>
              </>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="notifications-heading">
            <h2 id="notifications-heading" className="text-xl font-semibold">
              Notifications{notifications.unread > 0 ? ` (${notifications.unread} new)` : ''}
            </h2>
            {notifications.items.length === 0 ? (
              <EmptyState message="No notifications yet." className="mt-3" />
            ) : (
              <ul className="mt-3 space-y-2">
                {notifications.items.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-lg border bg-white p-3 ${n.read ? 'border-slate-200' : 'border-brand-600'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={n.read ? 'text-slate-800' : 'font-semibold text-slate-900'}>
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="text-xs text-slate-500">{formatSlot(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/notifications"
              className="mt-3 inline-block text-sm font-medium text-brand-700 underline"
            >
              See all notifications
            </Link>
          </section>

          <section aria-labelledby="services-heading">
            <h2 id="services-heading" className="text-xl font-semibold">
              Services
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {services.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/doctors?serviceId=${s.id}`}
                    className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800 hover:bg-slate-200 max-md:inline-flex max-md:items-center"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="space-y-3">
            <Link
              to="/doctors"
              className="btn-primary rounded-lg block px-4 py-3 text-center font-semibold"
            >
              Find a doctor
            </Link>
            <Link to="/profile" className="inline-block font-medium text-brand-700 underline">
              My profile
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
