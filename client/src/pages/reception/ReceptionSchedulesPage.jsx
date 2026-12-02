// Doctors' schedules at the receptionist's clinics, view only (CC-54; CC-4 FR-REC-11,
// CC-16 D-01). Each session with its slots marked free or booked. There is nothing to edit
// here: schedules are managed by doctors and administrators.
import { useEffect, useState } from 'react';

import { apiFetch } from '../../api/client';
import { getColomboDateString } from '../DoctorProfilePage.jsx';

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
      <h1 className="text-2xl font-bold">Doctors&apos; schedules</h1>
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

      {state === 'loading' && <p className="text-slate-600">Loading schedules…</p>}
      {state === 'error' && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ The schedules could not be loaded.
        </p>
      )}
      {state === 'ready' && data.sessions.length === 0 && (
        <p className="text-slate-600">No sessions on this day.</p>
      )}
      {state === 'ready' &&
        data.sessions.map((s) => (
          <article key={s.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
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
