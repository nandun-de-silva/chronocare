// One appointment's full details (CC-51, UC-19; CC-5 FR-PDASH-08).
// CC-48: Reschedule and Cancel buttons while online changes are open (until 2 hours
// before, FR-RSC-01, 04). After that the clinic's phone number is shown (FR-RSC-06).
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { apiFetch } from '../api/client';
import StatusBadge from '../components/StatusBadge.jsx';
import CancelAppointmentDialog from './appointments/CancelAppointmentDialog.jsx';
import { formatFee, formatSlot } from '../utils/format';
import { LoadingState } from '../components/ui/PageStates.jsx';

function Row({ label, children }) {
  return (
    <div className="border-b border-slate-200 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-slate-600">{label}</dt>
      <dd className="mt-1 text-slate-900 sm:col-span-2 sm:mt-0">{children}</dd>
    </div>
  );
}

export default function AppointmentDetailPage() {
  const { appointmentId } = useParams();
  const location = useLocation();
  const [status, setStatus] = useState('loading'); // loading | ready | not-found | error
  const [a, setAppointment] = useState(null);
  const [reload, setReload] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  // A message from the reschedule page, or after cancelling here.
  const [message, setMessage] = useState(location.state?.message || '');

  useEffect(() => {
    let current = true;
    setStatus('loading');
    apiFetch(`/patients/me/appointments/${appointmentId}`)
      .then(async (res) => {
        if (!current) return;
        if (res.status === 404) {
          setStatus('not-found');
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        setAppointment(await res.json());
        setStatus('ready');
      })
      .catch(() => current && setStatus('error'));
    return () => {
      current = false;
    };
  }, [appointmentId, reload]);

  const back = (
    <Link to="/dashboard" className="text-sm font-medium text-brand-700 underline">
      ← Back to my dashboard
    </Link>
  );

  if (status === 'loading') {
    return <LoadingState message="Loading the appointment…" />;
  }
  if (status === 'not-found' || status === 'error') {
    return (
      <section className="mx-auto max-w-2xl">
        {back}
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {status === 'not-found' ? 'Appointment not found' : 'Appointment details'}
        </h1>
        <p
          role="alert"
          className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠{' '}
          {status === 'not-found'
            ? 'We could not find this appointment in your account.'
            : 'The appointment could not be loaded. Check your connection and try again.'}
        </p>
      </section>
    );
  }

  const clinicAddress = [a.clinic.address, a.clinic.city].filter(Boolean).join(', ');

  return (
    <section className="mx-auto max-w-2xl">
      {back}
      {message && (
        <p
          role="status"
          className="mt-3 px-3 py-2 text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Appointment details</h1>
        <StatusBadge status={a.status} />
      </div>

      <dl className="mt-4 bg-white px-4 rounded-2xl border border-slate-200 shadow-card">
        <Row label="Reference">{a.reference}</Row>
        <Row label="Date and time">{formatSlot(a.startsAt)} (Sri Lanka time)</Row>
        <Row label="Doctor">
          {a.doctor.name}
          {a.doctor.specialisation && (
            <span className="text-slate-600"> · {a.doctor.specialisation}</span>
          )}
        </Row>
        <Row label="Clinic">
          {a.clinic.name}
          {clinicAddress && <span className="block text-sm text-slate-600">{clinicAddress}</span>}
        </Row>
        <Row label="Consultation type">{a.consultationType}</Row>
        <Row label="Service">{a.service}</Row>
        {a.fee !== null && <Row label="Fee">{formatFee(a.fee)}, paid at the clinic</Row>}
        {a.reason && <Row label="Reason for visit">{a.reason}</Row>}
        {a.status === 'Cancelled' && a.cancellationReason && (
          <Row label="Cancellation">{a.cancellationReason}</Row>
        )}
      </dl>

      {a.canChangeOnline && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={`/appointments/${a.id}/reschedule`}
            className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700 hover:bg-brand-50"
          >
            Reschedule appointment
          </Link>
          <button
            type="button"
            onClick={() => setCancelling(true)}
            className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800"
          >
            Cancel appointment
          </button>
        </div>
      )}

      {a.upcoming && !a.canChangeOnline && (
        <div className="mt-6 rounded-lg border border-brand-600 bg-brand-50 p-4">
          <h2 className="font-semibold text-slate-900">Need to change this appointment?</h2>
          <p className="mt-1 text-sm text-slate-800">
            Online changes close 2 hours before the appointment. Please call {a.clinic.name}
            {a.clinic.phone ? (
              <>
                {' '}
                on{' '}
                <a href={`tel:${a.clinic.phone}`} className="font-medium underline">
                  {a.clinic.phone}
                </a>
              </>
            ) : null}
            .
          </p>
        </div>
      )}

      {cancelling && (
        <CancelAppointmentDialog
          appointment={a}
          onClose={() => setCancelling(false)}
          onCancelled={() => {
            setCancelling(false);
            setMessage('Your appointment is cancelled. The time is now free for other patients.');
            setReload((n) => n + 1);
          }}
        />
      )}
    </section>
  );
}
