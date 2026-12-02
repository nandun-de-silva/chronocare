// Account closure requests (CC-93, UC-49 step 5). Administrator only.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';

export default function ClosureRequestsPage() {
  const [requests, setRequests] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiFetch('/admin/closure-requests')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setRequests)
      .catch(() => setError('The closure requests could not be loaded.'));
  }, []);

  useEffect(load, [load]);

  async function close(user) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch(`/admin/users/${user.id}/close`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setMessage(`${user.fullName}'s account has been closed.`);
        setConfirming(null);
        load();
      } else {
        const refs = data.error?.fields?.appointments;
        setError(
          refs?.length
            ? `${data.error.message} Appointments: ${refs.join(', ')}.`
            : data.error?.message || 'The account could not be closed.',
        );
      }
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <Link
        to="/admin"
        className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← Back to administration
      </Link>
      <h1 className="text-2xl font-bold">Account closure requests</h1>
      <p className="text-sm text-slate-600">
        Closing an account erases the patient&apos;s personal data. It cannot be undone.
      </p>
      {message && (
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      {!requests && !error && <p className="text-slate-500">Loading…</p>}
      {requests && requests.length === 0 && (
        <p className="bg-white p-4 text-slate-600 rounded-xl border border-slate-200 shadow-sm">
          No open requests.
        </p>
      )}

      <ul className="space-y-3">
        {(requests || []).map((r) => (
          <li
            key={r.id}
            className="space-y-2 bg-white p-4 text-sm rounded-xl border border-slate-200 shadow-sm"
          >
            <p className="font-semibold">{r.fullName}</p>
            <p>Email: {r.email}</p>
            <p>Requested: {formatSlot(r.requestedAt)}</p>
            <p>Upcoming appointments: {r.upcomingAppointments}</p>
            {confirming === r.id ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>Erase this patient&apos;s personal data now?</span>
                <button
                  type="button"
                  onClick={() => setConfirming(null)}
                  className="btn-secondary rounded-lg px-3 py-1"
                >
                  Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => close(r)}
                  className="rounded bg-red-700 px-3 py-1 font-medium text-white disabled:opacity-50"
                >
                  Close account
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(r.id)}
                className="rounded border border-red-700 px-3 py-1 font-medium text-red-700"
              >
                Close account
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
