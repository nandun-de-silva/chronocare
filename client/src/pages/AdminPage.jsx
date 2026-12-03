// Administrator page (CC-34): the first page only an Administrator can open.
// It links to the admin features: user accounts (CC-40), doctors and the specialisation
// and consultation-type lists (CC-45), healthcare services (CC-46) and the audit log
// (CC-57) and reports (CC-56).
// It shows GET /api/admin/system-status, which the API also limits to ADMIN.
// CC-120: a welcome line and the key numbers as cards. The open support requests count reads
// GET /api/support/staff/requests?status=OPEN (read only, the same list the Support page shows).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { DashboardHero, StatCards } from '../components/ui/Dashboard.jsx';
import { LoadingState } from '../components/ui/PageStates.jsx';
import {
  BuildingIcon,
  ChartIcon,
  ClipboardIcon,
  DoorIcon,
  HeartIcon,
  ListIcon,
  ShieldIcon,
  StethoscopeIcon,
  UsersIcon,
} from '../components/ui/Icons.jsx';

const LINKS = [
  ['/admin/users', UsersIcon, 'User accounts', 'Create, edit and deactivate accounts'],
  ['/admin/security', ShieldIcon, 'Sign-in security', 'Two-step sign-in for your account'],
  ['/admin/doctors', StethoscopeIcon, 'Doctors', 'Profiles, services and schedules'],
  [
    '/admin/closure-requests',
    DoorIcon,
    'Account closure requests',
    'Patients asking to close an account',
  ],
  ['/admin/services', HeartIcon, 'Healthcare services', 'Services, fees and durations'],
  ['/admin/clinics', BuildingIcon, 'Clinics', 'Addresses, phone numbers and opening hours'],
  [
    '/admin/lists',
    ListIcon,
    'Specialisations and consultation types',
    'The lists used across the site',
  ],
  ['/admin/audit-log', ClipboardIcon, 'Audit log', 'Who did what, and when'],
  ['/admin/reports', ChartIcon, 'Reports', 'Appointments and trends'],
];

export default function AdminPage() {
  const user = useAuth()?.user;
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [openSupport, setOpenSupport] = useState(null); // null = loading or not available

  useEffect(() => {
    apiFetch('/admin/system-status')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setStatus)
      .catch(() => setError('The system status could not be loaded.'));
    apiFetch('/support/staff/requests?status=OPEN&page=1')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body) => setOpenSupport(Number.isInteger(body?.open) ? body.open : null))
      .catch(() => setOpenSupport(null));
  }, []);

  const cards = [
    {
      label: 'Open support requests',
      value: openSupport ?? '–',
      extra: (
        <Link to="/staff/support?status=OPEN" className="text-brand-700 underline">
          View requests
        </Link>
      ),
    },
  ];
  if (status) {
    cards.push(
      {
        label: 'Audit-log write failures',
        value: status.auditFailures,
        extra:
          status.auditFailures > 0
            ? 'Check the server log for AUDIT_WRITE_FAILED'
            : 'Since the API started',
      },
      { label: 'API running for', value: `${Math.round(status.uptimeSeconds / 60)} min` },
    );
  }

  return (
    <section className="space-y-6">
      <DashboardHero title="Administration" user={user}>
        <p className="text-slate-600">Only administrators can open this page.</p>
      </DashboardHero>

      <div aria-live="polite" className="space-y-2">
        <h2 className="text-xl font-semibold">System status</h2>
        {error && <p className="text-red-700">{error}</p>}
        {!error && !status && <LoadingState message="Loading…" />}
        <StatCards label="Key numbers" items={cards} />
      </div>

      <nav aria-label="Administration">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LINKS.map(([to, Icon, label, hint]) => (
            <li key={to}>
              <Link
                to={to}
                className="cc-press flex h-full items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card hover:border-brand-600 hover:bg-brand-50"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon size={22} />
                </span>
                <span>
                  <span className="block font-semibold text-brand-700">{label}</span>
                  <span className="block text-sm text-slate-600">{hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
