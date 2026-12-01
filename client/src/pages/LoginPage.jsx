// Log in screen (CC-33, UC-03). Wireframe: CC-74 log-in.png.
// The API answers every failure with the same message, so this page never says
// whether the email exists or the account is locked (SEC-PW-04).
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import MfaCodeForm from '../components/MfaCodeForm.jsx';

// Where each role lands after logging in (FR-LOG-04): the patient dashboard (CC-51),
// the doctor dashboard (CC-106), the reception day view (CC-54) and the admin page.
// A saved return page (from) still wins. An administrator with MFA gets here only after
// the code step (CC-91).
const DASHBOARD = {
  PATIENT: '/dashboard',
  DOCTOR: '/doctor',
  RECEPTIONIST: '/reception',
  ADMIN: '/admin',
};

export default function LoginPage() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();

  // sessionEnded: set by AuthProvider when the server ended the session (CC-74 UC-04 2a).
  // from: the protected page the user tried to open (RequireRole), to return to it.
  // passwordChanged: set by the reset page after a new password was saved (CC-39).
  // accountReady: set by the setup page after a new user chose their password (CC-40).
  // returnState: preserves booking information when a patient is redirected here.
  // endedUserId: whose session ended; only that user goes back to `from` (FR-LOG-04).
  const { sessionEnded, from, passwordChanged, accountReady, returnState, endedUserId } =
    useLocation().state || {};

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [mfaStep, setMfaStep] = useState(false); // CC-91: password was right, code is next

  function update(event) {
    setForm((f) => ({ ...f, [event.target.name]: event.target.value }));
  }

  // The one navigation after login, for the password step or the code step.
  async function finishLogin(data) {
    const me = await refresh();
    const sameUser = !endedUserId || me?.id === endedUserId;

    // Go back to the page the user wanted, but only to a page inside this app.
    const safeFrom =
      sameUser &&
      typeof from === 'string' &&
      from.startsWith('/') &&
      !from.startsWith('//') &&
      !from.startsWith('/login')
        ? from
        : null;

    // Restore the booking information when returning to the booking summary.
    navigate(safeFrom || DASHBOARD[data.role] || '/', {
      replace: true,
      state: (sameUser && returnState) || null,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');

    try {
      const res = await apiFetch('/auth/login', { method: 'POST', body: form });
      const data = await res.json();

      if (res.ok) {
        if (data.mfaRequired) {
          setForm({ email: '', password: '' }); // not kept while the code is entered
          setMfaStep(true);
          return;
        }
        await finishLogin(data);
        return;
      }

      setForm((f) => ({ ...f, password: '' }));

      setError(
        res.status === 429
          ? 'Too many attempts. Please wait a few minutes and try again.'
          : data.error?.message || 'Something went wrong. Please try again.',
      );
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  if (mfaStep && !user) {
    return (
      <MfaCodeForm
        onSuccess={finishLogin}
        onRestart={(message) => {
          setMfaStep(false);
          setError(message);
        }}
      />
    );
  }

  if (user) {
    return (
      <section className="mx-auto max-w-md space-y-3 rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">You are logged in</h1>
        <p className="text-slate-600">Logged in as {user.fullName}.</p>
        <button
          type="button"
          onClick={logout}
          className="rounded border border-brand-600 px-4 py-2 text-brand-600"
        >
          Log out
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">Log in</h1>

      <p className="mt-1 text-sm text-slate-600">
        New to ChronoCare?{' '}
        <Link to="/register" className="text-brand-600 underline">
          Create an account
        </Link>
      </p>

      {accountReady && !error && (
        <p
          role="status"
          className="mt-4 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ Your account is ready. Log in with your new password.
        </p>
      )}

      {passwordChanged && !error && (
        <p
          role="status"
          className="mt-4 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ Password changed. Log in with your new password.
        </p>
      )}

      {sessionEnded && !error && (
        <p
          role="status"
          className="mt-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          Your session has ended. Please log in again.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={form.email}
            onChange={update}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>

          <div className="mt-1 flex gap-2">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={update}
              className="w-full rounded border border-slate-300 px-3 py-2"
            />

            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="rounded border border-brand-600 px-3 text-sm text-brand-600"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <p className="mt-1 text-right text-sm">
            <Link
              to="/forgot-password"
              className="text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
            >
              Forgot password?
            </Link>
          </p>
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full rounded bg-brand-600 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {sending ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </section>
  );
}
