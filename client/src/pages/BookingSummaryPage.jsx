import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { formatFee } from '../utils/format';
import { LoadingState } from '../components/ui/PageStates.jsx';

const COLOMBO_TIME_ZONE = 'Asia/Colombo';
const HOLD_DURATION_MS = 10 * 60 * 1000;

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

function getErrorMessage(data, fallback) {
  return data?.error?.message || data?.message || fallback;
}

export default function BookingSummaryPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state?.booking;

  const [serviceId, setServiceId] = useState('');
  const [consultationTypeId, setConsultationTypeId] = useState('');
  const [reason, setReason] = useState('');

  const [appointment, setAppointment] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);

  const services = useMemo(() => booking?.doctor?.services || [], [booking]);
  const consultationTypes = useMemo(() => booking?.doctor?.consultationTypes || [], [booking]);

  useEffect(() => {
    setServiceId(services.length > 0 ? String(services[0].id) : '');
    setConsultationTypeId(consultationTypes.length > 0 ? String(consultationTypes[0].id) : '');
  }, [services, consultationTypes]);

  useEffect(() => {
    if (!appointment?.createdAt) {
      return undefined;
    }

    const expiresAt = new Date(appointment.createdAt).getTime() + HOLD_DURATION_MS;

    function updateCountdown() {
      const seconds = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));

      setRemainingSeconds(seconds);

      if (seconds === 0) {
        setExpired(true);
      }
    }

    updateCountdown();

    const interval = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(interval);
  }, [appointment]);

  if (user === undefined) {
    return <LoadingState message="Checking your login..." />;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: '/booking/summary',
          returnState: { booking },
        }}
      />
    );
  }

  if (user.role !== 'PATIENT') {
    return (
      <section className="rounded-lg border border-red-200 bg-red-50 p-5">
        <h1 className="text-xl font-bold text-red-900">Patient access required</h1>
        <p className="mt-2 text-red-800">Only a patient account can create an appointment.</p>
        <Link to="/doctors" className="mt-4 inline-block font-medium text-brand-700 underline">
          Return to the doctor directory
        </Link>
      </section>
    );
  }

  if (!booking?.doctor || !booking?.slot) {
    return <Navigate to="/doctors" replace />;
  }

  const { doctor, slot } = booking;

  async function createHold(event) {
    event.preventDefault();

    setLoading(true);
    setError('');

    try {
      const response = await apiFetch('/appointments', {
        method: 'POST',
        body: {
          timeSlotId: Number(slot.id),
          serviceId: Number(serviceId),
          consultationTypeId: Number(consultationTypeId),
          reason: reason.trim(),
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(getErrorMessage(result, 'Unable to reserve this appointment slot.'));
      }

      setAppointment(result.data);
    } catch (err) {
      setError(err.message || 'Something went wrong while reserving the appointment.');
    } finally {
      setLoading(false);
    }
  }

  async function confirmBooking() {
    if (!appointment || expired || remainingSeconds <= 0) {
      setExpired(true);
      setError('Your booking hold has expired. Please select another appointment slot.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await apiFetch(`/appointments/${appointment.id}/confirm`, {
        method: 'POST',
        body: {},
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(getErrorMessage(result, 'Unable to confirm your appointment.'));
      }

      navigate('/booking/confirmation', {
        replace: true,
        state: { appointment: result.data },
      });
    } catch (err) {
      setError(err.message || 'Something went wrong while confirming the appointment.');

      if (err.message.toLowerCase().includes('expired')) {
        setExpired(true);
      }
    } finally {
      setLoading(false);
    }
  }

  const selectedService = services.find((service) => String(service.id) === serviceId);
  const selectedConsultationType = consultationTypes.find(
    (type) => String(type.id) === consultationTypeId,
  );

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight sm:text-3xl">
        Booking summary
      </h1>

      <p className="mt-2 text-sm text-slate-600">
        Review your appointment details before reserving the selected time slot.
      </p>

      <div className="mt-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
        <h2 className="text-lg font-semibold text-slate-900">Doctor details</h2>

        <p className="mt-3 text-lg font-semibold text-slate-900">{doctor.name}</p>

        <p className="text-slate-600">
          {doctor.specialisation?.name || 'Specialisation unavailable'}
        </p>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Appointment details</h2>

          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="font-medium text-slate-600">Date</dt>
              <dd className="mt-1 text-slate-900">{formatAppointmentDate(slot.startsAt)}</dd>
            </div>

            <div>
              <dt className="font-medium text-slate-600">Time</dt>
              <dd className="mt-1 text-slate-900">
                {formatAppointmentTime(slot.startsAt)} - {formatAppointmentTime(slot.endsAt)} (Sri
                Lanka time)
              </dd>
            </div>

            <div>
              <dt className="font-medium text-slate-600">Clinic</dt>
              <dd className="mt-1 text-slate-900">
                {slot.clinic?.name || 'Clinic information unavailable'}
              </dd>
            </div>

            {slot.clinic?.address && (
              <div>
                <dt className="font-medium text-slate-600">Address</dt>
                <dd className="mt-1 text-slate-900">
                  {[slot.clinic.address, slot.clinic.city].filter(Boolean).join(', ')}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Consultation options</h2>

          {!appointment ? (
            <form onSubmit={createHold} className="mt-4 space-y-4">
              <div>
                <label htmlFor="booking-service" className="block text-sm font-medium">
                  Service
                </label>

                <select
                  id="booking-service"
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                  required
                  disabled={loading}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select a service</option>

                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-consultation-type" className="block text-sm font-medium">
                  Consultation type
                </label>

                <select
                  id="booking-consultation-type"
                  value={consultationTypeId}
                  onChange={(event) => setConsultationTypeId(event.target.value)}
                  required
                  disabled={loading}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select a consultation type</option>

                  {consultationTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-reason" className="block text-sm font-medium">
                  Reason for appointment (optional)
                </label>

                <textarea
                  id="booking-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={500}
                  rows={4}
                  disabled={loading}
                  placeholder="Briefly describe the reason for your appointment..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {reason.length}/500 characters
                </p>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="font-semibold text-slate-900">Consultation fee</h3>

                <p className="mt-1 text-lg text-slate-800">
                  {doctor.fee !== null && doctor.fee !== undefined
                    ? formatFee(Number(doctor.fee))
                    : 'Fee not available'}
                </p>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  loading ||
                  !serviceId ||
                  !consultationTypeId ||
                  services.length === 0 ||
                  consultationTypes.length === 0
                }
                className="w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Reserving slot...' : 'Reserve appointment slot'}
              </button>

              <p className="text-xs text-slate-500">
                Reserving a slot starts a ten-minute hold. Your appointment is not confirmed until
                you complete the confirmation step.
              </p>
            </form>
          ) : (
            <div className="mt-4 space-y-4">
              <p>
                <span className="font-medium text-slate-600">Service: </span>
                {selectedService?.name || appointment.service?.name || 'Service'}
              </p>

              <p>
                <span className="font-medium text-slate-600">Consultation type: </span>
                {selectedConsultationType?.name ||
                  appointment.consultationType?.name ||
                  'Consultation'}
              </p>

              <p>
                <span className="font-medium text-slate-600">Reason: </span>
                {reason.trim() || 'Not provided'}
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h3 className="font-semibold text-slate-900">Booking hold countdown</h3>

                {expired ? (
                  <p role="alert" className="mt-2 font-semibold text-red-700">
                    Your ten-minute booking hold has expired.
                  </p>
                ) : (
                  <>
                    <p role="timer" className="mt-2 text-3xl font-bold tabular-nums text-brand-700">
                      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Complete your confirmation before the hold expires.
                    </p>
                  </>
                )}
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={confirmBooking}
                disabled={loading || expired || remainingSeconds <= 0}
                className="w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Confirming appointment...' : 'Confirm appointment'}
              </button>
            </div>
          )}
        </div>
      </div>

      <Link
        to={`/doctors/${doctor.id}`}
        className="mt-5 inline-block font-medium text-brand-700 underline"
      >
        Return to doctor profile
      </Link>
    </section>
  );
}
