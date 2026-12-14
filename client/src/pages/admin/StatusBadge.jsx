// Account status badge (CC-40): Active, Pending setup or Deactivated, plus Locked.
import { STATUS } from './user-labels';

export default function StatusBadge({ status, locked }) {
  const s = STATUS[status] || STATUS.ACTIVE;
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${s.className}`}>
        {s.label}
      </span>
      {locked && (
        <span className="inline-block rounded-full bg-[#FEE2E2] px-3 py-1 text-sm font-semibold text-[#991B1B]">
          Locked
        </span>
      )}
    </span>
  );
}
