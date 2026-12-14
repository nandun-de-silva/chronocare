// Free times of one doctor at the receptionist's clinic, as date buttons then time buttons
// (CC-54). Used to book for a patient and to reschedule. The free times come from the same
// public availability API the patient booking uses (CC-41), filtered to one clinic.
import { useEffect, useState } from 'react';

import { apiFetch } from '../../api/client';
import {
  DAYS_AHEAD,
  addDays,
  getColomboDateString,
  groupSlotsByDate,
} from '../DoctorProfilePage.jsx';
import { ErrorState, LoadingState } from '../../components/ui/PageStates.jsx';

function dateLabel(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    date,
  );
  const [, month, day] = dateString.split('-');
  return `${weekday} ${day}/${month}`;
}

function timeLabel(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  })
    .format(new Date(value))
    .toLowerCase();
}

export default function SlotPicker({ doctorId, clinicId, selectedId, onSelect, reloadKey = 0 }) {
  const [state, setState] = useState('loading');
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState(null);

  useEffect(() => {
    let current = true;
    setState('loading');
    const from = getColomboDateString();
    const to = addDays(from, DAYS_AHEAD - 1);
    apiFetch(`/doctors/${doctorId}/availability?from=${from}&to=${to}&clinicId=${clinicId}`)
      .then((res) => res.json().then((body) => ({ res, body })))
      .then(({ res, body }) => {
        if (!current) return;
        if (!res.ok || !Array.isArray(body.data)) throw new Error('slots');
        setSlots(body.data);
        setDate(Object.keys(groupSlotsByDate(body.data))[0] ?? null);
        setState('ready');
      })
      .catch(() => current && setState('error'));
    return () => {
      current = false;
    };
  }, [doctorId, clinicId, reloadKey]);

  if (state === 'loading') return <LoadingState message="Loading free times…" />;
  if (state === 'error') {
    return <ErrorState message="The free times could not be loaded." />;
  }
  const byDate = groupSlotsByDate(slots);
  const dates = Object.keys(byDate);
  if (dates.length === 0) {
    return <p className="text-sm text-slate-600">No free times in the next {DAYS_AHEAD} days.</p>;
  }

  return (
    <div>
      <p className="text-sm font-medium text-slate-700">Dates with free slots</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {dates.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === date}
            onClick={() => {
              setDate(d);
              onSelect(null);
            }}
            className={`rounded border px-3 py-2 text-sm ${
              d === date
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-brand-600 bg-white text-brand-700'
            }`}
          >
            {dateLabel(d)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm font-medium text-slate-700">Free times on {dateLabel(date)}</p>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(byDate[date] || []).map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === selectedId}
            onClick={() => onSelect(s)}
            className={`rounded border px-3 py-2 text-sm ${
              s.id === selectedId
                ? 'border-brand-700 bg-brand-50 font-semibold text-brand-700'
                : 'border-brand-600 bg-white text-brand-700'
            }`}
          >
            {timeLabel(s.startsAt)}
          </button>
        ))}
      </div>
    </div>
  );
}
