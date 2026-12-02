// Reception day view (CC-54, UC-32; CC-4 FR-REC-01, 02, 09, 10, 13). Wireframe:
// docs/design/wireframes/support/reception-day-view.png.
// Every doctor's appointments at the receptionist's clinics for one day, with the status
// badge and the arrival indicator (an indicator, not a status). Filters: date, doctor,
// status. "Print day list" uses the browser's print (FR-REC-13, Could).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { useAuth } from '../../auth/auth-context';
import { StatCards, WelcomeLine } from '../../components/ui/Dashboard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getColomboDateString } from '../DoctorProfilePage.jsx';

function timeOnly(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  })
    .format(new Date(value))
    .toLowerCase();
}

export default function ReceptionDayPage() {
  const user = useAuth()?.user;
  const [filters, setFilters] = useState({
    date: getColomboDateString(),
    doctorId: '',
    status: '',
  });
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== ''));
    try {
      const res = await apiFetch(`/reception/day?${query}`);
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setState('ready');
    } catch {
      setState('error');
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(path, method, done) {
    setActionError('');
    setMessage('');
    const res = await apiFetch(path, { method }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setActionError(body?.error?.message || 'That did not work. Please try again.');
      return;
    }
    setMessage(done);
    await load();
  }

  const set = (field) => (e) => setFilters((f) => ({ ...f, [field]: e.target.value }));

  if (state === 'loading') {
    return (
      <p role="status" className="text-slate-700">
        Loading the day list…
      </p>
    );
  }
  if (state === 'error') {
    return (
      <p role="alert" className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50">
        ⚠ The day list could not be loaded. Check your connection and try again.
      </p>
    );
  }

  const clinicNames = data.clinics.map((c) => c.name).join(' and ');
  const [y, m, d] = data.date.split('-');

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">
          {data.date === getColomboDateString() ? 'Today' : `${d}/${m}/${y}`} at{' '}
          {clinicNames || 'your clinic'}
        </h1>
        <WelcomeLine user={user} />
      </div>

      <StatCards
        label="Day counts"
        items={[
          { label: 'Appointments', value: data.counts.total },
          { label: 'Arrived so far', value: data.counts.arrived },
          { label: 'Cancelled', value: data.counts.cancelled ?? 0 },
          {
            label: 'Support',
            small: true,
            value: (
              <Link to="/staff/support?status=OPEN" className="text-brand-700 underline">
                {data.openSupportRequests} open support requests
              </Link>
            ),
          },
        ]}
      />

      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="text-sm">
          <span className="block font-medium">Date</span>
          <input
            type="date"
            value={filters.date}
            onChange={set('date')}
            className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
          />
        </label>
        <label className="text-sm">
          <span className="block font-medium">Doctor</span>
          <select
            value={filters.doctorId}
            onChange={set('doctorId')}
            className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
          >
            <option value="">All doctors</option>
            {data.doctors.map((doc) => (
              <option key={doc.id} value={String(doc.id)}>
                {doc.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block font-medium">Status</span>
          <select
            value={filters.status}
            onChange={set('status')}
            className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
          >
            <option value="">All statuses</option>
            {['Confirmed', 'Rescheduled', 'Cancelled', 'Completed'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <Link to="/reception/patients" className="btn-primary rounded-lg px-4 py-2">
          Book for a patient
        </Link>
        <Link
          to="/reception/patients"
          className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
        >
          Find patient
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
        >
          Print day list
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="px-3 py-2 text-green-800 print:hidden rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 print:hidden rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {actionError}
        </p>
      )}

      {data.appointments.length === 0 ? (
        <p className="text-slate-600">No appointments on this day.</p>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Appointments on {data.date}</caption>
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Patient</th>
                <th className="px-3 py-2">Doctor</th>
                <th className="px-3 py-2">Service</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Arrived</th>
                <th className="px-3 py-2 print:hidden">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.appointments.map((a) => (
                <tr key={a.id} className="border-t border-slate-200">
                  <td className="px-3 py-2">{timeOnly(a.startsAt)}</td>
                  <td className="px-3 py-2">
                    {a.patient.name}
                    <span className="block text-xs text-slate-500">{a.patient.mobileNumber}</span>
                  </td>
                  <td className="px-3 py-2">{a.doctor.name}</td>
                  <td className="px-3 py-2">{a.service}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-3 py-2">
                    {a.status === 'Cancelled' ? '—' : a.arrivedAt ? 'Yes' : 'No'}
                  </td>
                  <td className="px-3 py-2 print:hidden">
                    <div className="flex flex-wrap gap-2">
                      {a.canMarkArrived && !a.arrivedAt && (
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              `/reception/appointments/${a.id}/arrival`,
                              'POST',
                              `${a.patient.name} marked as arrived.`,
                            )
                          }
                          className="rounded border border-brand-600 px-2 py-1 text-brand-700"
                        >
                          Mark arrived
                        </button>
                      )}
                      {a.arrivedAt && a.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              `/reception/appointments/${a.id}/arrival`,
                              'DELETE',
                              `Arrival for ${a.patient.name} undone.`,
                            )
                          }
                          className="rounded border border-slate-300 px-2 py-1"
                        >
                          Undo arrival
                        </button>
                      )}
                      {a.canComplete && (
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              `/reception/appointments/${a.id}/complete`,
                              'POST',
                              `${a.patient.name}'s appointment marked Completed.`,
                            )
                          }
                          className="rounded border border-brand-600 px-2 py-1 text-brand-700"
                        >
                          Mark completed
                        </button>
                      )}
                      <Link
                        to={`/reception/appointments/${a.id}`}
                        className="rounded border border-slate-300 px-2 py-1"
                        aria-label={`View ${a.patient.name}, ${timeOnly(a.startsAt)}`}
                      >
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
