// The public help page (CC-52; CC-4 FR-SUP-12): frequently asked questions and each
// clinic's contact details and opening hours. Open to visitors who are not logged in.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { DAY_NAMES, WEEK_ORDER } from './admin/clinic-hours';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/PageStates.jsx';

// Monday first, as people read a week (Sunday is stored as 0).
const mondayFirst = (hours) =>
  [...hours].sort((a, b) => WEEK_ORDER.indexOf(a.weekday) - WEEK_ORDER.indexOf(b.weekday));

export default function HelpPage() {
  const user = useAuth()?.user;
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/faqs')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => {
        setData(body.data);
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  if (state === 'loading') {
    return <LoadingState message="Loading help…" />;
  }
  if (state === 'error') {
    return (
      <ErrorState message="The help page could not be loaded. Check your connection and try again." />
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Help</h1>
        <p className="mt-1 text-slate-700">
          Answers to common questions, and how to reach each clinic.
          {user?.role === 'PATIENT' ? (
            <>
              {' '}
              Still need help?{' '}
              <Link to="/support/new" className="text-brand-700 underline">
                Send a support request
              </Link>
              .
            </>
          ) : null}
        </p>
      </div>

      <section aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-xl font-semibold">
          Frequently asked questions
        </h2>
        {data.faqs.length === 0 ? (
          <EmptyState message="No questions yet." className="mt-2" />
        ) : (
          <div className="mt-2 space-y-2">
            {data.faqs.map((f) => (
              <details
                key={f.id}
                className="bg-white p-3 rounded-2xl border border-slate-200 shadow-card"
              >
                <summary className="cursor-pointer font-medium">{f.question}</summary>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">{f.answer}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="clinics-heading">
        <h2 id="clinics-heading" className="text-xl font-semibold">
          Contact the clinics
        </h2>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {data.clinics.map((c) => (
            <article
              key={c.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
            >
              <h3 className="font-semibold">{c.name}</h3>
              <p className="text-sm text-slate-700">
                {c.address}, {c.city}
              </p>
              <p className="mt-1 text-sm">
                Phone:{' '}
                <a
                  href={`tel:${c.phoneNumber}`}
                  className="text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
                >
                  {c.phoneNumber}
                </a>
              </p>
              <p className="text-sm">
                Email:{' '}
                <a
                  href={`mailto:${c.email}`}
                  className="text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
                >
                  {c.email}
                </a>
              </p>
              {c.openingHours.length > 0 && (
                <table className="mt-2 text-sm">
                  <caption className="sr-only">Opening hours of {c.name}</caption>
                  <tbody>
                    {mondayFirst(c.openingHours).map((h) => (
                      <tr key={h.weekday}>
                        <th scope="row" className="pr-4 text-left font-normal text-slate-600">
                          {DAY_NAMES[h.weekday] ?? h.weekday}
                        </th>
                        <td>{h.isClosed ? 'Closed' : `${h.opensAt} to ${h.closesAt}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
