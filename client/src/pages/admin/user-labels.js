// Names shown for roles and account statuses (CC-40), shared by the admin pages.
export const ROLE_NAMES = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  ADMIN: 'Administrator',
};

export const STATUS = {
  ACTIVE: { label: 'Active', className: 'bg-green-100 text-green-800' },
  PENDING_SETUP: { label: 'Pending setup', className: 'bg-amber-100 text-amber-900' },
  DEACTIVATED: { label: 'Deactivated', className: 'bg-slate-200 text-slate-700' },
};
