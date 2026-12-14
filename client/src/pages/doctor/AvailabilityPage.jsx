// The doctor's own sessions and availability (CC-107, UC-17; CC-3 FR-AVL-01 to 06).
// /doctor/availability
// - add and change own sessions (FR-AVL-01), weekly patterns (02), blocked times (03);
// - a change that would remove or block a booked slot is refused: the appointments are listed
//   and the doctor is told to contact the clinic (FR-AVL-04);
// - every slot is marked Free, Booked or Blocked with a word, not only a colour (FR-AVL-06).
// The API checks every rule again and takes the doctor from the login session.
import { useCallback, useEffect, useState } from 'react';

import { apiFetch } from '../../api/client';
import { DAY_NAMES, WEEK_ORDER, hoursText } from '../admin/clinic-hours';
import { EmptyState } from '../../components/ui/PageStates.jsx';
import { CalendarIcon } from '../../components/ui/Icons.jsx';

const EMPTY = {
  clinicId: '',
  date: '',
  startTime: '09:00',
  endTime: '12:00',
  slotLength: '15',
  weekday: '1',
  validFrom: '',
  validUntil: '',
  reason: '',
};

const TITLES = {
  session: 'Add session',
  edit: 'Change session',
  weekly: 'Add weekly pattern',
  block: 'Block a time',
};

const SLOT_STYLES = {
  free: ['Free', 'border-green-600 bg-green-50 text-green-900'],
  booked: ['Booked', 'border-brand-600 bg-brand-600 text-white'],
  blocked: ['Blocked', 'border-dashed border-slate-500 bg-slate-100 text-slate-700'],
};

const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const dayLabel = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
const when = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Colombo',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// What each form sends. The session routes of CC-35 and CC-62 name the times differently.
function requestFor(mode, form) {
  const clinicId = form.clinicId === '' ? null : Number(form.clinicId);
  const slotLength = Number(form.slotLength);
  const times = { startsAt: form.startTime, endsAt: form.endTime };
  if (mode === 'edit') {
    return [
      `/doctors/me/sessions/${form.sessionId}`,
      'PATCH',
      { clinicId, date: form.date, startTime: form.startTime, endTime: form.endTime, slotLength },
      'Session changed. The new time slots can be booked straight away.',
    ];
  }
  if (mode === 'weekly') {
    const { validFrom, validUntil } = form;
    return [
      '/doctors/me/schedule-templates',
      'POST',
      { clinicId, weekday: Number(form.weekday), ...times, slotLength, validFrom, validUntil },
      'Weekly pattern added. Its sessions are in your calendar.',
    ];
  }
  if (mode === 'block') {
    return [
      '/doctors/me/availability-blocks',
      'POST',
      { clinicId, date: form.date, ...times, reason: form.reason },
      'Time blocked. Its free slots can no longer be booked.',
    ];
  }
  return [
    '/doctors/me/sessions',
    'POST',
    { clinicId, date: form.date, ...times, slotLength },
    'Session added. Its time slots can be booked straight away.',
  ];
}

// Asks for what the API would otherwise refuse with a technical message.
function missingIn(mode, form) {
  const errors = {};
  if (mode !== 'block' && !form.clinicId) errors.clinicId = ['Choose a clinic.'];
  if (mode === 'weekly') {
    if (!form.validFrom) errors.validFrom = ['Choose the first date.'];
    if (!form.validUntil) errors.validUntil = ['Choose the last date.'];
  } else if (!form.date) {
    errors.date = ['Choose a date.'];
  }
  if (!form.startTime) errors.startTime = ['Enter a start time.'];
  if (!form.endTime) errors.endTime = ['Enter an end time.'];
  if (mode !== 'block' && !(Number.isInteger(Number(form.slotLength)) && form.slotLength > 0)) {
    errors.slotLength = ['Enter the slot length in whole minutes.'];
  }
  return errors;
}

