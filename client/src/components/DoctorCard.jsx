import { formatFee } from '../utils/format';
import { CalendarIcon, ClockIcon, MapPinIcon, StethoscopeIcon, WalletIcon } from './ui/Icons.jsx';

// CC-120: each detail line has a small icon; the words are unchanged.
function Detail({ icon: Icon, className = 'text-sm text-slate-600', children }) {
  return (
    <p className={`flex items-start gap-2 ${className}`}>
      <Icon size={18} className="mt-0.5 shrink-0 text-brand-700" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

// Creates initials for the doctor's profile badge.
function initials(name = '') {
  const parts = name
    .replace(/^Dr\.?\s+/i, '')
    .split(' ')
    .filter(Boolean);

  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';

  return (first + last).toUpperCase();
}

export default function DoctorCard({ doctor, onViewProfile }) {
  const { name, specialisation, clinics = [], consultationTypes = [], fee, nextAvailable } = doctor;

  const specialisationName =
    typeof specialisation === 'string'
      ? specialisation
      : specialisation?.name || 'Specialisation unavailable';

  const clinicNames = clinics
    .map((clinic) => (typeof clinic === 'string' ? clinic : clinic?.name))
    .filter(Boolean);

  const consultationNames = consultationTypes
    .map((type) => (typeof type === 'string' ? type : type?.name))
    .filter(Boolean);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-50 text-lg font-semibold text-brand-700"
        >
          {initials(name)}
        </div>

        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">{name}</h3>

          <p className="text-base font-medium text-brand-700">{specialisationName}</p>
        </div>
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
        <Detail icon={MapPinIcon}>
          {clinicNames.length > 0 ? clinicNames.join(', ') : 'Clinic information unavailable'}
        </Detail>
        <Detail icon={StethoscopeIcon}>
          {consultationNames.length > 0
            ? consultationNames.join(' · ')
            : 'Consultation types unavailable'}
        </Detail>
        <Detail icon={WalletIcon} className="text-base text-slate-900">
          {fee !== null && fee !== undefined ? formatFee(Number(fee)) : 'Fee not set'}
        </Detail>
        <Detail icon={nextAvailable ? CalendarIcon : ClockIcon} className="text-sm text-slate-900">
          {nextAvailable ? (
            <>
              Next available: <strong>{nextAvailable}</strong>
            </>
          ) : (
            'No free times at the moment'
          )}
        </Detail>
      </div>

      <div className="mt-auto pt-4">
        <button
          type="button"
          aria-label={`View profile of ${name}`}
          onClick={() => onViewProfile?.(doctor)}
          className="btn-secondary min-h-[44px] min-w-[44px] rounded-lg w-full sm:w-auto"
        >
          View profile
        </button>
      </div>
    </article>
  );
}
