// The doctor's dashboard (CC-106; CC-3 FR-DOC-01, 02, 07, 08). Data from
// GET /api/doctors/me/dashboard (CC-49). Today's appointments are in time order; upcoming
// ones can be filtered by date range and clinic. Cancelled and rescheduled appointments
// are labelled so they are never mistaken for active bookings (FR-DOC-08).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { useAuth } from '../../auth/auth-context';
import { DashboardHero, StatCards } from '../../components/ui/Dashboard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatSlot } from '../../utils/format';
import { ErrorState, LoadingState } from '../../components/ui/PageStates.jsx';
import { EmptyState } from '../../components/ui/PageStates.jsx';
import { CalendarIcon } from '../../components/ui/Icons.jsx';

const NOT_ACTIVE = {
  Cancelled: 'Cancelled: not an active booking',
  Rescheduled: 'Rescheduled: check the new time',
};

function AppointmentRow({ a }) {
  const cancelled = a.status === 'Cancelled';
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-3 last:border-0">
      <div className={cancelled ? 'text-slate-500 line-through' : ''}>
        <p className="font-semibold">{formatSlot(a.timeSlot.startsAt)}</p>
        <p>
          {a.patient.name} · {a.consultationType.name} · {a.clinic.name}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge status={a.status} />
        {NOT_ACTIVE[a.status] && (
          <span className="text-sm text-slate-600">{NOT_ACTIVE[a.status]}</span>
        )}
        {!cancelled && (
          <Link
            to={`/doctor/appointments/${a.id}`}
            className="rounded border border-brand-600 px-3 py-1 text-sm text-brand-700"
            aria-label={`Open the appointment with ${a.patient.name}`}
          >
            Open
          </Link>
        )}
      </div>
    </li>
  );
}

function List({ title, items, empty }) {
  return (
    <section
      aria-label={title}
      className="bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-card"
    >
      <h2 className="py-2 text-lg font-semibold">{title}</h2>
      {items.length === 0 ? (
        <EmptyState icon={CalendarIcon} message={empty} className="mb-3" />
      ) : (
        <ul>
          {items.map((a) => (
            <AppointmentRow key={a.id} a={a} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function DoctorDashboardPage() {
  const user = useAuth()?.user;
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading');
  const [filters, setFilters] = useState({ from: '', to: '', clinicId: '' });
  const [clinics, setClinics] = useState([]);
  const [filterError, setFilterError] = useState('');

  const load = useCallback(async (f) => {
    setFilterError('');
    const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '')).toString();
    try {
      const res = await apiFetch(`/doctors/me/dashboard${query ? `?${query}` : ''}`);
      const body = await res.json().catch(() => ({}));
      if (res.status === 400) {
        setFilterError(body?.error?.message || 'Check the filters.');
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setData(body);
      // The clinic filter offers the clinics seen in the doctor's own lists.
      setClinics((old) => {
        const all = new Map(old.map((c) => [c.id, c]));
        [...body.todayAppointments, ...body.upcomingAppointments].forEach((a) =>
          all.set(a.clinic.id, { id: a.clinic.id, name: a.clinic.name }),
        );
        return [...all.values()].sort((x, y) => x.name.localeCompare(y.name));
      });
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    load({ from: '', to: '', clinicId: '' });
  }, [load]);

  function applyFilters(event) {
    event.preventDefault();
    load(filters);
  }

  if (state === 'loading') return <LoadingState message="Loading…" />;
  if (state === 'error') {
    return <ErrorState message="Your appointments could not be loaded. Please try again." />;
  }

  return (
    <section className="max-w-4xl space-y-4">
      <DashboardHero title="My appointments" user={user} />

      <StatCards
        label="Appointment counts"
        items={[
          { label: 'Today', value: data.counts.today },
          { label: 'This week', value: data.counts.thisWeek },
          { label: 'Upcoming', value: data.upcomingAppointments.length },
        ]}
      />

      <List title="Today" items={data.todayAppointments} empty="No appointments today." />

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-3"
        aria-label="Filter upcoming appointments"
      >
        <label className="flex flex-col text-sm">
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            className="cc-input rounded-lg px-2 py-1 w-auto"
          />
        </label>
        <label className="flex flex-col text-sm">
          To
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            className="cc-input rounded-lg px-2 py-1 w-auto"
          />
        </label>
        <label className="flex flex-col text-sm">
          Clinic
          <select
            value={filters.clinicId}
            onChange={(e) => setFilters({ ...filters, clinicId: e.target.value })}
            className="cc-input rounded-lg px-2 py-1 w-auto"
          >
            <option value="">All clinics</option>
            {clinics.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-primary rounded-lg px-3 py-2 text-sm">
          Show
        </button>
      </form>
      {filterError && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {filterError}
        </p>
      )}

      <List
        title="Upcoming"
        items={data.upcomingAppointments}
        empty="No upcoming appointments for these filters."
      />
    </section>
  );
}
