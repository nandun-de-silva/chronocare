// Doctor list (CC-45, UC-39; CC-6 FR-ADM-06). Administrator only (RequireRole, and the
// API checks too). Search by name, email or SLMC number; filter by specialisation, clinic
// and status. Deactivated doctors stay in the list, marked as deactivated.
// Desktop shows a table; on a phone each doctor becomes a card (style guide 5.5).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';

const names = (list) => list.map((x) => x.name).join(', ') || '–';

export default function DoctorsPage() {
  const [options, setOptions] = useState({ specialisations: [], clinics: [] });
  const [search, setSearch] = useState('');
  const [specialisationId, setSpecialisationId] = useState('');
  const [clinicId, setClinicId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/doctors/options')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setOptions)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) params.set('search', search.trim());
    if (specialisationId) params.set('specialisationId', specialisationId);
    if (clinicId) params.set('clinicId', clinicId);
    if (status) params.set('status', status);

    let current = true; // ignore an older answer that arrives after a newer one
    const timer = setTimeout(() => {
      apiFetch(`/admin/doctors?${params}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then((body) => {
          if (current) {
            setData(body);
            setError('');
          }
        })
        .catch(() => current && setError('The doctor list could not be loaded.'));
    }, 250); // wait until the administrator stops typing
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, specialisationId, clinicId, status, page]);

  // A new search or filter starts again at page 1.
  const filter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const first = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const last = data ? Math.min(data.page * data.pageSize, data.total) : 0;
  const select = 'rounded border border-slate-300 px-3 py-2';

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
        <h1 className="text-3xl font-bold">Doctors</h1>
        <Link
          to="/admin/doctors/new"
          className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          Add doctor
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="sr-only" htmlFor="doctor-search">
          Search by name, email or SLMC number
        </label>
        <input
          id="doctor-search"
          type="search"
          placeholder="🔍 Search by name, email or SLMC number"
          value={search}
          onChange={filter(setSearch)}
          className={select}
        />
        <label className="sr-only" htmlFor="specialisation-filter">
          Specialisation
        </label>
        <select
          id="specialisation-filter"
          value={specialisationId}
          onChange={filter(setSpecialisationId)}
          className={select}
        >
          <option value="">Specialisation: All</option>
          {options.specialisations.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="clinic-filter">
          Clinic
        </label>
        <select
          id="clinic-filter"
          value={clinicId}
          onChange={filter(setClinicId)}
          className={select}
        >
          <option value="">Clinic: All</option>
          {options.clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="doctor-status-filter">
          Status
        </label>
        <select
          id="doctor-status-filter"
          value={status}
          onChange={filter(setStatus)}
          className={select}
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
      {!data && !error && <p className="text-slate-500">Loading…</p>}

      {data && data.doctors.length === 0 && (
        <p className="rounded bg-white p-4 text-slate-600 shadow">No doctors match.</p>
      )}

      {data && data.doctors.length > 0 && (
        <>
          {/* Phone: one card per doctor */}
          <ul className="space-y-3 md:hidden">
            {data.doctors.map((d) => (
              <li key={d.id} className="space-y-1 rounded-lg bg-white p-4 text-sm shadow">
                <p className="font-semibold">Dr {d.fullName}</p>
                <p>Specialisation: {d.specialisation.name}</p>
                <p>SLMC: {d.slmcNumber}</p>
                <p>Clinic: {names(d.clinics)}</p>
                <StatusBadge status={d.status} locked={d.locked} />
                <p>
                  <Link
                    to={`/admin/doctors/${d.id}`}
                    className="mt-2 inline-block rounded border border-brand-600 px-4 py-1 text-brand-600 max-md:inline-flex max-md:items-center"
                    aria-label={`Edit Dr ${d.fullName}`}
                  >
                    Edit
                  </Link>{' '}
                  <Link
                    to={`/admin/doctors/${d.id}/schedule`}
                    className="mt-2 inline-block rounded border border-brand-600 px-4 py-1 text-brand-600 max-md:inline-flex max-md:items-center"
                    aria-label={`Schedule of Dr ${d.fullName}`}
                  >
                    Schedule
                  </Link>
                </p>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <table className="hidden w-full rounded-lg bg-white text-left text-sm shadow md:table">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Specialisation</th>
                <th className="p-3">SLMC number</th>
                <th className="p-3">Clinic</th>
                <th className="p-3">Status</th>
                <th className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.doctors.map((d) => (
                <tr key={d.id} className="border-t border-slate-200">
                  <td className="p-3">Dr {d.fullName}</td>
                  <td className="p-3">{d.specialisation.name}</td>
                  <td className="p-3">{d.slmcNumber}</td>
                  <td className="p-3">{names(d.clinics)}</td>
                  <td className="p-3">
                    <StatusBadge status={d.status} locked={d.locked} />
                  </td>
                  <td className="p-3">
                    <Link
                      to={`/admin/doctors/${d.id}`}
                      className="rounded border border-brand-600 px-4 py-1 text-brand-600"
                      aria-label={`Edit Dr ${d.fullName}`}
                    >
                      Edit
                    </Link>{' '}
                    <Link
                      to={`/admin/doctors/${d.id}/schedule`}
                      className="rounded border border-brand-600 px-4 py-1 text-brand-600"
                      aria-label={`Schedule of Dr ${d.fullName}`}
                    >
                      Schedule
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
                className="rounded border border-brand-600 px-4 py-1 text-brand-600 disabled:opacity-40"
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
