// Support requests for staff (CC-52, UC-24; CC-4 FR-SUP-06, FR-REC-12).
// A receptionist sees their clinics' requests; an administrator sees all, and can show
// only the escalated ones (FR-SUP-13). Filters: status and type.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { useAuth } from '../../auth/auth-context';
import { formatSlot } from '../../utils/format';
import SupportStatusBadge from './SupportStatusBadge';
import { STATUSES, TYPES, typeLabel } from './support-labels';

export default function StaffSupportListPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const type = params.get('type') || '';
  const escalated = params.get('escalated') === 'true';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);

  useEffect(() => {
    let current = true;
    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set('status', status);
    if (type) query.set('type', type);
    if (escalated) query.set('escalated', 'true');
    setState('loading');
    apiFetch(`/support/staff/requests?${query}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => {
        if (!current) return;
        setData(body);
        setState('ready');
      })
      .catch(() => current && setState('error'));
    return () => {
      current = false;
    };
  }, [status, type, escalated, page]);

  function set(field, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(field, value);
    else next.delete(field);
    next.delete('page');
    setParams(next);
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">
        Support requests{data?.open ? ` (${data.open} open)` : ''}
      </h1>
      <p className="text-sm text-slate-600">
        {user?.role === 'ADMIN' ? 'All support requests.' : 'Support requests for your clinics.'}
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block font-medium">Status</span>
          <select
            value={status}
            onChange={(e) => set('status', e.target.value)}
            className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
          >
            <option value="">All statuses</option>
            {Object.entries(STATUSES).map(([value, s]) => (
              <option key={value} value={value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block font-medium">Type</span>
          <select
            value={type}
            onChange={(e) => set('type', e.target.value)}
            className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
          >
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        {user?.role === 'ADMIN' && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={escalated}
              onChange={(e) => set('escalated', e.target.checked ? 'true' : '')}
            />
            Escalated only
          </label>
        )}
      </div>

      {state === 'loading' && (
        <p role="status" className="text-slate-700">
          Loading support requests…
        </p>
      )}
      {state === 'error' && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ The support requests could not be loaded. Check your connection and try again.
        </p>
      )}
      {state === 'ready' && data.items.length === 0 && (
        <p className="text-slate-600">No support requests match.</p>
      )}
      {state === 'ready' && data.items.length > 0 && (
        <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3 py-2">Reference</th>
                <th className="px-3 py-2">Patient</th>
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Clinic</th>
                <th className="px-3 py-2">Last change</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id} className="border-t border-slate-200">
                  <td className="px-3 py-2">
                    <Link to={`/staff/support/${r.id}`} className="text-brand-700 underline">
                      {r.reference}
                    </Link>
                    {r.escalated && (
                      <span className="ml-2 px-2 text-xs text-red-800 rounded-lg border border-red-200 bg-red-50">
                        Escalated
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">{r.patientName}</td>
                  <td className="px-3 py-2">{r.subject}</td>
                  <td className="px-3 py-2">{typeLabel(r.type)}</td>
                  <td className="px-3 py-2">{r.clinic || 'No clinic'}</td>
                  <td className="px-3 py-2">{formatSlot(r.updatedAt)}</td>
                  <td className="px-3 py-2">
                    <SupportStatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setParams({ ...Object.fromEntries(params), page: String(page - 1) })}
            className="rounded border border-slate-300 px-3 py-2 disabled:opacity-50"
          >
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setParams({ ...Object.fromEntries(params), page: String(page + 1) })}
            className="rounded border border-slate-300 px-3 py-2 disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
