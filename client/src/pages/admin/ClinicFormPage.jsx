// Add and edit a clinic (CC-55, UC-42; CC-6 FR-ADM-13 to 15).
// /admin/clinics/new -> name, address, city, phone, email and opening hours for each day.
// /admin/clinics/:id -> edit; deactivate (future appointments are reassigned to another
//                       clinic or cancelled first, UC-40) or reactivate.
// The API enforces every rule; this page only shows its answers.
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import AffectedAppointments from './AffectedAppointments';
import StatusBadge from './StatusBadge';
import { DAY_NAMES, WEEK_ORDER } from './clinic-hours';

const EMPTY_HOURS = WEEK_ORDER.map((weekday) => ({
  weekday,
  isClosed: weekday === 0,
  opensAt: '08:00',
  closesAt: '17:00',
}));
const EMPTY = { name: '', address: '', city: '', phoneNumber: '', email: '' };
const FIELDS = Object.keys(EMPTY);

function formOf(c) {
  return Object.fromEntries(FIELDS.map((key) => [key, c[key] ?? '']));
}
function hoursOf(c) {
  return WEEK_ORDER.map((weekday) => {
    const h = c.openingHours.find((x) => x.weekday === weekday);
    return h && !h.isClosed
      ? { weekday, isClosed: false, opensAt: h.opensAt, closesAt: h.closesAt }
      : { weekday, isClosed: true, opensAt: '08:00', closesAt: '17:00' };
  });
}
// What the API expects: no times for a closed day.
const hoursBody = (hours) =>
  hours.map((h) =>
    h.isClosed
      ? { weekday: h.weekday, isClosed: true }
      : { weekday: h.weekday, isClosed: false, opensAt: h.opensAt, closesAt: h.closesAt },
  );

