// Doctors' schedules at the receptionist's clinics, view only (CC-54; CC-4 FR-REC-11,
// CC-16 D-01). Each session with its slots marked free or booked. There is nothing to edit
// here: schedules are managed by doctors and administrators.
import { useEffect, useState } from 'react';

import { apiFetch } from '../../api/client';
import { getColomboDateString } from '../DoctorProfilePage.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/PageStates.jsx';

function timeOnly(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  })
    .format(new Date(value))
    .toLowerCase();
}

export default function ReceptionSchedulesPage() {
  const [date, setDate] = useState(getColomboDateString());
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);

  useEffect(() => {
    let current = true;
    setState('loading');
    apiFetch(`/reception/schedules?date=${date}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => {
        if (!current) return;
        setData(body);
        setState('ready');
      })
      .catch(() => current && setState('error'));
    return () => {
      current = false;
    };
  }, [date]);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Doctors&apos; schedules</h1>
      <p className="text-sm text-slate-600">
        View only. To change a schedule, contact the doctor or an administrator.
      </p>
      <label className="text-sm">
        <span className="block font-medium">Date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
        />
      </label>

      {state === 'loading' && <LoadingState message="Loading schedules…" />}
      {state === 'error' && <ErrorState message="The schedules could not be loaded." />}
      {state === 'ready' && data.sessions.length === 0 && (
        <EmptyState message="No sessions on this day." />
      )}
      {state === 'ready' &&
        data.sessions.map((s) => (
          <article
            key={s.id}
            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
          >
            <h2 className="font-semibold">
              {s.doctor.name} · {s.clinic.name}
            </h2>
            <p className="text-sm text-slate-600">
              {timeOnly(s.startsAt)} to {timeOnly(s.endsAt)} ·{' '}
              {s.slots.filter((t) => t.free).length} of {s.slots.length} slots free
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {s.slots.map((t) => (
                <li
                  key={t.id}
                  className={`rounded border px-2 py-1 text-xs ${
                    t.free
                      ? 'border-green-600 bg-green-50 text-green-800'
                      : 'border-slate-300 bg-slate-100 text-slate-600'
                  }`}
                >
                  {timeOnly(t.startsAt)} {t.free ? 'free' : 'booked'}
                </li>
              ))}
            </ul>
          </article>
        ))}
    </section>
  );
}
