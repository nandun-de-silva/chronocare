// Clinic list (CC-55, UC-42; CC-6 FR-ADM-14). Administrator only (RequireRole, and the
// API checks too). Shows every clinic, filtered by status, with its city, contact details
// and number of active doctors.
// Desktop shows a table; on a phone each clinic becomes a card (style guide 5.5).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';

export default function ClinicsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [clinics, setClinics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);

    let current = true; // ignore an older answer that arrives after a newer one
    const timer = setTimeout(() => {
      apiFetch(`/admin/clinics?${params}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((body) => {
          if (current) {
            setClinics(body);
            setError('');
          }
        })
        .catch(() => current && setError('The clinic list could not be loaded.'));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, status]);

  return (
    <section className="space-y-4">
      <p>
        <Link to="/admin" className="text-sm text-brand-700 underline">
          ← Back to administration
        </Link>
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Clinics</h1>
        <Link to="/admin/clinics/new" className="btn-primary rounded-lg px-4 py-2">
          Add clinic
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
        <label className="sr-only" htmlFor="clinic-search">
          Search by name or city
        </label>
        <input
          id="clinic-search"
          type="search"
          placeholder="🔍 Search by name or city"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="cc-input rounded-lg px-3 py-2 w-auto"
        />
        <label className="sr-only" htmlFor="clinic-status-filter">
          Status
        </label>
        <select
          id="clinic-status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="cc-input rounded-lg px-3 py-2 w-auto"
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
      {!clinics && !error && <p className="text-slate-500">Loading…</p>}
      {clinics && clinics.length === 0 && (
        <p className="bg-white p-4 text-slate-600 rounded-xl border border-slate-200 shadow-sm">
          No clinics match.
        </p>
      )}

      {clinics && clinics.length > 0 && (
        <>
          <ul className="space-y-3 md:hidden">
            {clinics.map((c) => (
              <li
                key={c.id}
                className="space-y-1 bg-white p-4 text-sm rounded-xl border border-slate-200 shadow-sm"
              >
                <p className="font-semibold">{c.name}</p>
                <p>City: {c.city}</p>
                <p>Phone: {c.phoneNumber}</p>
                <p>Active doctors: {c.doctorCount}</p>
                <StatusBadge status={c.status} />
                <p>
                  <Link
                    to={`/admin/clinics/${c.id}`}
                    className="btn-secondary rounded-lg mt-2 inline-block px-4 py-1"
                    aria-label={`Edit ${c.name}`}
                  >
                    Edit
                  </Link>
                </p>
              </li>
            ))}
          </ul>

          <table className="hidden w-full bg-white text-left text-sm md:table rounded-xl border border-slate-200 shadow-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3">Clinic</th>
                <th className="p-3">City</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Email</th>
                <th className="p-3">Active doctors</th>
                <th className="p-3">Status</th>
                <th className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {clinics.map((c) => (
                <tr key={c.id} className="border-t border-slate-200">
                  <td className="p-3">{c.name}</td>
                  <td className="p-3">{c.city}</td>
                  <td className="p-3">{c.phoneNumber}</td>
                  <td className="p-3 break-all">{c.email}</td>
                  <td className="p-3">{c.doctorCount}</td>
                  <td className="p-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="p-3">
                    <Link
                      to={`/admin/clinics/${c.id}`}
                      className="btn-secondary rounded-lg px-4 py-1"
                      aria-label={`Edit ${c.name}`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-slate-600">{clinics.length} clinic(s)</p>
        </>
      )}
    </section>
  );
}
