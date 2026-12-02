// Administrator page (CC-34): the first page only an Administrator can open.
// It links to the admin features: user accounts (CC-40), doctors and the specialisation
// and consultation-type lists (CC-45), healthcare services (CC-46) and the audit log
// (CC-57) and reports (CC-56).
// It shows GET /api/admin/system-status, which the API also limits to ADMIN.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';

export default function AdminPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/system-status')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setStatus)
      .catch(() => setError('The system status could not be loaded.'));
  }, []);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Administration</h1>
        <p className="mt-2 text-slate-600">Only administrators can open this page.</p>
      </div>

      <nav aria-label="Administration" className="flex flex-wrap gap-2">
        <Link
          to="/admin/users"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          User accounts
        </Link>
        <Link
          to="/admin/security"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Sign-in security
        </Link>
        <Link
          to="/admin/doctors"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Doctors
        </Link>
        <Link
          to="/admin/closure-requests"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Account closure requests
        </Link>
        <Link
          to="/admin/services"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Healthcare services
        </Link>
        <Link
          to="/admin/clinics"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Clinics
        </Link>
        <Link
          to="/admin/lists"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Specialisations and consultation types
        </Link>
        <Link
          to="/admin/audit-log"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Audit log
        </Link>
        <Link
          to="/admin/reports"
          className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
        >
          Reports
        </Link>
      </nav>

      <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm" aria-live="polite">
        <h2 className="font-semibold">System status</h2>
        {error && <p className="mt-1 text-red-700">{error}</p>}
        {!error && !status && <p className="mt-1 text-slate-500">Loading…</p>}
        {status && (
          <ul className="mt-1 space-y-1">
            <li>
              Audit-log write failures since the API started: {status.auditFailures}
              {status.auditFailures > 0 && ' (check the server log for AUDIT_WRITE_FAILED)'}
            </li>
            <li>API running for: {Math.round(status.uptimeSeconds / 60)} minutes</li>
          </ul>
        )}
      </div>
    </section>
  );
}
