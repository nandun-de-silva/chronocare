// Words and badge colours for support requests (CC-44, CC-4 FR-SUP-01 and 04).
export const TYPES = [
  { value: 'INQUIRY', label: 'Inquiry' },
  { value: 'COMPLAINT', label: 'Complaint' },
  { value: 'FEEDBACK', label: 'Feedback' },
  { value: 'APPOINTMENT_REQUEST', label: 'Appointment request' },
];

export const typeLabel = (value) => TYPES.find((t) => t.value === value)?.label ?? value;

export const STATUSES = {
  OPEN: { label: 'Open', className: 'bg-blue-100 text-blue-800' },
  IN_PROGRESS: { label: 'In Progress', className: 'bg-amber-100 text-amber-800' },
  RESOLVED: { label: 'Resolved', className: 'bg-green-100 text-green-800' },
  CLOSED: { label: 'Closed', className: 'bg-slate-200 text-slate-800' },
};
