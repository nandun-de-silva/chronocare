// One appointment in a list (CC-51, FR-PDASH-04): date and time, status, doctor and
// specialisation, clinic, consultation type and reference, with a View details link.
import { Link } from 'react-router-dom';

import StatusBadge from './StatusBadge.jsx';
import { formatSlot } from '../utils/format';

export default function AppointmentCard({ appointment, showDetails = true }) {
  const { id, startsAt, status, doctor, clinic, consultationType, reference } = appointment;
  return (
    <li className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold text-slate-900">{formatSlot(startsAt)}</p>
        <StatusBadge status={status} />
      </div>
      <p className="mt-1 text-sm text-slate-700">
        {[doctor?.name, doctor?.specialisation].filter(Boolean).join(' · ')}
      </p>
      <p className="text-sm text-slate-600">
        {[clinic?.name, consultationType, reference && `Ref ${reference}`]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {showDetails && (
        <Link
          to={`/appointments/${id}`}
          aria-label={`View details of the appointment on ${formatSlot(startsAt)}`}
          className="mt-3 inline-block rounded border border-brand-600 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 max-md:inline-flex max-md:items-center"
        >
          View details
        </Link>
      )}
    </li>
  );
}
