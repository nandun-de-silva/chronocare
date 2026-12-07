// Doctor profile with free time slots (CC-43, UC-09; CC-5 FR-DPROF-01 to 08).
// Public page: a visitor can look, but booking asks them to log in first (AS-04).
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { formatFee } from '../utils/format';
import { LoadingState } from '../components/ui/PageStates.jsx';
import { EmptyState } from '../components/ui/PageStates.jsx';
import { CalendarIcon } from '../components/ui/Icons.jsx';
import DoctorAvatar from '../components/ui/DoctorAvatar.jsx';

const COLOMBO_TIME_ZONE = 'Asia/Colombo';
// How far ahead the page looks for free slots. The API allows at most 31 days.
export const DAYS_AHEAD = 28;

// Today's date in Sri Lanka as "YYYY-MM-DD".
export function getColomboDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: COLOMBO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addDays(dateString, numberOfDays) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + numberOfDays)).toISOString().slice(0, 10);
}

// "Tue 10/11" for the date buttons. The date has no time, so it is read as UTC.
function formatDateButton(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    date,
  );
  const [, month, day] = dateString.split('-');
  return { weekday, dayMonth: `${day}/${month}` };
}

function formatLongDate(dateString) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${dateString}T00:00:00.000Z`));
}

function formatTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: COLOMBO_TIME_ZONE,
  })
    .format(new Date(value))
    .toLowerCase();
}

// The API's error shape is { error: { code, message } } (CC-75).
const errorMessage = (body, fallback) => body?.error?.message || body?.message || fallback;

// Groups slots by their Sri Lanka date, keeping the API's time order.
export function groupSlotsByDate(slots) {
  return slots.reduce((groups, slot) => {
    const date = getColomboDateString(new Date(slot.startsAt));
    (groups[date] ||= []).push(slot);
    return groups;
  }, {});
}

function NotAvailable({ message }) {
  return (
    <section className="mx-auto max-w-xl bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight sm:text-3xl">{message}</h1>
      <p className="mt-2 text-slate-700">
        The profile you opened is not shown any more. You can find another doctor instead.
      </p>
      <Link to="/doctors" className="mt-4 inline-block font-medium text-brand-700 underline">
        Find a doctor
      </Link>
    </section>
  );
}

export default function DoctorProfilePage() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const user = useAuth()?.user;

  const [status, setStatus] = useState('loading'); // loading | ready | not-available | error
  const [message, setMessage] = useState('');
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setDoctor(null);
      setSlots([]);
      setSelectedDate(null);
      setSelectedSlotId(null);
      try {
        const from = getColomboDateString();
        const to = addDays(from, DAYS_AHEAD - 1);
        const [doctorRes, slotsRes] = await Promise.all([
          apiFetch(`/doctors/${doctorId}`, { signal: controller.signal }),
          apiFetch(`/doctors/${doctorId}/availability?from=${from}&to=${to}`, {
            signal: controller.signal,
          }),
        ]);
        const [doctorBody, slotsBody] = await Promise.all([doctorRes.json(), slotsRes.json()]);

        // FR-DPROF-08: a deactivated doctor, or a wrong link, answers 404 (400 for a bad ID).
        if (doctorRes.status === 404 || doctorRes.status === 400) {
          setMessage(
            doctorRes.status === 404
              ? errorMessage(doctorBody, 'This doctor is no longer available.')
              : 'This doctor is no longer available.',
          );
          setStatus('not-available');
          return;
        }
        if (!doctorRes.ok) {
          throw new Error(errorMessage(doctorBody, 'The doctor profile could not be loaded.'));
        }
        if (!slotsRes.ok || !Array.isArray(slotsBody.data)) {
          throw new Error(errorMessage(slotsBody, 'The free times could not be loaded.'));
        }

        const loadedSlots = slotsBody.data;
        setDoctor(doctorBody.data);
        setSlots(loadedSlots);
        // The first date with a free slot is chosen, as in the wireframe.
        setSelectedDate(Object.keys(groupSlotsByDate(loadedSlots))[0] ?? null);
        setStatus('ready');
      } catch (err) {
        if (err.name === 'AbortError') return;
        setMessage(err.message || 'Something went wrong. Please try again.');
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [doctorId]);

  if (status === 'loading') {
    return <LoadingState message="Loading the doctor profile and free times…" />;
  }

  if (status === 'not-available') {
    return <NotAvailable message={message} />;
  }

  if (status === 'error') {
    return (
      <section className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight sm:text-3xl">
          Doctor profile
        </h1>
        <div role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4">
          <p className="text-red-800">⚠ {message}</p>
          <p className="mt-1 text-sm text-red-700">
            Check your connection and refresh the page, or go back to{' '}
            <Link to="/doctors" className="underline">
              Find a doctor
            </Link>
            .
          </p>
        </div>
      </section>
    );
  }

  const slotsByDate = groupSlotsByDate(slots);
  const dates = Object.keys(slotsByDate);
  const daySlots = selectedDate ? slotsByDate[selectedDate] || [] : [];
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId) || null;
  const clinics = doctor.clinics || [];
  const consultationTypes = doctor.consultationTypes || [];

  function chooseDate(date) {
    setSelectedDate(date);
    setSelectedSlotId(null); // a time from another day is no longer shown, so it is cleared
  }

  function continueToBooking() {
    if (!selectedSlot) return;
    // The booking summary sends a visitor to log in and back with this slot (FR-DPROF-07).
    navigate('/booking/summary', { state: { booking: { doctor, slot: selectedSlot } } });
  }

  return (
    <section className="grid gap-8 md:grid-cols-3">
      <div className="md:col-span-2">
        <Link to="/doctors" className="text-sm font-medium text-brand-700 underline">
          ← Back to Find a doctor
        </Link>

        {/* CC-132: the doctor's card is a deep-teal band (white on #083F51 is 11.4:1). */}
        <div className="hero-deep on-brand mt-3 rounded-[2rem] p-6 shadow-card sm:p-8">
          <div className="flex items-center gap-5">
            <span className="rounded-full bg-white p-1">
              <DoctorAvatar name={doctor.name} size="lg" />
            </span>
            <div className="min-w-0">
              <h1 className="cc-rise-in text-3xl font-medium tracking-tight text-white sm:text-4xl">
                {doctor.name}
              </h1>
              <p className="mt-1 text-lg text-mint-300">{doctor.specialisation?.name}</p>
            </div>
          </div>
          {doctor.biography && <p className="mt-4 text-white/85">{doctor.biography}</p>}
        </div>

        <h2 className="mt-6 text-lg font-semibold text-slate-900">Dates with free slots</h2>
        {dates.length === 0 ? (
          <div role="status" className="mt-3">
            <EmptyState
              icon={CalendarIcon}
              message={<>No free times in the next {DAYS_AHEAD} days.</>}
              action={
                <Link to="/doctors" className="font-medium text-brand-700 underline">
                  Search for other doctors
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {dates.map((date) => {
                const { weekday, dayMonth } = formatDateButton(date);
                const active = date === selectedDate;
                return (
                  <button
                    key={date}
                    type="button"
                    aria-pressed={active}
                    aria-label={formatLongDate(date)}
                    onClick={() => chooseDate(date)}
                    className={`min-h-[44px] min-w-[64px] rounded-lg border-2 px-3 py-1 text-sm font-semibold ${
                      active
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50'
                    }`}
                  >
                    <span className="block">{weekday}</span>
                    <span className="block">{dayMonth}</span>
                  </button>
                );
              })}
            </div>

            <h2 className="mt-6 text-lg font-semibold text-slate-900">
              Free times on {formatLongDate(selectedDate)}
            </h2>
            <p className="text-sm text-slate-600">All times are Sri Lanka time.</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {daySlots.map((slot) => {
                const active = slot.id === selectedSlotId;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={`min-h-[44px] rounded-lg border-2 px-3 py-2 text-sm ${
                      active
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50'
                    }`}
                  >
                    <span className="block font-semibold">{formatTime(slot.startsAt)}</span>
                    <span className="block text-xs">{slot.clinic?.name}</span>
                  </button>
                );
              })}
            </div>

            {user === null && (
              <p className="mt-5 rounded-lg border border-brand-600 bg-brand-50 p-3 text-sm text-slate-800">
                ℹ You will be asked to log in or register before booking. We will bring you back to
                this time.
              </p>
            )}

            <button
              type="button"
              onClick={continueToBooking}
              disabled={!selectedSlot}
              className="mt-5 rounded-lg bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
            >
              Continue to booking
            </button>
          </>
        )}
      </div>

      <aside className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Clinics</h2>
          <ul className="mt-2 space-y-2">
            {clinics.map((clinic) => (
              <li key={clinic.id}>
                <p className="font-medium text-slate-900">{clinic.name}</p>
                <p className="text-sm text-slate-600">
                  {[clinic.address, clinic.city].filter(Boolean).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Consultation types</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {consultationTypes.map((type) => (
              <li key={type.id} className="rounded-full bg-slate-100 px-3 py-1 text-sm">
                {type.name}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Fee</h2>
          <p className="mt-1 text-slate-700">
            {doctor.fee === null || doctor.fee === undefined
              ? 'Ask the clinic'
              : `${formatFee(doctor.fee)} per consultation, paid at the clinic`}
          </p>
        </div>
      </aside>
    </section>
  );
}
