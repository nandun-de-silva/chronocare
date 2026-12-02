// Second login step for administrators (CC-91, CC-30 4.8).
import { useState } from 'react';

import { apiFetch } from '../api/client';

export default function MfaCodeForm({ onSuccess, onRestart }) {
  const [useRecovery, setUseRecovery] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    const body = useRecovery ? { recoveryCode: value.trim() } : { code: value.trim() };
    try {
      const res = await apiFetch('/auth/mfa/verify', { method: 'POST', body });
      const data = await res.json();
      if (res.ok) {
        await onSuccess(data);
        return;
      }
      setValue('');
      if (data.error?.code === 'MFA_CHALLENGE_INVALID') {
        onRestart(data.error.message);
        return;
      }
      const field = data.error?.fields && Object.values(data.error.fields)[0]?.[0];
      setError(
        res.status === 429
          ? 'Too many attempts. Please wait a few minutes and try again.'
          : field || data.error?.message || 'Something went wrong. Please try again.',
      );
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Enter your sign-in code</h1>
      <p className="mt-1 text-sm text-slate-600">
        {useRecovery
          ? 'Enter one of your recovery codes. Each code works once.'
          : 'Open your authenticator app and enter the 6-digit code for ChronoCare.'}
      </p>
      {error && (
        <p
          role="alert"
          className="mt-3 px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="mfa-code" className="block text-sm font-medium">
            {useRecovery ? 'Recovery code' : '6-digit code'}
          </label>
          <input
            id="mfa-code"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="one-time-code"
            inputMode={useRecovery ? 'text' : 'numeric'}
            maxLength={useRecovery ? 19 : 6}
            autoFocus
            required
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="btn-primary rounded-lg w-full px-4 py-2"
        >
          {sending ? 'Checking…' : 'Continue'}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setUseRecovery((v) => !v);
          setValue('');
          setError('');
        }}
        className="mt-3 text-sm text-brand-700 underline"
      >
        {useRecovery ? 'Use my authenticator app' : 'Use a recovery code'}
      </button>
    </section>
  );
}
