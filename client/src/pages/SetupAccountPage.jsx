// Set up your account (CC-40, UC-48). Wireframe: CC-74 set-up-account.png.
// The link is /setup-account#token=... (token after "#", removed from the address bar at
// once, as on the verify and reset pages). The page shows the name, role and email read
// only, so the new user can check them, then lets them choose their own password.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { ROLE_NAMES } from './admin/user-labels';
import { LoadingState } from '../components/ui/PageStates.jsx';

function tokenFromLink() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.get('token') || '';
}

export default function SetupAccountPage() {
  const navigate = useNavigate();
  const [token] = useState(tokenFromLink);
  const [details, setDetails] = useState(null);
  const [state, setState] = useState(token ? 'loading' : 'invalid'); // loading | ready | invalid
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (!token) return;
    apiFetch('/auth/setup-account/details', { method: 'POST', body: { token } })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((d) => {
        setDetails(d);
        setState('ready');
      })
      .catch(() => setState('invalid'));
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await apiFetch('/auth/setup-account', {
        method: 'POST',
        body: { token, password },
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/login', { replace: true, state: { accountReady: true } });
        return;
      }
      if (data.error?.code === 'LINK_INVALID') {
        setState('invalid');
        return;
      }
      setError(
        res.status === 429
          ? 'Too many attempts. Please wait a few minutes and try again.'
          : data.error?.fields?.password?.[0] ||
              data.error?.message ||
              'Something went wrong. Please try again.',
      );
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  if (state === 'invalid') {
    return (
      <section className="mx-auto max-w-md space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          This link is no longer valid
        </h1>
        <p role="alert" className="text-slate-700">
          The link has already been used, has expired (links work for 72 hours) or is not complete.
          Ask your administrator to send you a new setup link.
        </p>
        <Link to="/login" className="text-brand-700 underline">
          Go to log in
        </Link>
      </section>
    );
  }

  if (state === 'loading') {
    return <LoadingState message="Checking your link…" className="mx-auto" />;
  }

  return (
    <section className="mx-auto max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Set up your account</h1>
      <p className="mt-2 text-sm text-slate-700">
        Welcome, {details.fullName}. An administrator created a{' '}
        <strong>{ROLE_NAMES[details.role]}</strong> account for {details.email}. Choose a password
        to finish.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Choose a password (required)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby="password-hint"
              className="cc-input rounded-lg px-3 py-2"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="btn-secondary rounded-lg px-3 text-sm"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <p id="password-hint" className="mt-1 text-xs text-slate-600">
            At least 15 characters. A short sentence is easy to remember, e.g. &quot;blue tea at
            four o&apos;clock&quot;.
          </p>
        </div>

        <button type="submit" disabled={sending} className="btn-primary rounded-lg w-full py-2">
          {sending ? 'Saving…' : 'Save password'}
        </button>
      </form>

      <p className="mt-4 text-xs text-slate-600">
        This link works once and expires in 72 hours. If it has expired, ask your administrator to
        send a new one.
      </p>
    </section>
  );
}
