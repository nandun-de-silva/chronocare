// Add and edit a user account (CC-40, UC-06). Wireframe: CC-74 edit-user.png.
// /admin/users/new  -> "Add staff account": no password field (SEC-ID-05); the new user
//                      chooses their own password through the emailed setup link (UC-48).
// /admin/users/:id  -> edit details, role and clinics; resend setup link; unlock;
//                      deactivate (asks first) or reactivate.
// The API enforces every rule (last administrator, own account, doctors); this page only
// shows its answers.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';
import { ROLE_NAMES } from './user-labels';

const STAFF_ROLES = ['RECEPTIONIST', 'ADMIN'];
const EMPTY = { fullName: '', email: '', role: 'RECEPTIONIST', clinicIds: [] };

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export default function UserFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  // Set once after "Create account and send setup link" (the page reopens as the edit page).
  const createdNow = Boolean(useLocation().state?.created);

  const [clinics, setClinics] = useState([]);
  const [user, setUser] = useState(null); // the saved account (edit only)
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    apiFetch('/admin/clinics?status=ACTIVE')
      .then((res) => (res.ok ? res.json() : []))
      .then(setClinics)
      .catch(() => setClinics([]));
  }, []);

  useEffect(() => {
    if (isNew) return;
    apiFetch(`/admin/users/${id}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((u) => {
        setUser(u);
        setForm({
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          clinicIds: u.clinics.map((c) => c.id),
        });
      })
      .catch(() => setProblem('This account could not be loaded.'));
  }, [id, isNew]);

  const update = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));
  const toggleClinic = (clinicId) =>
    setForm((f) => ({
      ...f,
      clinicIds: f.clinicIds.includes(clinicId)
        ? f.clinicIds.filter((c) => c !== clinicId)
        : [...f.clinicIds, clinicId],
    }));

  // Sends one request; returns the body, or null after showing the API's message.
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
        const created = await send('/admin/users', 'POST', {
          fullName: form.fullName,
          email: form.email,
          role: form.role,
          clinicIds: form.role === 'RECEPTIONIST' ? form.clinicIds : [],
        });
        if (created) {
          navigate(`/admin/users/${created.id}`, {
            replace: true,
            state: { created: true },
          });
        }
        return;
      }
      // Edit: only the parts that changed, in a safe order.
      let saved = user;
      const details = {};
      if (form.fullName !== user.fullName) details.fullName = form.fullName;
      if (form.email !== user.email) details.email = form.email;
      if (Object.keys(details).length) {
        saved = await send(`/admin/users/${id}`, 'PATCH', details);
        if (!saved) return;
      }
      if (form.role !== user.role) {
        saved = await send(`/admin/users/${id}/role`, 'PATCH', { role: form.role });
        if (!saved) return;
      }
      const currentClinics = saved.clinics.map((c) => c.id);
      if (saved.role === 'RECEPTIONIST' && !sameSet(form.clinicIds, currentClinics)) {
        saved = await send(`/admin/users/${id}/clinics`, 'PUT', { clinicIds: form.clinicIds });
        if (!saved) return;
      }
      setUser(saved);
      setForm((f) => ({ ...f, clinicIds: saved.clinics.map((c) => c.id) }));
      setMessage('Changes saved.');
    });
  };

  const action = (path, done) =>
    run(async () => {
      const body = await send(path, 'POST');
      if (!body) return;
      if (body.id) setUser(body);
      setMessage(done || body.message);
      setConfirming(false);
    });

  if (!isNew && !user) {
    return (
      <section className="mx-auto max-w-2xl space-y-3">
        <Link
          to="/admin/users"
          className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to user accounts
        </Link>
        <p role={problem ? 'alert' : undefined} className="text-slate-600">
          {problem || 'Loading…'}
        </p>
      </section>
    );
  }

  const isStaff = isNew || STAFF_ROLES.includes(user.role);
  const showClinics = form.role === 'RECEPTIONIST';

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link
        to="/admin/users"
        className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to user accounts
      </Link>
      <h1 className="text-3xl font-bold">{isNew ? 'Add staff account' : 'Edit user account'}</h1>
      {user && <StatusBadge status={user.status} locked={user.locked} />}

      {(message || (createdNow && !problem)) && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message || 'Account created. A setup link has been sent to their email address.'}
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
        <Field label="Full name (required)" name="fullName" error={errors.fullName}>
          <input
            id="fullName"
            name="fullName"
            value={form.fullName}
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
        <Field label="Role (required)" name="role" error={errors.role}>
          {isStaff ? (
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={update}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_NAMES[r]}
                </option>
              ))}
            </select>
          ) : (
            <p id="role" className="mt-1 text-sm text-slate-700">
              {ROLE_NAMES[user.role]}.{' '}
              {user.role === 'DOCTOR'
                ? 'Doctors are managed on the Doctors page.'
                : 'Patients keep the Patient role.'}
            </p>
          )}
        </Field>
        {isNew && (
          <p className="text-sm text-slate-600">
            Doctors are added on the Doctors page, because they need a specialisation and an SLMC
            number. There is no password field: the new user chooses their own password through the
            setup link.
          </p>
        )}

        {showClinics && (
          <fieldset>
            <legend className="font-semibold">Clinics</legend>
            {errors.clinicIds && <p className="text-sm text-red-700">{errors.clinicIds[0]}</p>}
            {clinics.map((c) => (
              <label key={c.id} className="mt-2 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.clinicIds.includes(c.id)}
                  onChange={() => toggleClinic(c.id)}
                />
                {c.name}
              </label>
            ))}
          </fieldset>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isNew ? 'Create account and send setup link' : 'Save changes'}
          </button>
          {user?.status === 'PENDING_SETUP' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => action(`/admin/users/${id}/resend-setup`)}
              className="rounded border border-brand-600 px-4 py-2 text-brand-600 disabled:opacity-60"
            >
              Resend setup link
            </button>
          )}
          {user?.locked && (
            <button
              type="button"
              disabled={busy}
              onClick={() => action(`/admin/users/${id}/unlock`, 'Account unlocked.')}
              className="rounded border border-brand-600 px-4 py-2 text-brand-600 disabled:opacity-60"
            >
              Unlock account
            </button>
          )}
        </div>
      </form>

      {user && user.role !== 'DOCTOR' && user.status !== 'DEACTIVATED' && (
        <div className="space-y-2 rounded-lg border border-red-300 bg-white p-6">
          <h2 className="text-lg font-semibold">Deactivate account</h2>
          <p className="text-sm text-slate-700">
            The user can no longer log in. Their records and appointment history are kept, and you
            can reactivate the account later.
          </p>
          {confirming ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => action(`/admin/users/${id}/deactivate`, 'Account deactivated.')}
                className="rounded bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-60"
              >
                Yes, deactivate {user.fullName}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded border border-slate-400 px-4 py-2"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded bg-red-700 px-4 py-2 font-medium text-white"
            >
              Deactivate account
            </button>
          )}
        </div>
      )}

      {user && user.role !== 'DOCTOR' && user.status === 'DEACTIVATED' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => action(`/admin/users/${id}/reactivate`, 'Account reactivated.')}
          className="rounded border border-brand-600 px-4 py-2 text-brand-600 disabled:opacity-60"
        >
          Reactivate account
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
