// Add and edit a doctor (CC-45, UC-39; CC-6 FR-ADM-01 to 08).
// /admin/doctors/new -> "Add doctor": no password field (SEC-ID-05). The doctor's login
//                       account is created in the same step and the doctor chooses their
//                       own password through the emailed setup link (FR-ADM-04, UC-48).
// /admin/doctors/:id -> edit details, clinics, services and consultation types; resend
//                       setup link; unlock; deactivate (future appointments are handled
//                       first, UC-40) or reactivate.
// The API enforces every rule; this page only shows its answers.
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import AffectedAppointments from './AffectedAppointments';
import StatusBadge from './StatusBadge';

const EMPTY = {
  fullName: '',
  email: '',
  mobileNumber: '',
  slmcNumber: '',
  specialisationId: '',
  clinicIds: [],
  serviceIds: [],
  consultationTypeIds: [],
};
const LISTS = ['clinicIds', 'serviceIds', 'consultationTypeIds'];
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// The form's values for a saved doctor.
function formOf(d) {
  return {
    fullName: d.fullName,
    email: d.email,
    mobileNumber: d.mobileNumber,
    slmcNumber: d.slmcNumber,
    specialisationId: String(d.specialisation.id),
    clinicIds: d.clinics.map((c) => c.id),
    serviceIds: d.services.map((s) => s.id),
    consultationTypeIds: d.consultationTypes.map((t) => t.id),
  };
}

// Active options plus anything the doctor already has (it may have been deactivated
// since), so saving the form never drops it by surprise.
function withCurrent(options, current = []) {
  const ids = new Set(options.map((o) => o.id));
  return [...options, ...current.filter((c) => !ids.has(c.id))];
}

