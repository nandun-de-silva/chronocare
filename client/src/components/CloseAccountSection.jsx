// Request account closure (CC-93, UC-49; wireframe auth/close-account.png).
// Built as a section, so Hirunie's profile page (CC-50) can include it.
import { useEffect, useState } from 'react';

import { apiFetch } from '../api/client';

export default function CloseAccountSection() {
  const [requestedAt, setRequestedAt] = useState(null);
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let current = true;
    apiFetch('/users/me/close-account')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body) => current && setRequestedAt(body.requestedAt))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  async function send() {
    setSending(true);
    setError('');
    try {
      const res = await apiFetch('/users/me/close-account', {
        method: 'POST',
        body: { confirm: true },
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        setRequestedAt(new Date().toISOString());
        setOpen(false);
      } else {
        setError(data.error?.message || 'Your request could not be sent. Please try again.');
      }
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="space-y-3 border-red-700 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
      <h2 className="text-lg font-semibold">Close account</h2>
      <p className="text-sm text-slate-700">
        You can ask us to close your account. Your personal data will then be erased. Appointment
        records the clinic must keep are kept only for the agreed time and then erased.
      </p>
      {message && (
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {requestedAt && !message && (
        <p className="text-sm text-slate-700">
          Your request has been sent. We will email you when your account is closed.
        </p>
      )}
      {!requestedAt && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800"
        >
          Request account closure
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-title"
          className="space-y-3 rounded-lg border border-slate-300 p-4 shadow"
        >
          <h3 id="close-title" className="font-semibold">
            Request account closure?
          </h3>
          <p className="text-sm">
            An administrator will close your account and erase your personal data. You will be
            logged out and will not be able to log in again. We will email you when it is done.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={understood}
              onChange={(event) => setUnderstood(event.target.checked)}
              className="mt-1"
            />
            I understand that my personal data will be erased.
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              ⚠ {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setUnderstood(false);
                setError('');
              }}
              className="btn-secondary rounded-lg px-4 py-2"
            >
              Keep my account
            </button>
            <button
              type="button"
              disabled={!understood || sending}
              onClick={send}
              className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {sending ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
