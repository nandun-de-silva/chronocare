import { formatFee } from '../utils/format';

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
    <article className="flex h-full flex-col bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-50 text-lg font-semibold text-brand-700"
        >
          {initials(name)}
        </div>

        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">{name}</h3>

          <p className="text-base text-slate-900">{specialisationName}</p>

          <p className="text-sm text-slate-600">
            {clinicNames.length > 0 ? clinicNames.join(', ') : 'Clinic information unavailable'}
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-600">
        {consultationNames.length > 0
          ? consultationNames.join(' · ')
          : 'Consultation types unavailable'}
      </p>

      <p className="mt-1 text-base text-slate-900">
        {fee !== null && fee !== undefined ? formatFee(Number(fee)) : 'Fee not set'}
      </p>

      <p className="mt-1 text-sm text-slate-900">
        {nextAvailable ? (
          <>
            Next available: <strong>{nextAvailable}</strong>
          </>
        ) : (
          'No free times at the moment'
        )}
      </p>

      <div className="mt-auto pt-4">
        <button
          type="button"
          aria-label={`View profile of ${name}`}
          onClick={() => onViewProfile?.(doctor)}
          className="min-h-[44px] min-w-[44px] rounded-lg border-2 border-brand-600 bg-white px-4 text-base font-semibold text-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          View profile
        </button>
      </div>
    </article>
  );
}
