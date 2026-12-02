// All of the patient's appointments, upcoming or previous, 10 per page (CC-51, FR-PDASH-02, 03).
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { apiFetch } from '../api/client';
import AppointmentCard from '../components/AppointmentCard.jsx';

const TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'previous', label: 'Previous' },
];

export default function MyAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const when = searchParams.get('when') === 'previous' ? 'previous' : 'upcoming';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);

  useEffect(() => {
    let current = true;
    setStatus('loading');
    apiFetch(`/patients/me/appointments?when=${when}&page=${page}`)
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
  }, [when, page]);

  const go = (next) => setSearchParams({ when: next.when ?? when, page: String(next.page ?? 1) });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="mx-auto max-w-3xl">
      <Link to="/dashboard" className="text-sm font-medium text-brand-700 underline">
        ← Back to my dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold">My appointments</h1>

      <div className="mt-4 flex gap-2" role="group" aria-label="Which appointments">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={when === tab.value}
            onClick={() => go({ when: tab.value })}
            className={`rounded px-4 py-2 text-sm font-semibold ${
              when === tab.value
                ? 'bg-brand-700 text-white'
                : 'border border-brand-600 bg-white text-brand-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {status === 'loading' && (
        <p role="status" className="mt-6 text-slate-700">
          Loading…
        </p>
      )}
      {status === 'error' && (
        <p
          role="alert"
          className="mt-6 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ Your appointments could not be loaded. Check your connection and try again.
        </p>
      )}
      {status === 'ready' && data.appointments.length === 0 && (
        <div className="mt-6 rounded-lg bg-slate-100 p-4 text-slate-700">
          <p>
            {when === 'upcoming'
              ? 'You have no upcoming appointments.'
              : 'You have no previous appointments.'}
          </p>
          <Link to="/doctors" className="mt-1 inline-block font-medium text-brand-700 underline">
            Find a doctor
          </Link>
        </div>
      )}
      {status === 'ready' && data.appointments.length > 0 && (
        <>
          <ul className="mt-6 space-y-3">
            {data.appointments.map((a) => (
              <AppointmentCard key={a.id} appointment={a} />
            ))}
          </ul>
          {pages > 1 && (
            <nav className="mt-6 flex items-center gap-4" aria-label="Pages">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => go({ page: page - 1 })}
                className="rounded border border-brand-600 px-3 py-1 text-brand-700 disabled:opacity-40"
              >
                Previous page
              </button>
              <span className="text-sm text-slate-700">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => go({ page: page + 1 })}
                className="rounded border border-brand-600 px-3 py-1 text-brand-700 disabled:opacity-40"
              >
                Next page
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
