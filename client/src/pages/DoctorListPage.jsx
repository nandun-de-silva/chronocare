// Find a doctor (CC-42, UC-08; CC-5 FR-SRCH-01 to 13). Public: no login needed.
// Wireframes: docs/design/wireframes/search/ (find-doctor, search-results, no-results).
// The filters live in the address (?clinicId=2&name=perera ...). So the Back button from a
// doctor's profile returns to the same results, and a link such as
// /doctors?serviceId=3 (patient dashboard, UC-11) opens already filtered.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { apiFetch } from '../api/client';
import DoctorCard from '../components/DoctorCard';
import { formatDate, formatSlot } from '../utils/format';
import { ErrorState, LoadingState } from '../components/ui/PageStates.jsx';
import { PHOTOS } from '../assets/photos/index.js';

const FILTER_KEYS = [
  'name',
  'specialisationId',
  'serviceId',
  'clinicId',
  'consultationTypeId',
  'availableFrom',
  'availableTo',
];
const PAGE_SIZE = 10;
const EMPTY_OPTIONS = { specialisations: [], clinics: [], consultationTypes: [], services: [] };

const inputClass = 'mt-1 w-full rounded border border-slate-300 px-3 py-2';
const primaryButton =
  'min-h-[44px] rounded-lg bg-brand-600 px-4 text-base font-semibold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';
const secondaryButton =
  'min-h-[44px] rounded-lg border-2 border-brand-600 bg-white px-4 text-base font-semibold text-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';

