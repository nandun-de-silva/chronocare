// Service list (CC-46, UC-41; CC-6 FR-ADM-11). Administrator only (RequireRole, and the
// API checks too). Shows every service, filtered by status, with its specialisation,
// usual length and the clinics where it is offered.
// Desktop shows a table; on a phone each service becomes a card (style guide 5.5).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';

const names = (list) => list.map((x) => x.name).join(', ') || '–';

export default function ServicesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [services, setServices] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);

    let current = true; // ignore an older answer that arrives after a newer one
    const timer = setTimeout(() => {
      apiFetch(`/admin/services?${params}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((body) => {
          if (current) {
            setServices(body);
            setError('');
          }
        })
        .catch(() => current && setError('The service list could not be loaded.'));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, status]);

  return (
    <section className="space-y-4">
      <p>
        <Link
          to="/admin"
          className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to administration
        </Link>
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Healthcare services</h1>
        <Link
          to="/admin/services/new"
          className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          Add service
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
        <label className="sr-only" htmlFor="service-search">
          Search by name
        </label>
        <input
          id="service-search"
          type="search"
          placeholder="🔍 Search by name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="rounded border border-slate-300 px-3 py-2"
        />
        <label className="sr-only" htmlFor="service-status-filter">
          Status
        </label>
        <select
          id="service-status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded border border-slate-300 px-3 py-2"
        >
          <option value="">Status: All</option>
          <option value="ACTIVE">Active</option>
          <option value="DEACTIVATED">Deactivated</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {!services && !error && <p className="text-slate-500">Loading…</p>}
      {services && services.length === 0 && (
        <p className="rounded bg-white p-4 text-slate-600 shadow">No services match.</p>
      )}

      {services && services.length > 0 && (
        <>
          <ul className="space-y-3 md:hidden">
            {services.map((s) => (
              <li key={s.id} className="space-y-1 rounded-lg bg-white p-4 text-sm shadow">
                <p className="font-semibold">{s.name}</p>
                <p>Specialisation: {s.specialisation.name}</p>
                <p>Usual length: {s.usualDuration} minutes</p>
                <p>Offered at: {names(s.clinics)}</p>
                <StatusBadge status={s.status} />
                <p>
                  <Link
                    to={`/admin/services/${s.id}`}
                    className="mt-2 inline-block rounded border border-brand-600 px-4 py-1 text-brand-600 max-md:inline-flex max-md:items-center"
                    aria-label={`Edit ${s.name}`}
                  >
                    Edit
                  </Link>
                </p>
              </li>
            ))}
          </ul>

          <table className="hidden w-full rounded-lg bg-white text-left text-sm shadow md:table">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3">Service</th>
                <th className="p-3">Specialisation</th>
                <th className="p-3">Usual length</th>
                <th className="p-3">Offered at</th>
                <th className="p-3">Status</th>
                <th className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className="border-t border-slate-200">
                  <td className="p-3">{s.name}</td>
                  <td className="p-3">{s.specialisation.name}</td>
                  <td className="p-3">{s.usualDuration} min</td>
                  <td className="p-3">{names(s.clinics)}</td>
                  <td className="p-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="p-3">
                    <Link
                      to={`/admin/services/${s.id}`}
                      className="rounded border border-brand-600 px-4 py-1 text-brand-600"
                      aria-label={`Edit ${s.name}`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-slate-600">{services.length} service(s)</p>
        </>
      )}
    </section>
  );
}
