// User accounts list (CC-40, UC-06). Wireframe: CC-74 user-accounts.png.
// Administrator only (the route is wrapped in RequireRole, and the API checks too).
// Desktop shows a table; on a phone each user becomes a card (style guide 5.5).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';
import { ROLE_NAMES, STATUS } from './user-labels';
import { EmptyState, LoadingState } from '../../components/ui/PageStates.jsx';

const clinicText = (user) => user.clinics.map((c) => c.name).join(', ') || '–';

// Lets a long email wrap at the "@" first, so the table stays inside the page at 768 px.
const breakableEmail = (email) => {
  const at = email.lastIndexOf('@');
  if (at <= 0) return email;
  return (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  );
};

export default function UserAccountsPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) params.set('search', search.trim());
    if (role) params.set('role', role);
    if (status) params.set('status', status);

    let current = true; // ignore an older answer that arrives after a newer one
    const timer = setTimeout(() => {
      apiFetch(`/admin/users?${params}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((body) => {
          if (current) {
            setData(body);
            setError('');
          }
        })
        .catch(() => current && setError('The user list could not be loaded.'));
    }, 250); // wait until the administrator stops typing
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, role, status, page]);

  // A new search or filter starts again at page 1.
  const filter = (setter) => (event) => {
    setter(event.target.value);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">User accounts</h1>
        <Link to="/admin/users/new" className="btn-primary rounded-lg px-4 py-2">
          Add staff account
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <label className="sr-only" htmlFor="user-search">
          Search by name or email
        </label>
        <input
          id="user-search"
          type="search"
          placeholder="🔍 Search by name or email"
          value={search}
          onChange={filter(setSearch)}
          className="cc-input rounded-lg px-3 py-2 w-auto"
        />
        <label className="sr-only" htmlFor="role-filter">
          Role
        </label>
        <select
          id="role-filter"
          value={role}
          onChange={filter(setRole)}
          className="cc-input rounded-lg px-3 py-2 w-auto"
        >
          <option value="">Role: All</option>
          {Object.entries(ROLE_NAMES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="status-filter">
          Status
        </label>
        <select
          id="status-filter"
          value={status}
          onChange={filter(setStatus)}
          className="cc-input rounded-lg px-3 py-2 w-auto"
        >
          <option value="">Status: All</option>
          {Object.entries(STATUS).map(([code, s]) => (
            <option key={code} value={code}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {!data && !error && <LoadingState message="Loading…" />}

      {data && data.users.length === 0 && <EmptyState message="No accounts match." />}

      {data && data.users.length > 0 && (
        <>
          {/* Phone: one card per user */}
          <ul className="space-y-3 md:hidden">
            {data.users.map((u) => (
              <li
                key={u.id}
                className="space-y-1 bg-white p-4 text-sm rounded-2xl border border-slate-200 shadow-card"
              >
                <p className="font-semibold">{u.fullName}</p>
                <p>Email: {u.email}</p>
                <p>Role: {ROLE_NAMES[u.role]}</p>
                <p>Clinic: {clinicText(u)}</p>
                <StatusBadge status={u.status} locked={u.locked} />
                <p>
                  <Link
                    to={`/admin/users/${u.id}`}
                    className="btn-secondary rounded-lg mt-2 inline-block px-4 py-1 max-md:inline-flex max-md:items-center"
                    aria-label={`Edit ${u.fullName}`}
                  >
                    Edit
                  </Link>
                </p>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <table className="hidden w-full bg-white text-left text-sm md:table rounded-2xl shadow-card ring-1 ring-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Clinic</th>
                <th className="p-3">Status</th>
                <th className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id} className="border-t border-slate-200">
                  <td className="p-3">{u.fullName}</td>
                  <td className="p-3 wrap-break-word">{breakableEmail(u.email)}</td>
                  <td className="p-3">{ROLE_NAMES[u.role]}</td>
                  <td className="p-3">{clinicText(u)}</td>
                  <td className="p-3">
                    <StatusBadge status={u.status} locked={u.locked} />
                  </td>
                  <td className="p-3">
                    <Link
                      to={`/admin/users/${u.id}`}
                      className="btn-secondary rounded-lg px-4 py-1"
                      aria-label={`Edit ${u.fullName}`}
                    >
                      Edit
                    </Link>
                  </td>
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
