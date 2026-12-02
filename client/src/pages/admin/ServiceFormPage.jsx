// Add and edit a healthcare service (CC-46, UC-41; CC-6 FR-ADM-10 to 12).
// /admin/services/new -> name, description, related specialisation, usual length.
// /admin/services/:id -> edit; choose which doctors offer it; deactivate (future
//                        appointments are cancelled first, UC-40) or reactivate.
// The API enforces every rule; this page only shows its answers.
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import AffectedAppointments from './AffectedAppointments';
import StatusBadge from './StatusBadge';

const EMPTY = { name: '', description: '', specialisationId: '', usualDuration: '30' };

function formOf(s) {
  return {
    name: s.name,
    description: s.description,
    specialisationId: String(s.specialisation.id),
    usualDuration: String(s.usualDuration),
  };
}

export default function ServiceFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const createdNow = Boolean(useLocation().state?.created);

  const [options, setOptions] = useState(null);
  const [service, setService] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [doctorIds, setDoctorIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    apiFetch('/admin/services/options')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setOptions)
      .catch(() => setProblem('The form lists could not be loaded.'));
  }, []);

  const show = (s) => {
    setService(s);
    setForm(formOf(s));
    setDoctorIds(s.doctors.map((d) => d.id));
  };

  const loadService = useCallback(
    () =>
      apiFetch(`/admin/services/${id}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then(show)
        .catch(() => setProblem('This service could not be loaded.')),
    [id],
  );

  useEffect(() => {
    if (!isNew) loadService();
  }, [isNew, loadService]);

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));

  async function send(path, method, body) {
    const res = await apiFetch(path, { method, body });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    setErrors(data.error?.fields || {});
    setProblem(data.error?.message || 'Something went wrong. Please try again.');
    return null;
  }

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

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      const body = {
        name: form.name,
        description: form.description,
        specialisationId: form.specialisationId ? Number(form.specialisationId) : undefined,
        usualDuration: form.usualDuration === '' ? undefined : Number(form.usualDuration),
      };
      if (isNew) {
        const created = await send('/admin/services', 'POST', body);
        if (created) {
          navigate(`/admin/services/${created.id}`, { replace: true, state: { created: true } });
        }
        return;
      }
      const before = formOf(service);
      const changes = {};
      for (const key of Object.keys(body)) {
        if (String(body[key] ?? '') !== before[key]) changes[key] = body[key];
      }
      let saved = service;
      if (Object.keys(changes).length) {
        saved = await send(`/admin/services/${id}`, 'PATCH', changes);
        if (!saved) return;
      }
      const current = service.doctors.map((d) => d.id);
      const sameDoctors =
        current.length === doctorIds.length && current.every((d) => doctorIds.includes(d));
      if (!sameDoctors) {
        saved = await send(`/admin/services/${id}/doctors`, 'PUT', { doctorIds });
        if (!saved) return;
      }
      show(saved);
      setMessage(
        saved === service ? 'Nothing to save.' : 'Changes saved. Search shows them straight away.',
      );
    });
  };

  const action = (path, done) =>
    run(async () => {
      const body = await send(path, 'POST');
      setConfirming(false);
      if (body) {
        show(body);
        setMessage(done);
      } else {
        await loadService(); // a booking arrived meanwhile: show the new count
      }
    });

  if (!options || (!isNew && !service)) {
    return (
      <section className="mx-auto max-w-2xl space-y-3">
        <Link
          to="/admin/services"
          className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to services
        </Link>
        <p role={problem ? 'alert' : undefined} className="text-slate-600">
          {problem || 'Loading…'}
        </p>
      </section>
    );
  }

  const specialisations = [...options.specialisations];
  if (service && !specialisations.some((s) => s.id === service.specialisation.id)) {
    specialisations.push(service.specialisation); // deactivated since, still shown
  }
  // Active doctors of the chosen specialisation, plus any already linked.
  const doctors = [
    ...options.doctors.filter((d) => String(d.specialisationId) === form.specialisationId),
    ...(service?.doctors || []).filter(
      (d) =>
        !options.doctors.some(
          (o) => o.id === d.id && String(o.specialisationId) === form.specialisationId,
        ),
    ),
  ];
  const toggleDoctor = (doctorId) =>
    setDoctorIds((list) =>
      list.includes(doctorId) ? list.filter((x) => x !== doctorId) : [...list, doctorId],
    );

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link
        to="/admin/services"
        className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to services
      </Link>
      <h1 className="text-3xl font-bold">{isNew ? 'Add service' : service.name}</h1>
      {service && <StatusBadge status={service.status} />}

      {(message || (createdNow && !problem)) && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message || 'Service added. Now choose the doctors who offer it.'}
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

      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg bg-white p-6 shadow">
        <Field label="Service name (required)" name="name" error={errors.name}>
          <input
            id="name"
            name="name"
            value={form.name}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field label="Description (required)" name="description" error={errors.description}>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={form.description}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field
          label="Related specialisation (required)"
          name="specialisationId"
          error={errors.specialisationId}
        >
          <select
            id="specialisationId"
            name="specialisationId"
            value={form.specialisationId}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          >
            <option value="">Choose…</option>
            {specialisations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Usual appointment length in minutes (required)"
          name="usualDuration"
          error={errors.usualDuration}
        >
          <input
            id="usualDuration"
            name="usualDuration"
            type="number"
            min="5"
            max="240"
            step="5"
            value={form.usualDuration}
            onChange={update}
            className="mt-1 w-40 rounded border border-slate-300 px-3 py-2"
          />
        </Field>

        {!isNew && (
          <fieldset>
            <legend className="text-sm font-medium">Doctors who offer this service</legend>
            {errors.doctorIds && <p className="text-sm text-red-700">{errors.doctorIds[0]}</p>}
            {doctors.length === 0 && (
              <p className="mt-1 text-sm text-slate-600">
                No active doctors with this specialisation yet.
              </p>
            )}
            <div className="mt-1 grid gap-1 sm:grid-cols-2">
              {doctors.map((d) => (
                <label key={d.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={doctorIds.includes(d.id)}
                    onChange={() => toggleDoctor(d.id)}
                  />
                  Dr {d.fullName}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Offered at: {service.clinics.map((c) => c.name).join(', ') || 'no clinic yet'} (the
              clinics of these doctors).
            </p>
          </fieldset>
        )}

        <button
          type="submit"
          disabled={busy}
          className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {isNew ? 'Add service' : 'Save changes'}
        </button>
      </form>

      {service && service.status === 'ACTIVE' && (
        <div className="space-y-3 rounded-lg border border-red-300 bg-white p-6">
          <h2 className="text-lg font-semibold">Deactivate service</h2>
          <p className="text-sm text-slate-700">
            The service disappears from search and the patient dashboard and cannot be booked. Past
            appointments and reports keep its name.
          </p>
          {service.futureAppointments > 0 ? (
            <>
              <p className="text-sm font-medium text-red-800">
                “{service.name}” still has {service.futureAppointments} future appointment(s).
                Cancel each one first.
              </p>
              <AffectedAppointments
                listPath={`/admin/services/${service.id}/affected-appointments`}
                onChange={loadService}
                allowReassign={false}
              />
            </>
          ) : confirming ? (
            <div className="space-y-2">
              <p className="text-sm">
                Deactivate “{service.name}”? Patients can no longer book it.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    action(`/admin/services/${service.id}/deactivate`, 'Service deactivated.')
                  }
                  className="rounded bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-60"
                >
                  Deactivate service
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded border border-slate-400 px-4 py-2"
                >
                  Keep service
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded bg-red-700 px-4 py-2 font-medium text-white"
            >
              Deactivate
            </button>
          )}
        </div>
      )}

      {service?.status === 'DEACTIVATED' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => action(`/admin/services/${service.id}/reactivate`, 'Service reactivated.')}
          className="rounded border border-brand-600 px-4 py-2 text-brand-600 disabled:opacity-60"
        >
          Reactivate service
        </button>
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
