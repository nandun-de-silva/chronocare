// One appointment at the receptionist's clinic (CC-54; CC-4 FR-REC-07 to 10).
// Mark arrived (and undo), mark Completed after the start time, reschedule to another free
// time of the same doctor, or cancel with a reason. Reschedule and cancel call the same
// /api/appointments routes as patients (CC-48); reception may still change it inside the
// patients' 2-hour limit.
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatSlot } from '../../utils/format';
import SlotPicker from './SlotPicker';
import { LoadingState } from '../../components/ui/PageStates.jsx';

function Row({ label, children }) {
  return (
    <div className="border-b border-slate-200 py-2 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-slate-600">{label}</dt>
      <dd className="text-slate-900 sm:col-span-2">{children}</dd>
    </div>
  );
}

export default function ReceptionAppointmentPage() {
  const { appointmentId } = useParams();
  const location = useLocation();
  const [a, setAppointment] = useState(null);
  const [state, setState] = useState('loading');
  const [message, setMessage] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [mode, setMode] = useState(''); // '' | reschedule | cancel
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/reception/appointments/${appointmentId}`);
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

  async function act(path, options, done) {
    setActionError('');
    setMessage('');
    const res = await apiFetch(path, options).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setActionError(body?.error?.message || 'That did not work. Please try again.');
      return false;
    }
    setMessage(done(body));
    setMode('');
    setSlot(null);
    setReason('');
    await load();
    return true;
  }

  const back = (
    <Link to="/reception" className="text-sm text-brand-700 underline">
      ← Day list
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
            ? 'We could not find this appointment at your clinics.'
            : 'The appointment could not be loaded.'}
        </p>
      </section>
    );
  }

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
        <Row label="Date and time">{formatSlot(a.startsAt)}</Row>
        <Row label="Reference">{a.reference}</Row>
        <Row label="Phone">{a.patient.mobileNumber}</Row>
        <Row label="Doctor">{a.doctor.name}</Row>
        <Row label="Clinic">{a.clinic.name}</Row>
        <Row label="Service">{a.service}</Row>
        <Row label="Consultation type">{a.consultationType}</Row>
        <Row label="Arrived">{a.arrivedAt ? `Yes, ${formatSlot(a.arrivedAt)}` : 'No'}</Row>
        {a.status === 'Cancelled' && (
          <Row label="Cancelled">{a.cancellationReason || 'No reason given'}</Row>
        )}
      </dl>

      <div className="flex flex-wrap gap-2">
        {a.canMarkArrived && !a.arrivedAt && (
          <button
            type="button"
            onClick={() =>
              act(
                `/reception/appointments/${a.id}/arrival`,
                { method: 'POST' },
                () => 'Marked as arrived.',
              )
            }
            className="rounded border border-brand-600 px-3 py-2 text-brand-700"
          >
            Mark arrived
          </button>
        )}
        {a.arrivedAt && a.status !== 'Completed' && (
          <button
            type="button"
            onClick={() =>
              act(
                `/reception/appointments/${a.id}/arrival`,
                { method: 'DELETE' },
                () => 'Arrival undone.',
              )
            }
            className="rounded border border-slate-300 px-3 py-2"
          >
            Undo arrival
          </button>
        )}
        {a.canComplete && (
          <button
            type="button"
            onClick={() =>
              act(
                `/reception/appointments/${a.id}/complete`,
                { method: 'POST' },
                () => 'Marked Completed.',
              )
            }
            className="rounded border border-brand-600 px-3 py-2 text-brand-700"
          >
            Mark completed
          </button>
        )}
        {a.canChange && (
          <>
            <button
              type="button"
              onClick={() => setMode(mode === 'reschedule' ? '' : 'reschedule')}
              className="rounded border border-brand-600 px-3 py-2 text-brand-700"
            >
              Reschedule
            </button>
            <button
              type="button"
              onClick={() => setMode(mode === 'cancel' ? '' : 'cancel')}
              className="rounded bg-red-700 px-3 py-2 font-medium text-white hover:bg-red-800"
            >
              Cancel appointment
            </button>
          </>
        )}
      </div>

      {mode === 'reschedule' && (
        <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <h2 className="font-semibold">New time with {a.doctor.name}</h2>
          <SlotPicker
            doctorId={a.doctor.id}
            clinicId={a.clinic.id}
            selectedId={slot?.id}
            onSelect={setSlot}
          />
          <button
            type="button"
            disabled={!slot}
            onClick={() =>
              act(
                `/appointments/${a.id}/reschedule`,
                {
                  method: 'PATCH',
                  body: { newTimeSlotId: slot.id, reason: 'Changed by reception' },
                },
                (body) => `Moved to ${formatSlot(body.startsAt)}. The patient and doctor are told.`,
              )
            }
            className="btn-primary rounded-lg px-4 py-2"
          >
            Reschedule appointment
          </button>
        </div>
      )}

      {mode === 'cancel' && (
        <div className="space-y-3 border-red-300 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <h2 className="font-semibold">Cancel this appointment?</h2>
          <p className="text-sm text-slate-700">
            The time will be freed for other patients. You can&apos;t undo this.
          </p>
          <label className="block text-sm font-medium">
            Reason (required)
            <input
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              className="cc-input rounded-lg mt-1 px-3 py-2"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={() =>
                act(
                  `/appointments/${a.id}/cancel`,
                  { method: 'POST', body: { reason: reason.trim() } },
                  () => 'Appointment cancelled. The patient and doctor are told.',
                )
              }
              className="rounded bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              Cancel appointment
            </button>
            <button
              type="button"
              onClick={() => setMode('')}
              className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
            >
              Keep appointment
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