export default function AvailabilityPage() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [mode, setMode] = useState(null); // null = no form open
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [affected, setAffected] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (range.from) params.set('from', range.from);
    if (range.to) params.set('to', range.to);
    try {
      const res = await apiFetch(`/doctors/me/schedule?${params}`);
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setData(body.data);
      } else {
        setProblem(body.error?.message || 'Your schedule could not be loaded.');
      }
    } catch {
      setProblem('ChronoCare cannot be reached. Check your connection and try again.');
    }
  }, [range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  function open(nextMode, values = {}) {
    setMode(nextMode);
    setForm({
      ...EMPTY,
      clinicId: nextMode === 'block' ? '' : String(data.clinics[0]?.id ?? ''),
      ...values,
    });
    setErrors({});
    setMessage('');
    setProblem('');
    setAffected([]);
  }

  function close() {
    setMode(null);
    setErrors({});
    setProblem('');
    setAffected([]);
  }

  async function save(event) {
    event.preventDefault();
    const missing = missingIn(mode, form);
    setErrors(missing);
    setMessage('');
    setProblem('');
    setAffected([]);
    if (Object.keys(missing).length > 0) {
      setProblem('Check the details below.');
      return;
    }
    setBusy(true);
    try {
      const [path, method, body, done] = requestFor(mode, form);
      const res = await apiFetch(path, { method, body });
      const answer = await res.json().catch(() => ({}));
      if (res.ok) {
        close();
        setMessage(done);
        await load();
      } else {
        const error = answer.error || {};
        setErrors(error.fields || {});
        setAffected(error.details?.affectedAppointments || []);
        setProblem(error.message || 'The change could not be saved. Nothing was changed.');
      }
    } catch {
      setProblem('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));

  if (!data) {
    return (
      <section className="mx-auto max-w-3xl space-y-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My availability</h1>
        <p role={problem ? 'alert' : undefined} className="text-slate-600">
          {problem || 'Loading…'}
        </p>
      </section>
    );
  }

  const chosenClinic = data.clinics.find((c) => String(c.id) === form.clinicId);
  const hoursDay = mode === 'weekly' ? Number(form.weekday) : form.date && weekdayOf(form.date);
  const days = [...new Set([...data.sessions, ...data.blocks].map((x) => x.date))].sort();
  const input = (name, type, extra = {}) => (
    <input
      id={name}
      name={name}
      type={type}
      value={form[name]}
      onChange={update}
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `${name}-error` : undefined}
      className="cc-input rounded-lg mt-1 px-3 py-2"
      {...extra}
    />
  );

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My availability</h1>

      {message && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message}
        </p>
      )}
      {problem && (
        <div
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          <p>{problem}</p>
          {affected.length > 0 && (
            <>
              <p className="mt-2 font-medium">
                Appointments affected. Please contact the clinic about them:
              </p>
              <ul className="list-disc pl-5">
                {affected.map((a) => (
                  <li key={a.timeSlotId}>
                    {a.appointment.reference} · {when(a.startsAt)} · {a.appointment.status}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
        {['from', 'to'].map((name) => (
          <div key={name}>
            <label htmlFor={name} className="block text-sm font-medium">
              {name === 'from' ? 'From' : 'To'}
            </label>
            <input
              id={name}
              type="date"
              value={range[name] || data[name]}
              onChange={(e) => {
                setProblem('');
                setRange((r) => ({ ...r, [name]: e.target.value }));
              }}
              className="cc-input rounded-lg px-2 py-1 w-auto"
            />
          </div>
        ))}
        {!mode && data.clinics.length > 0 && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {['session', 'weekly', 'block'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => open(m)}
                className="btn-primary rounded-lg px-3 py-2 text-sm"
              >
                {TITLES[m]}
              </button>
            ))}
          </div>
        )}
      </div>

      {data.clinics.length === 0 && (
        <p className="rounded bg-slate-100 p-3 text-sm">
          You are not linked to an active clinic yet. Please contact an administrator.
        </p>
      )}

      {mode && (
        <form
          onSubmit={save}
          noValidate
          aria-labelledby="form-title"
          className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-card"
        >
          <h2 id="form-title" className="text-lg font-semibold">
            {TITLES[mode]}
          </h2>
          <Field label="Clinic" name="clinicId" error={errors.clinicId}>
            <select
              id="clinicId"
              name="clinicId"
              value={form.clinicId}
              onChange={update}
              className="cc-input rounded-lg mt-1 px-3 py-2"
            >
              {mode === 'block' && <option value="">All my clinics</option>}
              {data.clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          {mode === 'weekly' ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Every" name="weekday" error={errors.weekday}>
                <select
                  id="weekday"
                  name="weekday"
                  value={form.weekday}
                  onChange={update}
                  className="cc-input rounded-lg mt-1 px-3 py-2"
                >
                  {WEEK_ORDER.map((d) => (
                    <option key={d} value={d}>
                      {DAY_NAMES[d]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="First date" name="validFrom" error={errors.validFrom}>
                {input('validFrom', 'date')}
              </Field>
              <Field label="Last date" name="validUntil" error={errors.validUntil}>
                {input('validUntil', 'date')}
              </Field>
            </div>
          ) : (
            <Field label="Date" name="date" error={errors.date}>
              {input('date', 'date')}
            </Field>
          )}
          {mode !== 'block' && chosenClinic && hoursDay !== '' && (
            <p className="text-sm text-slate-600">
              {chosenClinic.name} on {DAY_NAMES[hoursDay]}s:{' '}
              {hoursText(chosenClinic.openingHours, hoursDay)}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Start time" name="startTime" error={errors.startTime}>
              {input('startTime', 'time')}
            </Field>
            <Field label="End time" name="endTime" error={errors.endTime}>
              {input('endTime', 'time')}
            </Field>
            {mode !== 'block' && (
              <Field label="Slot length (minutes)" name="slotLength" error={errors.slotLength}>
                {input('slotLength', 'number', { min: 5, max: 240, step: 5 })}
              </Field>
            )}
          </div>
          {mode === 'block' && (
            <Field label="Reason (optional, for example leave)" name="reason" error={errors.reason}>
              {input('reason', 'text', { maxLength: 255 })}
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="btn-primary rounded-lg px-4 py-2">
              {busy ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={close} className="btn-secondary rounded-lg px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      )}

      {days.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          message={
            <>
              No sessions or blocked times between {dayLabel(data.from)} and {dayLabel(data.to)}.
            </>
          }
        />
      ) : (
        days.map((date) => (
          <div
            key={date}
            className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
          >
            <h2 className="font-semibold">{dayLabel(date)}</h2>
            {data.blocks
              .filter((b) => b.date === date)
              .map((b) => (
                <p key={b.id} className="rounded bg-slate-100 p-2 text-sm">
                  Blocked {b.startTime}-{b.endTime} · {b.clinic || 'All my clinics'}
                  {b.reason && ` · ${b.reason}`}
                </p>
              ))}
            {data.sessions
              .filter((s) => s.date === date)
              .map((s) => (
                <div key={s.id} className="space-y-2 border-t border-slate-200 pt-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {s.startTime}-{s.endTime} · {s.clinic.name} · {s.slotLength}-minute slots
                    </span>
                    {s.canChange && !mode && (
                      <button
                        type="button"
                        onClick={() =>
                          open('edit', {
                            sessionId: s.id,
                            clinicId: String(s.clinic.id),
                            date: s.date,
                            startTime: s.startTime,
                            endTime: s.endTime,
                            slotLength: String(s.slotLength),
                          })
                        }
                        aria-label={`Change the session on ${dayLabel(s.date)} at ${s.startTime}`}
                        className="btn-secondary rounded-lg px-3 py-1"
                      >
                        Change
                      </button>
                    )}
                  </div>
                  <ul
                    aria-label={`Time slots on ${dayLabel(s.date)} from ${s.startTime}`}
                    className="flex flex-wrap gap-1"
                  >
                    {s.slots.map((t) => (
                      <li
                        key={t.startTime}
                        className={`rounded border px-2 py-1 text-xs ${SLOT_STYLES[t.state][1]}`}
                      >
                        {t.startTime} {SLOT_STYLES[t.state][0]}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        ))
      )}
    </section>
  );
}

function Field({ label, name, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {error[0]}
        </p>
      )}
    </div>
  );
}
