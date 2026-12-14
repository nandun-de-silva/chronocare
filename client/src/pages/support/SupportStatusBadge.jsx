// The status word and colour together, so colour is never the only signal (style guide).
import { STATUSES } from './support-labels';

export default function SupportStatusBadge({ status }) {
  const s = STATUSES[status] || { label: status, className: 'bg-slate-200 text-slate-800' };
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${s.className}`}>
      {s.label}
    </span>
  );
}
