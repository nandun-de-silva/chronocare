import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { formatFee } from '../utils/format';

const COLOMBO_TIME_ZONE = 'Asia/Colombo';

function getColomboDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: COLOMBO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateString, numberOfDays) {
  const [year, month, day] = dateString.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, day + numberOfDays)).toISOString().slice(0, 10);
}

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

function formatTimeRange(slot) {
  return `${formatAppointmentTime(slot.startsAt)} - ${formatAppointmentTime(slot.endsAt)}`;
}

export default function DoctorProfilePage() {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadDoctorProfile() {
      try {
        setLoading(true);
        setError('');
        setDoctor(null);
        setSlots([]);
        setSelectedSlotId(null);

        const from = getColomboDateString();
        const to = addDays(from, 6);

        const [doctorResponse, availabilityResponse] = await Promise.all([
          apiFetch(`/doctors/${doctorId}`, {
            method: 'GET',
            signal: controller.signal,
          }),
          apiFetch(`/doctors/${doctorId}/availability?from=${from}&to=${to}`, {
            method: 'GET',
            signal: controller.signal,
          }),
        ]);

        const [doctorResult, availabilityResult] = await Promise.all([
          doctorResponse.json(),
          availabilityResponse.json(),
        ]);

        if (!doctorResponse.ok || !doctorResult.success) {
          throw new Error(doctorResult.message || 'Unable to load the doctor profile.');
        }

        if (!availabilityResponse.ok || !availabilityResult.success) {
          throw new Error(
            availabilityResult.message || 'Unable to load available appointment slots.',
          );
        }

        if (!Array.isArray(availabilityResult.data)) {
          throw new Error('The server returned invalid availability data.');
        }

        setDoctor(doctorResult.data);
        setSlots(availabilityResult.data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong while loading this profile.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDoctorProfile();

    return () => controller.abort();
  }, [doctorId]);

  if (loading) {
    return (
      <section>
        <p role="status" className="text-base text-slate-700">
          Loading doctor profile and available appointments...
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-slate-900">Doctor profile</h1>

        <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4">
          <p className="text-base text-red-800">{error}</p>
          <p className="mt-1 text-sm text-red-700">
            Please return to the doctor directory and try again.
          </p>
        </div>
      </section>
    );
  }

  if (!doctor) {
    return null;
  }

  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId);

  const slotsByDate = slots.reduce((groups, slot) => {
    const date = getColomboDateString(new Date(slot.startsAt));

    if (!groups[date]) {
      groups[date] = [];
    }

    groups[date].push(slot);

    return groups;
  }, {});

  const clinicNames = doctor.clinics || [];
  const services = doctor.services || [];
  const consultationTypes = doctor.consultationTypes || [];

  function continueToBooking() {
    if (!selectedSlot) {
      return;
    }

    navigate('/booking/summary', {
      state: {
        booking: {
          doctor,
          slot: selectedSlot,
        },
      },
    });
  }

  return (
    <section>
      <div className="rounded-lg border border-slate-300 bg-white p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          Doctor profile
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">{doctor.name}</h1>

        <p className="mt-1 text-lg text-slate-700">
          {doctor.specialisation?.name || 'Specialisation unavailable'}
        </p>

        {doctor.biography && (
          <p className="mt-4 text-base leading-7 text-slate-600">{doctor.biography}</p>
        )}

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Consultation fee</h2>

          <p className="mt-1 text-base text-slate-700">
            {doctor.fee !== null && doctor.fee !== undefined
              ? formatFee(Number(doctor.fee))
              : 'Fee not available'}
          </p>
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Available clinics</h2>

          {clinicNames.length > 0 ? (
            <ul className="mt-2 space-y-3">
              {clinicNames.map((clinic) => (
                <li key={clinic.id}>
                  <p className="font-medium text-slate-900">{clinic.name}</p>
                  <p className="text-sm text-slate-600">
                    {[clinic.address, clinic.city].filter(Boolean).join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Clinic information unavailable.</p>
          )}
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Services</h2>

          {services.length > 0 ? (
            <ul className="mt-2 list-inside list-disc space-y-1 text-slate-700">
              {services.map((service) => (
                <li key={service.id}>
                  {service.name}
                  {service.usualDuration ? ` (${service.usualDuration} minutes)` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Service information unavailable.</p>
          )}
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-semibold text-slate-900">Consultation types</h2>

          <p className="mt-2 text-slate-700">
            {consultationTypes.length > 0
              ? consultationTypes.map((type) => type.name).join(' · ')
              : 'Consultation types unavailable'}
          </p>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">Available appointments</h2>

        <p className="mt-2 text-sm text-slate-600">
          Showing available appointments for the next seven days. All times are displayed in Sri
          Lanka time.
        </p>

        {slots.length === 0 ? (
          <p role="status" className="mt-5 rounded-lg bg-slate-100 p-4 text-slate-700">
            No available appointment slots were found for the next seven days.
          </p>
        ) : (
          <div className="mt-5 space-y-6">
            {Object.entries(slotsByDate).map(([date, dateSlots]) => (
              <div key={date} className="rounded-lg border border-slate-300 bg-white p-4">
                <h3 className="text-lg font-semibold text-slate-900">
                  {formatAppointmentDate(dateSlots[0].startsAt)}
                </h3>

                <div className="mt-4 flex flex-wrap gap-3">
                  {dateSlots.map((slot) => {
                    const isSelected = selectedSlotId === slot.id;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedSlotId(slot.id)}
                        className={`min-h-[44px] rounded-lg border-2 px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
                          isSelected
                            ? 'border-brand-700 bg-brand-700 text-white'
                            : 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50'
                        }`}
                      >
                        {formatTimeRange(slot)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedSlot && (
          <div
            aria-live="polite"
            className="mt-6 rounded-lg border border-brand-600 bg-brand-50 p-4"
          >
            <h3 className="font-semibold text-slate-900">Selected appointment time</h3>

            <p className="mt-2 text-slate-800">{formatAppointmentDate(selectedSlot.startsAt)}</p>

            <p className="mt-1 text-slate-800">{formatTimeRange(selectedSlot)}</p>

            <p className="mt-1 text-sm text-slate-700">
              {selectedSlot.clinic?.name || 'Clinic information unavailable'}
            </p>

            <button
              type="button"
              onClick={continueToBooking}
              className="mt-4 w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white hover:bg-brand-800"
            >
              Continue to booking summary
            </button>

            <p className="mt-2 text-xs text-slate-600">
              The appointment is not reserved until you continue and reserve the slot.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
