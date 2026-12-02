// Reschedule an appointment (CC-48, UC-13; CC-3 FR-RSC-01 to 03, 06). Wireframe:
// docs/design/wireframes/booking/reschedule-appointment.png.
// Only free future times of the SAME doctor are offered (FR-RSC-01). The API checks the
// new time again and secures it before the old one is released (FR-RSC-02), so a time
// taken meanwhile is refused and the appointment stays as it was.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from '../../components/StatusBadge.jsx';
import {
  DAYS_AHEAD,
  addDays,
  getColomboDateString,
  groupSlotsByDate,
} from '../DoctorProfilePage.jsx';
import { formatSlot } from '../../utils/format';
import { LoadingState } from '../../components/ui/PageStates.jsx';

const errorMessage = (body, fallback) => body?.error?.message || fallback;

function dateButton(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    date,
  );
  const [, month, day] = dateString.split('-');
  return `${weekday} ${day}/${month}`;
}

function timeOf(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  })
    .format(new Date(value))
    .toLowerCase();
}

export default function RescheduleAppointmentPage() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading | ready | closed | not-found | error
  const [appointment, setAppointment] = useState(null);
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState(null);
  const [slotId, setSlotId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    async function load() {
      setStatus('loading');
      try {
        const res = await apiFetch(`/patients/me/appointments/${appointmentId}`);
        if (res.status === 404) return current && setStatus('not-found');
        if (!res.ok) throw new Error(String(res.status));
        const a = await res.json();
        if (!current) return;
        setAppointment(a);
        if (!a.canChangeOnline) return setStatus('closed');

        const from = getColomboDateString();
        const to = addDays(from, DAYS_AHEAD - 1);
        const slotsRes = await apiFetch(
          `/doctors/${a.doctor.id}/availability?from=${from}&to=${to}`,
        );
        const body = await slotsRes.json();
        if (!slotsRes.ok || !Array.isArray(body.data)) throw new Error('slots');
        if (!current) return;
        setSlots(body.data);
        setDate(Object.keys(groupSlotsByDate(body.data))[0] ?? null);
        setStatus('ready');
      } catch {
        if (current) setStatus('error');
      }
    }
    load();
    return () => {
      current = false;
    };
  }, [appointmentId]);

  async function save() {
    if (!slotId) return;
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch(`/appointments/${appointmentId}/reschedule`, {
        method: 'PATCH',
        body: { newTimeSlotId: slotId },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errorMessage(body, 'The appointment could not be rescheduled. Please try again.'));
        // A taken time is no longer free: drop it from the list.
        if (body?.error?.code === 'SLOT_TAKEN') {
          setSlots((all) => all.filter((s) => s.id !== slotId));
          setSlotId(null);
        }
        return;
      }
      navigate(`/appointments/${appointmentId}`, {
        state: { message: `Your appointment is now on ${formatSlot(body.startsAt)}.` },
      });
    } catch {
      setError('The appointment could not be rescheduled. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  const back = (
    <Link
      to={`/appointments/${appointmentId}`}
      className="text-sm font-medium text-brand-700 underline"
    >
      ← Back to appointment
    </Link>
  );

  if (status === 'loading') {
    return <LoadingState message="Loading the free times…" />;
  }
  if (status !== 'ready' && status !== 'closed') {
    return (
      <section className="mx-auto max-w-2xl">
        {back}
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Reschedule appointment
        </h1>
        <p
          role="alert"
          className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠{' '}
          {status === 'not-found'
            ? 'We could not find this appointment in your account.'
            : 'The free times could not be loaded. Check your connection and try again.'}
        </p>
      </section>
    );
  }

  const a = appointment;
  const cutoff = new Date(new Date(a.startsAt).getTime() - 2 * 60 * 60 * 1000);
  const phone = a.clinic.phone;

  if (status === 'closed') {
    return (
      <section className="mx-auto max-w-2xl">
        {back}
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Reschedule appointment
        </h1>
        <p role="alert" className="mt-4 rounded border border-brand-600 bg-brand-50 px-3 py-2">
          This appointment can no longer be changed online.
          {a.upcoming && phone ? ` Please call ${a.clinic.name} on ${phone}.` : ''}
        </p>
      </section>
    );
  }

  // The current time is booked, so the API never lists it as free.
  const byDate = groupSlotsByDate(slots);
  const dates = Object.keys(byDate);
  const daySlots = date ? byDate[date] || [] : [];

  return (
    <section className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {back}
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Reschedule appointment
        </h1>

        <h2 className="mt-4 text-sm font-medium text-slate-600">Current appointment</h2>
        <div className="mt-1 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{formatSlot(a.startsAt)}</p>
            <StatusBadge status={a.status} />
          </div>
          <p className="text-sm text-slate-700">
            {a.doctor.name}
            {a.doctor.specialisation ? ` · ${a.doctor.specialisation}` : ''}
          </p>
          <p className="text-sm text-slate-700">
            {a.clinic.name} · {a.consultationType} · Ref {a.reference}
          </p>
        </div>

        <h2 className="mt-6 text-lg font-semibold">Choose a new time with {a.doctor.name}</h2>
        {dates.length === 0 ? (
          <p className="mt-2 text-slate-700">
            There are no other free times in the next {DAYS_AHEAD} days. Keep your current time or
            call {a.clinic.name}
            {phone ? ` on ${phone}` : ''}.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm font-medium text-slate-700">Dates with free slots</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {dates.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={d === date}
                  onClick={() => {
                    setDate(d);
                    setSlotId(null);
                  }}
                  className={`rounded border px-3 py-2 text-sm ${
                    d === date
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-brand-600 bg-white text-brand-700'
                  }`}
                >
                  {dateButton(d)}
                </button>
              ))}
            </div>

            <p className="mt-4 text-sm font-medium text-slate-700">
              Free times on {date && dateButton(date)}
            </p>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {daySlots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === slotId}
                  onClick={() => setSlotId(s.id)}
                  className={`rounded border px-3 py-2 text-sm ${
                    s.id === slotId
                      ? 'border-brand-700 bg-brand-50 font-semibold text-brand-700'
                      : 'border-brand-600 bg-white text-brand-700'
                  }`}
                >
                  {timeOf(s.startsAt)}
                  <span className="block text-xs text-slate-600">{s.clinic?.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <p className="mt-4 rounded border border-brand-600 bg-brand-50 px-3 py-2 text-sm">
          ℹ Your reference stays the same. Your old time is freed for other patients.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
          >
            ⚠ {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!slotId || saving}
            className="btn-primary rounded-lg px-4 py-2"
          >
            {saving ? 'Rescheduling…' : 'Reschedule appointment'}
          </button>
          <Link
            to={`/appointments/${appointmentId}`}
            className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
          >
            Keep current time
          </Link>
        </div>
      </div>

      <aside>
        <h2 className="font-semibold">Online changes allowed until</h2>
        <p className="mt-1 text-sm text-slate-700">{formatSlot(cutoff)} (2 hours before)</p>
        {phone && (
          <p className="mt-1 text-sm text-slate-700">
            After that, please call the clinic on {phone}.
          </p>
        )}
      </aside>
    </section>
  );
}
