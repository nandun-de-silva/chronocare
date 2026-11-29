// My support requests (CC-44, CC-4 FR-SUP-04 and 05). Patients see only their own.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import SupportStatusBadge from './SupportStatusBadge';
import { STATUSES, typeLabel } from './support-labels';

const FILTERS = [['', 'All'], ...Object.entries(STATUSES).map(([k, s]) => [k, s.label])];

export default function SupportRequestsPage() {
  const [requests, setRequests] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    apiFetch('/support/requests')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body) => current && setRequests(body.data))
      .catch(() => current && setError('Your support requests could not be loaded.'));
    return () => {
      current = false;
    };
  }, []);

  const shown = (requests || []).filter((r) => !filter || r.status === filter);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">My support requests</h1>
        <Link
          to="/support/new"
          className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          New request
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === value ? 'border-brand-600 bg-white font-semibold' : 'border-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          ⚠ {error}
        </p>
      )}
      {!error && requests === null && <p className="text-slate-500">Loading…</p>}
      {requests && shown.length === 0 && (
        <p className="text-slate-600">
          {requests.length === 0 ? 'You have no support requests yet.' : 'No requests here.'}
        </p>
      )}

      <ul className="space-y-2">
        {shown.map((r) => (
          <li key={r.id}>
            <Link
              to={`/support/${r.id}`}
              className="block rounded-lg border border-slate-300 bg-white p-3 hover:border-brand-600"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">{r.reference}</span>
                <SupportStatusBadge status={r.status} />
              </span>
              <span className="mt-1 block text-sm text-slate-600">
                {typeLabel(r.type)} · {r.subject}
              </span>
              <span className="block text-sm text-slate-600">Sent {formatSlot(r.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
