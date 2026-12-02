// A doctor's schedule (CC-55, UC-44; CC-6 FR-ADM-16 to 19). /admin/doctors/:id/schedule
// The administrator adds, changes and removes consultation sessions. Each session is
// divided into bookable time slots by the API, which also checks every rule:
// - inside the clinic's opening hours, no overlap with the doctor's other sessions at any
//   clinic (FR-ADM-17);
// - a change that would remove a booked slot is refused until each of those appointments
//   is reassigned or cancelled (FR-ADM-19). This page then shows them (UC-40).
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import AffectedAppointments from './AffectedAppointments';
import { DAY_NAMES, hoursText } from './clinic-hours';
import { EmptyState } from '../../components/ui/PageStates.jsx';
import { CalendarIcon } from '../../components/ui/Icons.jsx';

const EMPTY = { clinicId: '', date: '', startTime: '09:00', endTime: '12:00', slotLength: '15' };

// The weekday of a YYYY-MM-DD date (the date itself, not shifted by a time zone).
const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
// "Mon 30 Nov 2026"
const dayLabel = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export default function DoctorSchedulePage() {
  const { id } = useParams();
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null); // null = closed; { sessionId?, ...fields }
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null); // session ID waiting for "Yes, remove"
  const [blocked, setBlocked] = useState(null); // { sessionId, ids, retry } after a 409

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (range.from) params.set('from', range.from);
    if (range.to) params.set('to', range.to);
    return apiFetch(`/admin/doctors/${id}/sessions?${params}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error?.message || 'The schedule could not be loaded.');
        setData(body);
      })
      .catch((err) => setProblem(err.message));
  }, [id, range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(work) {
    setBusy(true);
    setMessage('');
    setProblem('');
    setErrors({});
    try {
      await work();
    } catch {
      setProblem('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  // Sends a change. A BOOKED_SLOTS_AFFECTED answer opens the affected appointments, and
  // `retry` sends the same change again once they are handled.
  async function send(path, method, body, sessionId, done) {
    const res = await apiFetch(path, { method, body });
    const answer = await res.json().catch(() => ({}));
    if (res.ok) {
      setMessage(done);
      setForm(null);
      setRemoving(null);
      setBlocked(null);
      await load();
      return;
    }
    const error = answer.error || {};
    if (error.code === 'BOOKED_SLOTS_AFFECTED') {
      setBlocked({
        sessionId,
        ids: error.details.affectedAppointments.map((a) => a.appointment.id),
        retry: () => run(() => send(path, method, body, sessionId, done)),
      });
    }
    setErrors(error.fields || {});
    setProblem(error.message || 'Something went wrong. Please try again.');
  }

  const save = (event) => {
    event.preventDefault();
    const body = {
      clinicId: form.clinicId ? Number(form.clinicId) : undefined,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      slotLength: form.slotLength === '' ? undefined : Number(form.slotLength),
    };
    run(() =>
      form.sessionId
        ? send(
            `/admin/sessions/${form.sessionId}`,
            'PATCH',
            body,
            form.sessionId,
            'Session changed. The new time slots can be booked straight away.',
          )
        : send(
            '/admin/sessions',
            'POST',
            { doctorId: Number(id), ...body },
            null,
            'Session added. Its time slots can be booked straight away.',
          ),
    );
  };

  const remove = (s) =>
    run(() =>
      send(
        `/admin/sessions/${s.id}/remove`,
        'POST',
        undefined,
        s.id,
        'Session removed. Its time slots can no longer be booked.',
      ),
    );

  const edit = (s) => {
    setMessage('');
    setProblem('');
    setErrors({});
    setBlocked(null);
    setForm({
      sessionId: s.id,
      clinicId: String(s.clinic.id),
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      slotLength: String(s.slotLength),
    });
  };

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));

  if (!data) {
    return (
      <section className="mx-auto max-w-3xl space-y-3">
        <Link
          to="/admin/doctors"
          className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to doctors
        </Link>
        <p role={problem ? 'alert' : undefined} className="text-slate-600">
          {problem || 'Loading…'}
        </p>
      </section>
    );
  }

  const chosenClinic = data.clinics.find((c) => String(c.id) === form?.clinicId);
  const canAdd = data.doctor.isActive && data.clinics.length > 0;

  // Sessions grouped by date, in order.
  const days = [];
  for (const s of data.sessions) {
    const last = days[days.length - 1];
    if (last?.date === s.date) last.sessions.push(s);
    else days.push({ date: s.date, sessions: [s] });
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <Link
        to="/admin/doctors"
        className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to doctors
      </Link>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Schedule: Dr {data.doctor.fullName}
      </h1>

      {message && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message}
        </p>
      )}
      {problem && (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {problem}
        </p>
      )}

      {!data.doctor.isActive && (
        <p className="rounded bg-slate-100 p-3 text-sm">
          This doctor is deactivated, so no sessions can be added.
        </p>
      )}
      {data.doctor.isActive && data.clinics.length === 0 && (
        <p className="rounded bg-slate-100 p-3 text-sm">
          This doctor is not linked to an active clinic yet. Link a clinic on the{' '}
          <Link to={`/admin/doctors/${id}`} className="text-brand-700 underline">
            doctor&apos;s page
          </Link>{' '}
          first.
        </p>
      )}

      {blocked && (
        <div className="space-y-3 border-red-300 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <AffectedAppointments
            listPath={`/admin/sessions/${blocked.sessionId}/affected-appointments?appointmentIds=${blocked.ids.join(',')}`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={blocked.retry}
              className="btn-primary rounded-lg px-4 py-2"
            >
              Try the change again
            </button>
            <button
              type="button"
              onClick={() => {
                setBlocked(null);
                setProblem('');
              }}
              className="btn-secondary rounded-lg px-4 py-2"
            >
              Leave it
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
        <div>
          <label htmlFor="from" className="block text-sm font-medium">
            From
          </label>
          <input
            id="from"
            type="date"
            value={range.from || data.from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            className="cc-input rounded-lg px-2 py-1 w-auto"
          />
        </div>
        <div>
          <label htmlFor="to" className="block text-sm font-medium">
            To
          </label>
          <input
            id="to"
            type="date"
            value={range.to || data.to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            className="cc-input rounded-lg px-2 py-1 w-auto"
          />
        </div>
        {canAdd && !form && (
          <button
            type="button"
            onClick={() => {
              setBlocked(null);
              setForm({ ...EMPTY, clinicId: String(data.clinics[0].id) });
            }}
            className="btn-primary rounded-lg ml-auto px-4 py-2"
          >
            Add session
          </button>
        )}
      </div>

      {form && (
        <form
          onSubmit={save}
          noValidate
          className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-card"
        >
          <h2 className="text-lg font-semibold">
            {form.sessionId ? 'Edit session' : 'Add session'}
          </h2>
          <Field label="Clinic" name="clinicId" error={errors.clinicId}>
            <select
              id="clinicId"
              name="clinicId"
              value={form.clinicId}
              onChange={update}
              className="cc-input rounded-lg mt-1 px-3 py-2"
            >
              {data.clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date" name="date" error={errors.date}>
            <input
              id="date"
              name="date"
              type="date"
              value={form.date}
              onChange={update}
              className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
            />
          </Field>
          {chosenClinic && form.date && (
            <p className="text-sm text-slate-600">
              {chosenClinic.name} on {DAY_NAMES[weekdayOf(form.date)]}s:{' '}
              {hoursText(chosenClinic.openingHours, weekdayOf(form.date))}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Start time" name="startTime" error={errors.startTime}>
              <input
                id="startTime"
                name="startTime"
                type="time"
                value={form.startTime}
                onChange={update}
                className="cc-input rounded-lg mt-1 px-3 py-2"
              />
            </Field>
            <Field label="End time" name="endTime" error={errors.endTime}>
              <input
                id="endTime"
                name="endTime"
                type="time"
                value={form.endTime}
                onChange={update}
                className="cc-input rounded-lg mt-1 px-3 py-2"
              />
            </Field>
            <Field label="Slot length (minutes)" name="slotLength" error={errors.slotLength}>
              <input
                id="slotLength"
                name="slotLength"
                type="number"
                min="5"
                max="240"
                step="5"
                value={form.slotLength}
                onChange={update}
                className="cc-input rounded-lg mt-1 px-3 py-2"
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="btn-primary rounded-lg px-4 py-2">
              Save session
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(null);
                setErrors({});
                setProblem('');
              }}
              className="btn-secondary rounded-lg px-4 py-2"
            >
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
              No sessions between {dayLabel(data.from)} and {dayLabel(data.to)}.
            </>
          }
        />
      ) : (
        days.map((day) => (
          <div
            key={day.date}
            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
          >
            <h2 className="font-semibold">{dayLabel(day.date)}</h2>
            <ul className="mt-2 space-y-2">
              {day.sessions.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-sm"
                >
                  <span>
                    {s.startTime}-{s.endTime} · {s.clinic.name} · {s.slotLength}-minute slots ·{' '}
                    {s.bookedCount} of {s.slotCount} booked
                  </span>
                  {s.canChange && (
                    <span className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => edit(s)}
                        aria-label={`Edit the session on ${dayLabel(s.date)} at ${s.startTime}`}
                        className="btn-secondary rounded-lg px-3 py-1"
                      >
                        Edit
                      </button>
                      {removing === s.id ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => remove(s)}
                            className="rounded bg-red-700 px-3 py-1 font-medium text-white disabled:opacity-60"
                          >
                            Yes, remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoving(null)}
                            className="btn-secondary rounded-lg px-3 py-1"
                          >
                            Keep it
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRemoving(s.id)}
                          aria-label={`Remove the session on ${dayLabel(s.date)} at ${s.startTime}`}
                          className="rounded border border-red-700 px-3 py-1 text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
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
      {error && <p className="mt-1 text-sm text-red-700">{error[0]}</p>}
    </div>
  );
}
