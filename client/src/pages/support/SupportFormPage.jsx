// Contact support form (CC-44, UC-23 steps 2 to 8). Patients only.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import { TYPES } from './support-labels';

const inputClass = 'mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2';
const EMPTY = { type: 'INQUIRY', appointmentId: '', clinicId: '', subject: '', description: '' };

function FieldError({ id, messages }) {
  if (!messages?.length) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-700">
      ⚠ {messages[0]}
    </p>
  );
}

export default function SupportFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [clinics, setClinics] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let current = true;
    const load = (path, setter) =>
      apiFetch(path)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((body) => current && setter(body.data))
        .catch(() => current && setMessage('Some options could not be loaded.'));
    load('/clinics', setClinics);
    load('/support/appointment-options', setAppointments);
    return () => {
      current = false;
    };
  }, []);

  const linked = appointments.find((a) => String(a.id) === form.appointmentId);

  function update(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setMessage('');
    setErrors({});
    const body = { type: form.type, subject: form.subject, description: form.description };
    if (form.appointmentId) body.appointmentId = Number(form.appointmentId);
    else if (form.clinicId) body.clinicId = Number(form.clinicId);

    try {
      const res = await apiFetch('/support/requests', { method: 'POST', body });
      const result = await res.json();
      if (res.ok) {
        navigate(`/support/${result.data.id}`, {
          replace: true,
          state: { sentReference: result.data.reference },
        });
        return;
      }
      if (result.error?.code === 'APPOINTMENT_NOT_FOUND') {
        setErrors({ appointmentId: [result.error.message] });
      } else if (result.error?.fields) {
        setErrors(result.error.fields);
      } else {
        setMessage(result.error?.message || 'Your request could not be sent.');
      }
    } catch {
      setMessage('Your request could not be sent. Check your connection and try again.');
    }
    setSending(false);
  }

  return (
    <section className="max-w-2xl space-y-4">
      <Link
        to="/support"
        className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← My support requests
      </Link>
      <h1 className="text-3xl font-bold">Contact support</h1>
      <p className="text-slate-600">Send the clinic a question, complaint, feedback or request.</p>
      <p className="rounded border border-brand-600 bg-white px-3 py-2 text-sm">
        ℹ Please do not include medical details. File uploads are not available.
      </p>
      {message && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          ⚠ {message}
        </p>
      )}

      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="type" className="block text-sm font-medium">
            Request type
          </label>
          <select id="type" name="type" value={form.type} onChange={update} className={inputClass}>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <FieldError id="type-error" messages={errors.type} />
        </div>

        <div>
          <label htmlFor="appointmentId" className="block text-sm font-medium">
            Related appointment (optional)
          </label>
          <select
            id="appointmentId"
            name="appointmentId"
            value={form.appointmentId}
            onChange={update}
            className={inputClass}
          >
            <option value="">None</option>
            {appointments.map((a) => (
              <option key={a.id} value={a.id}>
                {formatSlot(a.startsAt)} · Dr. {a.doctorName}
              </option>
            ))}
          </select>
          <FieldError id="appointment-error" messages={errors.appointmentId} />
        </div>

        <div>
          <label htmlFor="clinicId" className="block text-sm font-medium">
            Clinic (optional)
          </label>
          {linked ? (
            <input id="clinicId" value={linked.clinicName} disabled className={inputClass} />
          ) : (
            <select
              id="clinicId"
              name="clinicId"
              value={form.clinicId}
              onChange={update}
              className={inputClass}
            >
              <option value="">No specific clinic</option>
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <FieldError id="clinic-error" messages={errors.clinicId} />
        </div>

        <div>
          <label htmlFor="subject" className="block text-sm font-medium">
            Subject
          </label>
          <input
            id="subject"
            name="subject"
            value={form.subject}
            onChange={update}
            maxLength={200}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby="subject-hint subject-error"
            className={inputClass}
          />
          <p id="subject-hint" className="mt-1 text-sm text-slate-600">
            Up to 200 characters.
          </p>
          <FieldError id="subject-error" messages={errors.subject} />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium">
            Message
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            value={form.description}
            onChange={update}
            maxLength={2000}
            aria-invalid={Boolean(errors.description)}
            aria-describedby="description-error"
            className={inputClass}
          />
          <FieldError id="description-error" messages={errors.description} />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={sending}
            className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {sending ? 'Sending…' : 'Send request'}
          </button>
          <Link
            to="/support"
            className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-600"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
