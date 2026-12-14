// Appointment status badge (CC-77 style guide 5.4, CC-3 FR-STAT-01). The five statuses
// always use these exact words and colours, and the word is always shown, never colour only.
const STYLES = {
  Pending: 'bg-[#FEF3C7] text-[#92400E]',
  Confirmed: 'bg-[#DCFCE7] text-[#166534]',
  Rescheduled: 'bg-[#DBEAFE] text-[#1E40AF]',
  Cancelled: 'bg-[#FEE2E2] text-[#991B1B]',
  Completed: 'bg-[#E2E8F0] text-[#334155]',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${STYLES[status] || STYLES.Completed}`}
    >
      {status}
    </span>
  );
}
