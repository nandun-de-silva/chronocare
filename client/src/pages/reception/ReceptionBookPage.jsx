// Book for a registered patient (CC-54, UC-29; CC-4 FR-REC-04, 05). The receptionist picks
// a doctor at their clinic, the service and consultation type, then a free time. The API runs
// the same booking checks as a patient's booking and confirms it at once; a slot taken
// meanwhile is refused (no double booking).
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import SlotPicker from './SlotPicker';

export default function ReceptionBookPage() {
  const { patientId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const patientName = state?.patient?.name || `Patient ${patientId}`;

  const [doctors, setDoctors] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [choice, setChoice] = useState({ doctorId: '', clinicId: '', serviceId: '', typeId: '' });
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    apiFetch('/reception/doctors')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => setDoctors(body.data))
      .catch(() => setLoadError(true));
  }, []);

  const doctor = doctors?.find((d) => String(d.id) === choice.doctorId) || null;

  function pickDoctor(e) {
    const d = doctors.find((x) => String(x.id) === e.target.value);
    setChoice({
      doctorId: e.target.value,
      clinicId: d?.clinics.length === 1 ? String(d.clinics[0].id) : '',
      serviceId: d?.services.length === 1 ? String(d.services[0].id) : '',
      typeId: d?.consultationTypes.length === 1 ? String(d.consultationTypes[0].id) : '',
    });
    setSlot(null);
  }
  const set = (field) => (e) => {
    setChoice((c) => ({ ...c, [field]: e.target.value }));
    if (field === 'clinicId') setSlot(null);
  };

  async function book() {
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch('/reception/appointments', {
        method: 'POST',
        body: {
          patientId: Number(patientId),
          timeSlotId: slot.id,
          serviceId: Number(choice.serviceId),
          consultationTypeId: Number(choice.typeId),
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.error?.message || 'The appointment could not be booked.');
        if (body?.error?.code === 'SLOT_TAKEN') {
          setSlot(null);
          setReloadKey((k) => k + 1);
        }
        return;
      }
      navigate(`/reception/appointments/${body.data.id}`, {
        state: {
          message: `Booked ${body.data.reference} for ${patientName} on ${formatSlot(body.data.startsAt)}.`,
        },
      });
    } catch {
      setError('The appointment could not be booked. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  const select = 'mt-1 w-full rounded border border-slate-300 px-3 py-2';
  const ready = doctor && choice.clinicId && choice.serviceId && choice.typeId;

  return (
    <section className="max-w-3xl space-y-4">
      <Link to="/reception/patients" className="text-sm text-brand-700 underline">
        ← Find patient
      </Link>
      <h1 className="text-2xl font-bold">Book for {patientName}</h1>

      {loadError && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ The doctors could not be loaded. Check your connection and try again.
        </p>
      )}
      {!doctors && !loadError && <p className="text-slate-600">Loading doctors…</p>}

      {doctors && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Doctor
            <select value={choice.doctorId} onChange={pickDoctor} className={select}>
              <option value="">Choose a doctor</option>
              {doctors.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.name}
                  {d.specialisation ? ` · ${d.specialisation}` : ''}
                </option>
              ))}
            </select>
          </label>
          {doctor && (
            <>
              <label className="text-sm font-medium">
                Clinic
                <select value={choice.clinicId} onChange={set('clinicId')} className={select}>
                  <option value="">Choose a clinic</option>
                  {doctor.clinics.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Service
                <select value={choice.serviceId} onChange={set('serviceId')} className={select}>
                  <option value="">Choose a service</option>
                  {doctor.services.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Consultation type
                <select value={choice.typeId} onChange={set('typeId')} className={select}>
                  <option value="">Choose a type</option>
                  {doctor.consultationTypes.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      )}

      {doctor && choice.clinicId && (
        <SlotPicker
          doctorId={doctor.id}
          clinicId={choice.clinicId}
          selectedId={slot?.id}
          onSelect={setSlot}
          reloadKey={reloadKey}
        />
      )}

      {ready && slot && (
        <label className="block text-sm font-medium">
          Reason for visit (optional)
          <textarea
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={select}
          />
        </label>
      )}

      {error && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      <button
        type="button"
        onClick={book}
        disabled={!ready || !slot || saving}
        className="btn-primary rounded-lg px-4 py-2"
      >
        {saving ? 'Booking…' : slot ? `Book ${formatSlot(slot.startsAt)}` : 'Book appointment'}
      </button>
    </section>
  );
}