export default function ClinicFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const createdNow = Boolean(useLocation().state?.created);

  const [clinic, setClinic] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [hours, setHours] = useState(EMPTY_HOURS);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const show = (c) => {
    setClinic(c);
    setForm(formOf(c));
    setHours(hoursOf(c));
  };

  const loadClinic = useCallback(
    () =>
      apiFetch(`/admin/clinics/${id}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then(show)
        .catch(() => setProblem('This clinic could not be loaded.')),
    [id],
  );

  useEffect(() => {
    if (!isNew) loadClinic();
  }, [isNew, loadClinic]);

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));
  const updateDay = (weekday, change) =>
    setHours((list) => list.map((h) => (h.weekday === weekday ? { ...h, ...change } : h)));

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
      if (isNew) {
        const created = await send('/admin/clinics', 'POST', {
          ...form,
          openingHours: hoursBody(hours),
        });
        if (created) {
          navigate(`/admin/clinics/${created.id}`, { replace: true, state: { created: true } });
        }
        return;
      }
      // Send only what changed (FR-ADM-14).
      const before = formOf(clinic);
      const changes = {};
      for (const key of FIELDS) if (form[key] !== before[key]) changes[key] = form[key];
      if (JSON.stringify(hoursBody(hours)) !== JSON.stringify(hoursBody(hoursOf(clinic)))) {
        changes.openingHours = hoursBody(hours);
      }
      if (!Object.keys(changes).length) {
        setMessage('Nothing to save.');
        return;
      }
      const saved = await send(`/admin/clinics/${id}`, 'PATCH', changes);
      if (saved) {
        show(saved);
        setMessage('Changes saved. Search and doctor profiles show them straight away.');
      }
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
        await loadClinic(); // a booking arrived meanwhile: show the new count
      }
    });

  if (!isNew && !clinic) {
    return (
      <section className="mx-auto max-w-2xl space-y-3">
        <Link to="/admin/clinics" className="text-sm text-brand-600 underline">
          ← Back to clinics
        </Link>
        <p role={problem ? 'alert' : undefined} className="text-slate-600">
          {problem || 'Loading…'}
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link to="/admin/clinics" className="text-sm text-brand-600 underline">
        ← Back to clinics
      </Link>
      <h1 className="text-3xl font-bold">{isNew ? 'Add clinic' : clinic.name}</h1>
      {clinic && <StatusBadge status={clinic.status} />}

      {(message || (createdNow && !problem)) && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message || 'Clinic added. Link doctors to it on their doctor page.'}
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
      {clinic?.sessionsOutsideHours > 0 && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          ⚠ {clinic.sessionsOutsideHours} future session(s) at this clinic are outside its opening
          hours. Check them on the doctors&apos; schedules.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg bg-white p-6 shadow">
        <Field label="Clinic name (required)" name="name" error={errors.name}>
          <input
            id="name"
            name="name"
            value={form.name}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field label="Address (required)" name="address" error={errors.address}>
          <input
            id="address"
            name="address"
            value={form.address}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field label="City (required)" name="city" error={errors.city}>
          <input
            id="city"
            name="city"
            value={form.city}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field label="Phone number (required)" name="phoneNumber" error={errors.phoneNumber}>
          <input
            id="phoneNumber"
            name="phoneNumber"
            type="tel"
            value={form.phoneNumber}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>
        <Field label="Email address (required)" name="email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </Field>

        <fieldset aria-describedby="hours-help">
          <legend className="text-sm font-medium">Opening hours (required)</legend>
          <p id="hours-help" className="text-sm text-slate-600">
            24-hour Sri Lanka time. Doctors&apos; sessions must fit inside these hours.
          </p>
          {errors.openingHours && (
            <p className="mt-1 text-sm text-red-700">{errors.openingHours.join(' ')}</p>
          )}
          <table className="mt-2 w-full text-left text-xs sm:text-sm">
            <thead>
              <tr>
                <th className="py-1">Day</th>
                <th className="py-1">Closed</th>
                <th className="py-1">Opens</th>
                <th className="py-1">Closes</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => {
                const day = DAY_NAMES[h.weekday];
                return (
                  <tr key={h.weekday} className="border-t border-slate-200">
                    <th scope="row" className="py-1 font-normal">
                      {day}
                    </th>
                    <td className="py-1">
                      <input
                        type="checkbox"
                        aria-label={`${day} closed`}
                        checked={h.isClosed}
                        onChange={(e) => updateDay(h.weekday, { isClosed: e.target.checked })}
                      />
                    </td>
                    <td className="py-1">
                      <input
                        type="time"
                        aria-label={`${day} opens`}
                        value={h.opensAt}
                        disabled={h.isClosed}
                        onChange={(e) => updateDay(h.weekday, { opensAt: e.target.value })}
                        className="rounded border border-slate-300 px-1 py-1 disabled:opacity-50 sm:px-2"
                      />
                    </td>
                    <td className="py-1">
                      <input
                        type="time"
                        aria-label={`${day} closes`}
                        value={h.closesAt}
                        disabled={h.isClosed}
                        onChange={(e) => updateDay(h.weekday, { closesAt: e.target.value })}
                        className="rounded border border-slate-300 px-1 py-1 disabled:opacity-50 sm:px-2"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isNew ? 'Add clinic' : 'Save changes'}
          </button>
          <Link to="/admin/clinics" className="rounded border border-slate-400 px-4 py-2">
            Cancel
          </Link>
        </div>
      </form>

      {clinic && (
        <div className="space-y-2 rounded-lg bg-white p-6 shadow">
          <h2 className="text-lg font-semibold">Doctors at this clinic</h2>
          {clinic.doctors.length === 0 ? (
            <p className="text-sm text-slate-600">
              No active doctors yet. Link a doctor to this clinic on the doctor&apos;s page.
            </p>
          ) : (
            <ul className="space-y-1 text-sm">
              {clinic.doctors.map((d) => (
                <li key={d.id}>
                  Dr {d.fullName} ·{' '}
                  <Link to={`/admin/doctors/${d.id}/schedule`} className="text-brand-600 underline">
                    Schedule
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {clinic && clinic.status === 'ACTIVE' && (
        <div className="space-y-3 rounded-lg border border-red-300 bg-white p-6">
          <h2 className="text-lg font-semibold">Deactivate clinic</h2>
          <p className="text-sm text-slate-700">
            The clinic disappears from search and doctor profiles and cannot be booked. Its future
            sessions end. Doctors stay linked to their other clinics, and past appointments and
            reports are kept.
          </p>
          {clinic.futureAppointments > 0 ? (
            <>
              <p className="text-sm font-medium text-red-800">
                “{clinic.name}” still has {clinic.futureAppointments} future appointment(s).
                Reassign each one to a doctor at another clinic, or cancel it, first.
              </p>
              <AffectedAppointments
                listPath={`/admin/clinics/${clinic.id}/affected-appointments`}
                onChange={loadClinic}
                excludeClinicId={clinic.id}
              />
            </>
          ) : confirming ? (
            <div className="space-y-2">
              <p className="text-sm">
                Deactivate “{clinic.name}”? Patients can no longer book appointments there.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    action(`/admin/clinics/${clinic.id}/deactivate`, 'Clinic deactivated.')
                  }
                  className="rounded bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-60"
                >
                  Deactivate clinic
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded border border-slate-400 px-4 py-2"
                >
                  Keep clinic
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

      {clinic?.status === 'DEACTIVATED' && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              action(
                `/admin/clinics/${clinic.id}/reactivate`,
                'Clinic reactivated. Add new sessions on the doctors’ schedules.',
              )
            }
            className="rounded border border-brand-600 px-4 py-2 text-brand-600 disabled:opacity-60"
          >
            Reactivate clinic
          </button>
          <p className="text-sm text-slate-600">
            Sessions that ended when it was deactivated do not come back.
          </p>
        </div>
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
