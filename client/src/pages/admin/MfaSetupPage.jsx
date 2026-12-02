// Administrator sign-in code set-up (CC-91, CC-30 4.8). Administrator only.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { LoadingState } from '../../components/ui/PageStates.jsx';

const inputClass = 'mt-1 w-full max-w-xs rounded border border-slate-300 bg-white px-3 py-2';
const primary =
  'rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60';

const firstError = (data, fallback) =>
  (data.error?.fields && Object.values(data.error.fields)[0]?.[0]) ||
  data.error?.message ||
  fallback;

export default function MfaSetupPage() {
  const [state, setState] = useState(null);
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    apiFetch('/auth/mfa/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body) => current && setState(body))
      .catch(() => current && setError('The sign-in settings could not be loaded.'));
    return () => {
      current = false;
    };
  }, []);

  async function call(path, body, onOk) {
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch(path, { method: 'POST', body });
      const data = res.status === 204 ? {} : await res.json();
      if (res.ok) onOk(data);
      else setError(firstError(data, 'That did not work. Please try again.'));
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const start = () => call('/auth/mfa/setup', {}, setSetup);
  const confirm = (event) => {
    event.preventDefault();
    call('/auth/mfa/setup/confirm', { code: code.trim() }, (data) => {
      setRecoveryCodes(data.recoveryCodes);
      setSetup(null);
      setCode('');
      setState({ enabled: true, recoveryCodesLeft: data.recoveryCodes.length });
    });
  };
  const reset = (event) => {
    event.preventDefault();
    call('/auth/mfa/reset', { password }, () => {
      setPassword('');
      setRecoveryCodes(null);
      setState({ enabled: false, recoveryCodesLeft: 0 });
    });
  };

  return (
    <section className="max-w-2xl space-y-4">
      <Link
        to="/admin"
        className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to administration
      </Link>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Sign-in security</h1>
      {error && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      {!state && !error && <LoadingState message="Loading…" />}

      {recoveryCodes && (
        <div className="border-amber-400 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <h2 className="font-semibold">Save your recovery codes now</h2>
          <p className="mt-1 text-sm text-slate-600">
            They are shown only once. Each code works once if you lose your phone.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm">
            {recoveryCodes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {state && !state.enabled && !setup && (
        <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <p>Two-step sign-in is off. Use a free authenticator app on your phone to turn it on.</p>
          <button type="button" onClick={start} disabled={busy} className={primary}>
            Set up authenticator app
          </button>
        </div>
      )}

      {setup && (
        <form
          onSubmit={confirm}
          className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
        >
          <p>1. Scan this QR code with your authenticator app.</p>
          <img
            src={setup.qrCode}
            alt="QR code for your authenticator app"
            width="240"
            height="240"
          />
          <p className="text-sm text-slate-600">
            Cannot scan it? Enter this key: <code className="break-all">{setup.secret}</code>
          </p>
          <div>
            <label htmlFor="setup-code" className="block font-normal">
              2. Enter the 6-digit code from the app
            </label>
            <input
              id="setup-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              className={inputClass}
            />
          </div>
          <button type="submit" disabled={busy} className={primary}>
            Turn on
          </button>
        </form>
      )}

      {state?.enabled && (
        <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <p>
            Two-step sign-in is <strong>on</strong>. Recovery codes left: {state.recoveryCodesLeft}.
          </p>
          <form onSubmit={reset} className="space-y-2">
            <h2 className="font-semibold">Lost your phone or low on recovery codes?</h2>
            <label htmlFor="reset-password" className="block text-sm font-medium">
              Confirm your password to remove this set-up
            </label>
            <input
              id="reset-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              className={inputClass}
            />
            <div>
              <button
                type="submit"
                disabled={busy}
                className="rounded border border-red-700 px-4 py-2 font-medium text-red-700 disabled:opacity-60"
              >
                Remove set-up
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