export default function DoctorFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const createdNow = Boolean(useLocation().state?.created);

  const [options, setOptions] = useState(null);
  const [doctor, setDoctor] = useState(null); // the saved doctor (edit only)
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    apiFetch('/admin/doctors/options')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setOptions)
      .catch(() => setProblem('The form lists could not be loaded.'));
  }, []);

  const loadDoctor = useCallback(
    () =>
      apiFetch(`/admin/doctors/${id}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((d) => {
          setDoctor(d);
          setForm(formOf(d));
        })
        .catch(() => setProblem('This doctor could not be loaded.')),
    [id],
  );

  useEffect(() => {
    if (!isNew) loadDoctor();
  }, [isNew, loadDoctor]);

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));
  const toggle = (list, itemId) =>
    setForm((f) => ({
      ...f,
      [list]: f[list].includes(itemId) ? f[list].filter((x) => x !== itemId) : [...f[list], itemId],
    }));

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
        ...form,
        specialisationId: form.specialisationId ? Number(form.specialisationId) : undefined,
      };
      if (isNew) {
        const created = await send('/admin/doctors', 'POST', body);
        if (created) {
          navigate(`/admin/doctors/${created.id}`, { replace: true, state: { created: true } });
        }
        return;
      }
      // Edit: send only what changed, in one request (one transaction on the server).
      const saved = formOf(doctor);
      const changes = {};
      for (const [key, value] of Object.entries(body)) {
        const before = key === 'specialisationId' ? Number(saved[key]) : saved[key];
        const changed = LISTS.includes(key) ? !sameSet(value, before) : value !== before;
        if (changed) changes[key] = value;
      }
      if (Object.keys(changes).length === 0) {
        setMessage('Nothing to save.');
        return;
      }
      const result = await send(`/admin/doctors/${id}`, 'PATCH', changes);
      if (result) {
        setDoctor(result);
        setForm(formOf(result));
        setMessage('Changes saved. They appear on the doctor’s profile straight away.');
      }
    });
  };

  const action = (path, done) =>
    run(async () => {
      const body = await send(path, 'POST');
      if (!body) return;
      if (body.id) {
        setDoctor(body);
        setForm(formOf(body));
      }
      setMessage(done || body.message);
      setConfirming(false);
    });

  if (!options || (!isNew && !doctor)) {
    return (
      <section className="mx-auto max-w-2xl space-y-3">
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

  // Services of the chosen specialisation, plus any the doctor already has.
  const services = withCurrent(
    options.services.filter((s) => String(s.specialisationId) === form.specialisationId),
    doctor?.services,
  );
  const nothingToChoose =
    options.specialisations.length === 0 ||
    options.clinics.length === 0 ||
    options.consultationTypes.length === 0;

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link
        to="/admin/doctors"
        className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to doctors
      </Link>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {isNew ? 'Add doctor' : `Dr ${doctor.fullName}`}
      </h1>
      {doctor && <StatusBadge status={doctor.status} locked={doctor.locked} />}

      {(message || (createdNow && !problem)) && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓{' '}
          {message ||
            'Doctor added. A setup link has been sent to their email address so they can choose a password.'}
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
      {isNew && nothingToChoose && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Add at least one active clinic, specialisation and consultation type first (UC-39 2a).
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-card"
      >
        <Field
          label="Full name (required)"
          name="fullName"
          error={errors.fullName}
          hint="Without 'Dr': it is added automatically."
        >
          <input
            id="fullName"
            name="fullName"
            value={form.fullName}
            onChange={update}
            aria-describedby="fullName-hint"
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
        </Field>
        <Field label="Email address (required)" name="email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
        </Field>
        <Field label="Mobile number (required)" name="mobileNumber" error={errors.mobileNumber}>
          <input
            id="mobileNumber"
            name="mobileNumber"
            type="tel"
            placeholder="0771234567"
            value={form.mobileNumber}
            onChange={update}
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
        </Field>
        <Field
          label="SLMC registration number (required)"
          name="slmcNumber"
          error={errors.slmcNumber}
        >
          <input
            id="slmcNumber"
            name="slmcNumber"
            value={form.slmcNumber}
            onChange={update}
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
        </Field>
        <Field
          label="Specialisation (required)"
          name="specialisationId"
          error={errors.specialisationId}
        >
          <select
            id="specialisationId"
            name="specialisationId"
            value={form.specialisationId}
            onChange={update}
            className="cc-input rounded-lg mt-1 px-3 py-2"
          >
            <option value="">Choose…</option>
            {withCurrent(options.specialisations, doctor ? [doctor.specialisation] : []).map(
              (s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ),
            )}
          </select>
        </Field>

        <Checkboxes
          legend="Clinics (at least one)"
          items={withCurrent(options.clinics, doctor?.clinics)}
          chosen={form.clinicIds}
          onToggle={(itemId) => toggle('clinicIds', itemId)}
          error={errors.clinicIds}
        />
        <Checkboxes
          legend="Services"
          items={services}
          chosen={form.serviceIds}
          onToggle={(itemId) => toggle('serviceIds', itemId)}
          error={errors.serviceIds}
          empty={
            form.specialisationId
              ? 'No active services for this specialisation yet.'
              : 'Choose a specialisation to see its services.'
          }
        />
        <Checkboxes
          legend="Consultation types"
          items={withCurrent(options.consultationTypes, doctor?.consultationTypes)}
          chosen={form.consultationTypeIds}
          onToggle={(itemId) => toggle('consultationTypeIds', itemId)}
          error={errors.consultationTypeIds}
        />

        {isNew && (
          <p className="text-sm text-slate-600">
            There is no password field: the doctor gets a login account with this email address and
            chooses their own password through the setup link (valid 72 hours).
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className="btn-primary rounded-lg px-4 py-2">
            {isNew ? 'Add doctor and send setup link' : 'Save changes'}
          </button>
          {doctor?.status === 'PENDING_SETUP' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => action(`/admin/users/${doctor.userId}/resend-setup`)}
              className="btn-secondary rounded-lg px-4 py-2"
            >
              Resend setup link
            </button>
          )}
          {doctor?.locked && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (await send(`/admin/users/${doctor.userId}/unlock`, 'POST')) {
                    await loadDoctor();
                    setMessage('Account unlocked.');
                  }
                })
              }
              className="btn-secondary rounded-lg px-4 py-2"
            >
              Unlock account
            </button>
          )}
        </div>
      </form>

      {doctor && doctor.status !== 'DEACTIVATED' && (
        <div className="space-y-3 border-red-300 bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
          <h2 className="text-lg font-semibold">Deactivate doctor</h2>
          <p className="text-sm text-slate-700">
            The doctor is hidden from search and profiles, cannot receive new bookings and cannot
            log in. Their records and appointment history are kept, and you can reactivate them
            later.
          </p>
          {doctor.futureAppointments > 0 ? (
            <>
              <p className="text-sm font-medium text-red-800">
                Dr {doctor.fullName} still has {doctor.futureAppointments} future appointment(s).
                Reassign or cancel each one first.
              </p>
              <AffectedAppointments
                listPath={`/admin/doctors/${doctor.id}/affected-appointments`}
                onChange={loadDoctor}
              />
            </>
          ) : confirming ? (
            <div className="space-y-2">
              <p className="text-sm">
                Deactivate Dr {doctor.fullName}? The doctor will be hidden from patients and cannot
                log in.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const body = await send(`/admin/doctors/${doctor.id}/deactivate`, 'POST');
                      setConfirming(false);
                      if (body) {
                        setDoctor(body);
                        setMessage('Doctor deactivated.');
                      } else {
                        await loadDoctor(); // a new booking arrived meanwhile (UC-39 1b.5a)
                      }
                    })
                  }
                  className="rounded bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-60"
                >
                  Deactivate doctor
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="btn-secondary rounded-lg px-4 py-2"
                >
                  Keep doctor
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

      {doctor?.status === 'DEACTIVATED' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => action(`/admin/doctors/${doctor.id}/reactivate`, 'Doctor reactivated.')}
          className="btn-secondary rounded-lg px-4 py-2"
        >
          Reactivate doctor
        </button>
      )}
    </section>
  );
}

function Field({ label, name, error, hint, children }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-sm text-slate-600">
          {hint}
        </p>
      )}
      {error && <p className="mt-1 text-sm text-red-700">{error[0]}</p>}
    </div>
  );
}

function Checkboxes({ legend, items, chosen, onToggle, error, empty }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      {error && <p className="text-sm text-red-700">{error[0]}</p>}
      {items.length === 0 && empty && <p className="mt-1 text-sm text-slate-600">{empty}</p>}
      <div className="mt-1 grid gap-1 sm:grid-cols-2">
        {items.map((item) => (
          <label key={item.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={chosen.includes(item.id)}
              onChange={() => onToggle(item.id)}
            />
            {item.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
