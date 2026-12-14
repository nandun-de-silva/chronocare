// One of the doctor's own appointments (CC-106; CC-3 FR-DOC-03, 04, 05).
// Shows only the permitted patient details: name, contact number, reason for visit and
// earlier visits with this doctor. Complete uses the CC-62 API. A private note can be
// added once the appointment is Completed. The note is fetched only when the doctor asks
// to see it, because every read is audited (NOTE_VIEWED:TREATING, SEC-LOG-02).
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatSlot } from '../../utils/format';
import { completeAppointmentPath } from './doctor-api';
import { EmptyState, LoadingState } from '../../components/ui/PageStates.jsx';

function Row({ label, children }) {
  return (
    <div className="border-b border-slate-200 py-2 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-slate-600">{label}</dt>
      <dd className="text-slate-900 sm:col-span-2">{children}</dd>
    </div>
  );
}

const EMPTY_NOTE = { notes: '', diagnosis: '', treatment: '' };

export default function DoctorAppointmentPage() {
  const { appointmentId } = useParams();
  const [a, setAppointment] = useState(null);
  const [state, setState] = useState('loading');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [note, setNote] = useState(null);
  const [draft, setDraft] = useState(EMPTY_NOTE);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/doctors/me/appointments/${appointmentId}`);
      if (res.status === 404) return setState('not-found');
      if (!res.ok) throw new Error(String(res.status));
      setAppointment((await res.json()).data);
      setState('ready');
    } catch {
      setState('error');
    }
  }, [appointmentId]);

  useEffect(() => {
    load();
  }, [load]);

  async function call(path, options) {
    setActionError('');
    setMessage('');
    setFieldErrors({});
    setBusy(true);
    const res = await apiFetch(path, options).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setActionError(body?.error?.message || 'That did not work. Please try again.');
      setFieldErrors(body?.error?.fields || {});
      return null;
    }
    return body;
  }

  async function complete() {
    if (await call(completeAppointmentPath(a.id), { method: 'POST' })) {
      setMessage('Marked as Completed.');
      await load();
    }
  }

  async function showNote() {
    const body = await call(`/appointments/${a.id}/consultation-notes`);
    if (body) setNote(body.data);
  }

  async function saveNote(event) {
    event.preventDefault();
    const body = await call(`/appointments/${a.id}/consultation-notes`, {
      method: 'POST',
      body: {
        notes: draft.notes,
        ...(draft.diagnosis.trim() ? { diagnosis: draft.diagnosis } : {}),
        ...(draft.treatment.trim() ? { treatment: draft.treatment } : {}),
      },
    });
    if (body) {
      setNote(body.data);
      setDraft(EMPTY_NOTE);
      setMessage('Note saved.');
      await load();
    }
  }

  const back = (
    <Link to="/doctor" className="text-sm text-brand-700 underline">
      ← My appointments
    </Link>
  );
  if (state === 'loading') return <LoadingState message="Loading…" />;
  if (state !== 'ready') {
    return (
      <section className="max-w-3xl space-y-4">
        {back}
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠{' '}
          {state === 'not-found'
            ? 'We could not find this appointment in your list.'
            : 'The appointment could not be loaded.'}
        </p>
      </section>
    );
  }

  const field = (name, label, rows) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <textarea
        name={name}
        rows={rows}
        value={draft[name]}
        onChange={(e) => setDraft({ ...draft, [name]: e.target.value })}
        aria-invalid={Boolean(fieldErrors[name])}
        className="cc-input rounded-lg px-2 py-1 font-normal w-auto"
      />
      {fieldErrors[name] && <span className="text-red-700">{fieldErrors[name][0]}</span>}
    </label>
  );

  return (
    <section className="max-w-3xl space-y-4">
      {back}
      {message && (
        <p
          role="status"
          className="px-3 py-2 text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {actionError}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{a.patient.name}</h1>
        <StatusBadge status={a.status} />
      </div>
      <dl className="bg-white px-4 rounded-2xl border border-slate-200 shadow-card">
        <Row label="Date and time">{formatSlot(a.timeSlot.startsAt)}</Row>
        <Row label="Reference">{a.reference}</Row>
        <Row label="Contact number">{a.patient.mobileNumber}</Row>
        <Row label="Reason for visit">{a.reason || 'Not given'}</Row>
        <Row label="Clinic">{a.clinic.name}</Row>
        <Row label="Service">{a.serviceName}</Row>
        <Row label="Consultation type">{a.consultationType.name}</Row>
      </dl>

      {a.canComplete && (
        <button
          type="button"
          disabled={busy}
          onClick={complete}
          className="btn-primary rounded-lg px-3 py-2"
        >
          Mark as Completed
        </button>
      )}

      {a.status === 'Completed' && (
        <section
          aria-label="Consultation note"
          className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
        >
          <h2 className="text-lg font-semibold">Consultation note (private)</h2>
          {note ? (
            <dl>
              <Row label="Notes">{note.notes}</Row>
              <Row label="Diagnosis">{note.diagnosis || '–'}</Row>
              <Row label="Treatment">{note.treatment || '–'}</Row>
            </dl>
          ) : a.hasNote ? (
            <button
              type="button"
              disabled={busy}
              onClick={showNote}
              className="rounded border border-brand-600 px-3 py-2 text-brand-700"
            >
              Show note
            </button>
          ) : (
            a.canAddNote && (
              <form onSubmit={saveNote} className="space-y-3" noValidate>
                {field('notes', 'Notes', 5)}
                {field('diagnosis', 'Diagnosis (optional)', 2)}
                {field('treatment', 'Treatment (optional)', 2)}
                <p className="text-sm text-slate-600">
                  A note cannot be changed after it is saved.
                </p>
                <button type="submit" disabled={busy} className="btn-primary rounded-lg px-3 py-2">
                  Save note
                </button>
              </form>
            )
          )}
        </section>
      )}

      <section
        aria-label="Earlier visits with you"
        className="bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-card"
      >
        <h2 className="py-2 text-lg font-semibold">Earlier visits with you</h2>
        {a.previousAppointments.length === 0 ? (
          <EmptyState message="No earlier visits." />
        ) : (
          <ul>
            {a.previousAppointments.map((p) => (
              <li
                key={p.id}
                className="flex justify-between border-b border-slate-200 py-2 last:border-0"
              >
                <span>
                  {formatSlot(p.startsAt)} · {p.clinicName}
                </span>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
