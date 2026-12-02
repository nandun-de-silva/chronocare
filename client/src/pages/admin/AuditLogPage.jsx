// Audit log (CC-57, UC-07; wireframe auth/audit-log.png). Administrator only and read-only:
// there are no edit or delete buttons, and the API has no such routes (SEC-LOG-04).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import { actionLabel, recordText } from './audit-labels';
import { LoadingState } from '../../components/ui/PageStates.jsx';

const inputClass = 'rounded border border-slate-300 bg-white px-3 py-2';

export default function AuditLogPage() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) params.set('search', search.trim());
    if (action) params.set('action', action);
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    let current = true; // ignore an older answer that arrives after a newer one
    const timer = setTimeout(() => {
      apiFetch(`/admin/audit-log?${params}`)
        .then(async (res) => {
          if (res.ok) return res.json();
          if (res.status === 400) throw new Error('Check the search and the dates.');
          throw new Error('The audit log could not be loaded.');
        })
        .then((body) => {
          if (current) {
            setData(body);
            setError('');
          }
        })
        .catch((err) => current && setError(err.message));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, action, from, to, page]);

  // Any change of filter goes back to the first page.
  const filter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearch('');
    setAction('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const first = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const last = data ? Math.min(data.page * data.pageSize, data.total) : 0;

  return (
    <section className="space-y-4">
      <p>
        <Link
          to="/admin"
          className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to administration
        </Link>
      </p>
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Audit log</h1>
        <p className="mt-1 text-sm text-slate-600">
          Read only. Entries cannot be edited or deleted.
        </p>
      </div>

      <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <label htmlFor="audit-search" className="block text-sm font-medium">
            Search by user or record ID
          </label>
          <input
            id="audit-search"
            type="search"
            value={search}
            onChange={filter(setSearch)}
            maxLength={100}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label htmlFor="audit-action" className="block text-sm font-medium">
            Action
          </label>
          <select
            id="audit-action"
            value={action}
            onChange={filter(setAction)}
            className={`${inputClass} w-full`}
          >
            <option value="">All</option>
            {(data?.actions || []).map((name) => (
              <option key={name} value={name}>
                {actionLabel(name)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="audit-from" className="block text-sm font-medium">
            From
          </label>
          <input
            id="audit-from"
            type="date"
            value={from}
            onChange={filter(setFrom)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label htmlFor="audit-to" className="block text-sm font-medium">
            To
          </label>
          <input
            id="audit-to"
            type="date"
            value={to}
            onChange={filter(setTo)}
            className={`${inputClass} w-full`}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      {!error && !data && <LoadingState message="Loading…" />}

      {data && data.entries.length === 0 && (
        <div className="bg-white p-4 text-slate-600 rounded-2xl border border-slate-200 shadow-card">
          <p>No entries match these filters.</p>
          <button type="button" onClick={clearFilters} className="mt-2 text-brand-700 underline">
            Clear filters
          </button>
        </div>
      )}

      {data && data.entries.length > 0 && (
        <>
          {/* Phone: one card per entry */}
          <ul className="space-y-3 md:hidden">
            {data.entries.map((e) => (
              <li
                key={e.id}
                className="space-y-1 bg-white p-4 text-sm rounded-2xl border border-slate-200 shadow-card"
              >
                <p className="font-semibold">{formatSlot(e.createdAt)}</p>
                <p>User: {e.user || '–'}</p>
                <p>Action: {actionLabel(e.action)}</p>
                <p>Record: {recordText(e)}</p>
                <p>IP address: {e.ipAddress || '–'}</p>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <table className="hidden w-full bg-white text-left text-sm md:table rounded-2xl shadow-card ring-1 ring-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3">Date and time</th>
                <th className="p-3">User</th>
                <th className="p-3">Action</th>
                <th className="p-3">Record</th>
                <th className="p-3">IP address</th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.id} className="border-t border-slate-200">
                  <td className="p-3">{formatSlot(e.createdAt)}</td>
                  <td className="p-3">{e.user || '–'}</td>
                  <td className="p-3">{actionLabel(e.action)}</td>
                  <td className="p-3">{recordText(e)}</td>
                  <td className="p-3">{e.ipAddress || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-slate-600">
              Showing {first}–{last} of {data.total}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-brand-600 px-4 py-1 text-brand-600 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={last >= data.total}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary rounded-lg px-4 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
