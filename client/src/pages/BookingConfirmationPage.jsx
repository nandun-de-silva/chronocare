import { Link, Navigate, useLocation } from 'react-router-dom';

import { formatFee } from '../utils/format';

const COLOMBO_TIME_ZONE = 'Asia/Colombo';

function formatAppointmentDate(value) {
  return new Intl.DateTimeFormat('en-LK', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: COLOMBO_TIME_ZONE,
  }).format(new Date(value));
}

function formatAppointmentTime(value) {
  return new Intl.DateTimeFormat('en-LK', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: COLOMBO_TIME_ZONE,
  }).format(new Date(value));
}

export default function BookingConfirmationPage() {
  const location = useLocation();
  const appointment = location.state?.appointment;

  if (!appointment || appointment.status !== 'Confirmed') {
    return <Navigate to="/doctors" replace />;
  }

  const slot = appointment.lastTimeSlot;
  const session = slot?.session;
  const doctor = session?.doctor;
  const clinic = session?.clinic;

  return (
    <section className="mx-auto max-w-2xl">
      <div className="rounded-lg border border-green-200 bg-green-50 p-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-xl font-bold text-green-800"
          >
            ✓
          </span>

          <div>
            <h1 className="text-2xl font-bold text-green-900 tracking-tight sm:text-3xl">
              Appointment confirmed
            </h1>
            <p className="mt-1 text-sm text-green-800">
              Your appointment has been successfully booked.
            </p>
          </div>
        </div>

        <div className="mt-6 border-green-200 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <p className="text-sm font-medium text-slate-600">Booking reference</p>
          <p className="mt-1 break-all text-xl font-bold text-slate-900">{appointment.reference}</p>
          <p className="mt-2 text-xs text-slate-500">
            Keep this reference for future enquiries about your appointment.
          </p>
        </div>
      </div>

      <div className="mt-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
        <h2 className="text-lg font-semibold text-slate-900">Appointment details</h2>

        <dl className="mt-4 space-y-4 text-sm">
          <div>
            <dt className="font-medium text-slate-600">Doctor</dt>
            <dd className="mt-1 text-slate-900">
              {doctor?.user?.fullName || 'Doctor information unavailable'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Specialisation</dt>
            <dd className="mt-1 text-slate-900">
              {doctor?.specialisation?.name || 'Not available'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Date</dt>
            <dd className="mt-1 text-slate-900">
              {slot?.startsAt ? formatAppointmentDate(slot.startsAt) : 'Not available'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Time</dt>
            <dd className="mt-1 text-slate-900">
              {slot?.startsAt && slot?.endsAt
                ? `${formatAppointmentTime(slot.startsAt)} - ${formatAppointmentTime(slot.endsAt)}`
                : 'Not available'}{' '}
              (Sri Lanka time)
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Clinic</dt>
            <dd className="mt-1 text-slate-900">{clinic?.name || 'Not available'}</dd>

            {clinic?.address && (
              <dd className="mt-1 text-slate-600">
                {[clinic.address, clinic.city].filter(Boolean).join(', ')}
              </dd>
            )}
          </div>

          <div>
            <dt className="font-medium text-slate-600">Service</dt>
            <dd className="mt-1 text-slate-900">
              {appointment.service?.name || appointment.serviceNameSnapshot || 'Not available'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Consultation type</dt>
            <dd className="mt-1 text-slate-900">
              {appointment.consultationType?.name || 'Not available'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Consultation fee</dt>
            <dd className="mt-1 text-slate-900">
              {appointment.feeSnapshot !== null && appointment.feeSnapshot !== undefined
                ? formatFee(Number(appointment.feeSnapshot))
                : 'Not available'}
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-600">Status</dt>
            <dd className="mt-1 font-semibold text-green-700">Confirmed</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/doctors"
          className="rounded-lg bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800"
        >
          Browse doctors
        </Link>

        <Link
          to="/"
          className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
        >
          Home
        </Link>
      </div>
    </section>
  );
}
