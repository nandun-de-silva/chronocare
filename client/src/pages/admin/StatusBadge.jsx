// Account status badge (CC-40): Active, Pending setup or Deactivated, plus Locked.
import { STATUS } from './user-labels';

export default function StatusBadge({ status, locked }) {
  const s = STATUS[status] || STATUS.ACTIVE;
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>
        {s.label}
      </span>
      {locked && (
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
          Locked
        </span>
      )}
    </span>
  );
}
