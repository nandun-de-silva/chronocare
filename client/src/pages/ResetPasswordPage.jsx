// Choose a new password screen (CC-39, UC-05 step 2). Wireframe: CC-74 new-password.png.
// The link is /reset-password#token=... As on the verify email page (CC-38), the token is
// after "#", so it never reaches a server log; the page removes it from the address bar
// at once and sends it only in the body of POST /api/auth/reset-password.
//
// Not built from the wireframe: "For n•••@example.com". Showing it would need an API call
// that reveals whose link it is before the password is chosen, so it is left out.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';

function tokenFromLink() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.get('token') || '';
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token] = useState(tokenFromLink); // read once, before the address bar is cleaned
  const [invalid, setInvalid] = useState(!token);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
      });
      const data = await res.json();
      if (res.ok) {
        // replace: Back does not return to this form. The login page shows the green note.
        navigate('/login', { replace: true, state: { passwordChanged: true } });
        return;
      }
      if (data.error?.code === 'LINK_INVALID') {
        setInvalid(true);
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

  if (invalid) {
    return (
      <section className="mx-auto max-w-md space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          This link is no longer valid
        </h1>
        <p role="alert" className="text-slate-700">
          The link has already been used, has expired (links work for 30 minutes) or is not
          complete.
        </p>
        <Link to="/forgot-password" className="btn-primary rounded-lg px-4 py-2">
          Send me a new link
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Choose a new password</h1>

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
            New password (required)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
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

        <p className="rounded border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
          ℹ Saving will log you out on all devices.
        </p>

        <button type="submit" disabled={sending} className="btn-primary rounded-lg w-full py-2">
          {sending ? 'Saving…' : 'Save new password'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="text-brand-700 underline">
          Back to log in
        </Link>
      </p>
    </section>
  );
}