async function getJson(path) {
  const res = await apiFetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// What the card shows (the API sends names and ids; the card wants plain text).
function toCardDoctor(d) {
  return {
    id: d.id,
    name: `Dr. ${d.name}`,
    specialisation: d.specialisation.name,
    clinics: d.clinics.map((c) => c.name),
    consultationTypes: d.consultationTypes.map((t) => t.name),
    fee: d.fee === null ? null : Number(d.fee),
    nextAvailable: d.nextAvailableSlot ? formatSlot(d.nextAvailableSlot.startsAt) : null,
  };
}

function SelectField({ id, label, value, onChange, allLabel, items }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <select id={id} value={value} onChange={onChange} className={inputClass}>
        <option value="">{allLabel}</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}

// The filter form keeps its own draft until "Show results" (wireframe). It is given a
// new key whenever the applied filters change, so it always starts from them.
function FilterForm({ applied, options, onApply, onClear }) {
  const [draft, setDraft] = useState(applied);
  const [dateError, setDateError] = useState('');

  const set = (key) => (event) => setDraft((old) => ({ ...old, [key]: event.target.value }));

  function handleSubmit(event) {
    event.preventDefault();
    // UC-08 5b: say what is wrong and do not search.
    if (draft.availableFrom && draft.availableTo && draft.availableTo < draft.availableFrom) {
      setDateError('The end date must be on or after the start date.');
      return;
    }
    setDateError('');
    onApply(draft);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div>
        <label htmlFor="name" className="block text-sm font-medium">
          Doctor name
        </label>
        <input
          id="name"
          type="search"
          value={draft.name ?? ''}
          onChange={set('name')}
          placeholder="e.g. Perera"
          maxLength={100}
          className={inputClass}
        />
      </div>
      <SelectField
        id="specialisationId"
        label="Specialisation"
        value={draft.specialisationId ?? ''}
        onChange={set('specialisationId')}
        allLabel="All specialisations"
        items={options.specialisations}
      />
      <SelectField
        id="serviceId"
        label="Service"
        value={draft.serviceId ?? ''}
        onChange={set('serviceId')}
        allLabel="All services"
        items={options.services}
      />
      <SelectField
        id="clinicId"
        label="Clinic"
        value={draft.clinicId ?? ''}
        onChange={set('clinicId')}
        allLabel="All clinics"
        items={options.clinics}
      />
      <SelectField
        id="consultationTypeId"
        label="Consultation type"
        value={draft.consultationTypeId ?? ''}
        onChange={set('consultationTypeId')}
        allLabel="All types"
        items={options.consultationTypes}
      />
      <div>
        <label htmlFor="availableFrom" className="block text-sm font-medium">
          Available from
        </label>
        <input
          id="availableFrom"
          type="date"
          value={draft.availableFrom ?? ''}
          onChange={set('availableFrom')}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="availableTo" className="block text-sm font-medium">
          Available to
        </label>
        <input
          id="availableTo"
          type="date"
          value={draft.availableTo ?? ''}
          onChange={set('availableTo')}
          aria-invalid={dateError ? 'true' : undefined}
          aria-describedby={dateError ? 'availableTo-error' : undefined}
          className={`${inputClass} ${dateError ? 'border-red-600' : ''}`}
        />
        {dateError && (
          <p id="availableTo-error" className="mt-1 text-sm text-red-700">
            ⚠ {dateError}
          </p>
        )}
      </div>
      <button type="submit" className={`${primaryButton} w-full`}>
        Show results
      </button>
      <p className="text-center">
        <button
          type="button"
          onClick={onClear}
          className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          Clear all filters
        </button>
      </p>
    </form>
  );
}

export default function DoctorListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [result, setResult] = useState({ status: 'loading', doctors: [], pagination: null });
  const [showFilters, setShowFilters] = useState(false);

  // The applied filters and page, read from the address.
  const applied = useMemo(() => {
    const filters = {};
    for (const key of FILTER_KEYS) {
      const value = searchParams.get(key);
      if (value) filters[key] = value;
    }
    return filters;
  }, [searchParams]);
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const filterKey = JSON.stringify(applied);
  const filterCount = Object.keys(applied).length;

  // The drop-down lists, once.
  useEffect(() => {
    let current = true;
    Promise.all([
      getJson('/specialisations'),
      getJson('/clinics'),
      getJson('/consultation-types'),
      getJson('/services?limit=100'),
    ])
      .then(([specialisations, clinics, consultationTypes, services]) => {
        if (current) {
          setOptions({
            specialisations: specialisations.data,
            clinics: clinics.data,
            consultationTypes: consultationTypes.data,
            services: services.data,
          });
        }
      })
      .catch(() => {}); // the page still works, only the drop-downs stay empty
    return () => {
      current = false;
    };
  }, []);

  // The results, whenever the filters or the page change.
  useEffect(() => {
    let current = true; // ignore an older answer that arrives after a newer one
    const query = new URLSearchParams({ ...JSON.parse(filterKey), page: String(page) });
    query.set('limit', String(PAGE_SIZE));
    setResult((old) => ({ ...old, status: 'loading' }));
    getJson(`/doctors?${query}`)
      .then((body) => {
        if (current) {
          setResult({
            status: 'ready',
            doctors: body.data.map(toCardDoctor),
            pagination: body.pagination,
          });
        }
      })
      .catch(() => {
        if (current) setResult({ status: 'error', doctors: [], pagination: null });
      });
    return () => {
      current = false;
    };
  }, [filterKey, page]);

  // A new search always starts at page 1 (the page is not copied into the address).
  function apply(filters) {
    const next = {};
    for (const key of FILTER_KEYS) {
      if (filters[key]?.trim()) next[key] = filters[key].trim();
    }
    setSearchParams(next);
  }

  function removeFilter(key) {
    const { [key]: removed, ...rest } = applied; // eslint-disable-line no-unused-vars
    setSearchParams(rest);
  }

  function goToPage(newPage) {
    setSearchParams({ ...applied, ...(newPage > 1 ? { page: String(newPage) } : {}) });
  }

  function chooseMoreDates() {
    setShowFilters(true);
    // Wait for the filter panel to be shown, then move the cursor to the first date.
    setTimeout(() => document.getElementById('availableFrom')?.focus(), 0);
  }

  const nameOf = (list, id, fallback) =>
    list.find((item) => String(item.id) === id)?.name ?? fallback;
  const chipLabels = {
    name: (v) => `Name: ${v}`,
    specialisationId: (v) => nameOf(options.specialisations, v, 'Specialisation'),
    serviceId: (v) => nameOf(options.services, v, 'Service'),
    clinicId: (v) => nameOf(options.clinics, v, 'Clinic'),
    consultationTypeId: (v) => nameOf(options.consultationTypes, v, 'Consultation type'),
    availableFrom: (v) => `From ${formatDate(v)}`,
    availableTo: (v) => `To ${formatDate(v)}`,
  };

  const { status, doctors, pagination } = result;
  const first =
    pagination && pagination.totalItems > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const last = pagination ? Math.min(pagination.page * pagination.limit, pagination.totalItems) : 0;

  return (
    <section>
      {/* CC-132: a photo banner with the page title over a deep-teal band. */}
      <div className="on-brand relative overflow-hidden rounded-[2rem] bg-brand-900">
        <img
          src={PHOTOS.doctorTeam.src}
          alt=""
          className="cc-ken-burns absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="relative bg-gradient-to-r from-brand-900 via-brand-900/90 to-transparent px-6 py-10 sm:px-10 sm:py-14">
          <h1 className="cc-rise-in text-4xl font-medium tracking-tight text-white sm:text-5xl">
            Find a doctor
          </h1>
          <p className="cc-rise-in mt-3 max-w-lg text-lg text-white/85">
            Search by name, specialisation, clinic or consultation type.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[18rem_1fr]">
        <aside>
          <button
            type="button"
            aria-expanded={showFilters}
            aria-controls="filter-panel"
            onClick={() => setShowFilters((s) => !s)}
            className={`${secondaryButton} w-full md:hidden`}
          >
            Filters ({filterCount})
          </button>
          <div
            id="filter-panel"
            className={`${showFilters ? 'block' : 'hidden'} mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card md:mt-0 md:block`}
          >
            <h2 className="mb-3 text-lg font-semibold text-slate-900">Filters</h2>
            <FilterForm
              key={filterKey}
              applied={applied}
              options={options}
              onApply={apply}
              onClear={() => setSearchParams({})}
            />
          </div>
        </aside>

        <div>
          {filterCount > 0 && (
            <ul aria-label="Active filters" className="mb-4 flex flex-wrap gap-2">
              {Object.entries(applied).map(([key, value]) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => removeFilter(key)}
                    aria-label={`Remove filter: ${chipLabels[key](value)}`}
                    className="min-h-[32px] rounded-full border border-brand-600 bg-brand-50 px-3 text-sm text-brand-700 hover:bg-brand-100"
                  >
                    {chipLabels[key](value)} ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <h2 className="sr-only">Doctors</h2>

          {status === 'loading' && <LoadingState message="Loading doctors…" />}

          {status === 'error' && (
            <ErrorState message="The doctors could not be loaded. Please try again." />
          )}

          {status === 'ready' && doctors.length === 0 && (
            <div role="status" className="space-y-3">
              <p className="text-xl font-semibold text-slate-900">
                {filterCount > 0 ? 'No doctors match all your filters' : 'No doctors to show yet.'}
              </p>
              {filterCount > 0 && (
                <>
                  <p className="text-base text-slate-600">
                    Try removing a filter or choosing more dates.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setSearchParams({})}
                      className={primaryButton}
                    >
                      Clear all filters
                    </button>
                    <button type="button" onClick={chooseMoreDates} className={secondaryButton}>
                      Choose more dates
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {status === 'ready' && doctors.length > 0 && (
            <>
              <p role="status" className="mb-3 text-sm text-slate-600">
                {pagination.totalItems} {pagination.totalItems === 1 ? 'doctor' : 'doctors'}
                {filterCount > 0 ? ' match all your filters' : ''}
              </p>
              <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {doctors.map((doctor) => (
                  <li key={doctor.id}>
                    <DoctorCard
                      doctor={doctor}
                      onViewProfile={() => navigate(`/doctors/${doctor.id}`)}
                    />
                  </li>
                ))}
              </ul>
              <nav
                aria-label="Pages"
                className="mt-4 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-sm text-slate-600">
                  Showing {first}–{last} of {pagination.totalItems}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => goToPage(pagination.page - 1)}
                    className={`${secondaryButton} disabled:opacity-50`}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => goToPage(pagination.page + 1)}
                    className={`${secondaryButton} disabled:opacity-50`}
                  >
                    Next
                  </button>
                </div>
              </nav>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
