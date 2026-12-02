// My profile (CC-50, UC-10; CC-5 FR-PPROF-02 to 07; wireframe search/my-profile).
// The patient sees and changes their own details. Email and NIC/passport are shown
// read-only; the server refuses them too, so this page is not the only protection.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';
import CloseAccountSection from '../components/CloseAccountSection.jsx';

const CONTACT_METHODS = [
  { value: 'EMAIL', label: 'Email' },
  { value: 'SMS', label: 'SMS' },
  { value: 'PHONE', label: 'Phone call' },
];

// The values the form edits, taken from the profile the server sent.
const toForm = (p) => ({
  fullName: p.fullName ?? '',
  mobileNumber: p.mobileNumber ?? '',
  address: p.address ?? '',
  preferredClinicId: p.preferredClinicId ? String(p.preferredClinicId) : '',
  preferredConsultationTypeId: p.preferredConsultationTypeId
    ? String(p.preferredConsultationTypeId)
    : '',
  preferredContactMethod: p.preferredContactMethod ?? '',
  remindersEnabled: Boolean(p.remindersEnabled),
  emailCopyEnabled: Boolean(p.emailCopyEnabled),
});

// What the API expects: numbers for IDs and null for "no preference".
const toBody = (f) => ({
  fullName: f.fullName,
  mobileNumber: f.mobileNumber,
  address: f.address,
  preferredClinicId: f.preferredClinicId ? Number(f.preferredClinicId) : null,
  preferredConsultationTypeId: f.preferredConsultationTypeId
    ? Number(f.preferredConsultationTypeId)
    : null,
  preferredContactMethod: f.preferredContactMethod || null,
  remindersEnabled: f.remindersEnabled,
  emailCopyEnabled: f.emailCopyEnabled,
});

// A saved preference may point at a clinic or consultation type that an administrator has
// since deactivated, so it is no longer in the drop-down. The form then shows "No
// preference" and the page says why (review of PR #69). A list that failed to load is
// null, and then nothing is cleared, because we cannot tell what is still available.
function dropUnavailable(f, clinicList, typeList) {
  const missing = (id, list) =>
    Boolean(id) && list !== null && !list.some((x) => String(x.id) === id);
  const clinicGone = missing(f.preferredClinicId, clinicList);
  const typeGone = missing(f.preferredConsultationTypeId, typeList);
  return {
    form: {
      ...f,
      preferredClinicId: clinicGone ? '' : f.preferredClinicId,
      preferredConsultationTypeId: typeGone ? '' : f.preferredConsultationTypeId,
    },
    gone: { preferredClinicId: clinicGone, preferredConsultationTypeId: typeGone },
  };
}

const NO_LONGER_AVAILABLE = {
  preferredClinicId:
    'Your previous clinic is no longer available. Choose another one or leave it as No preference.',
  preferredConsultationTypeId:
    'Your previous consultation type is no longer available. Choose another one or leave it as No preference.',
};

const inputClass = (hasError) =>
  `mt-1 w-full rounded border px-3 py-2 ${hasError ? 'border-red-600' : 'border-slate-300'}`;
const readOnlyClass = 'mt-1 w-full rounded border border-slate-200 bg-slate-100 px-3 py-2';

function FieldError({ id, messages }) {
  if (!messages?.length) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-700">
      ⚠ {messages[0]}
    </p>
  );
}

export default function ProfilePage() {
  const { refresh } = useAuth() || {};
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [types, setTypes] = useState([]);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  // null = that list could not be loaded (see dropUnavailable)
  const [lists, setLists] = useState({ clinics: null, types: null });
  const [gone, setGone] = useState({});

  // Fills the form from a saved profile, leaving out preferences that are no longer offered.
  function fillForm(saved) {
    const result = dropUnavailable(toForm(saved), lists.clinics, lists.types);
    setForm(result.form);
    setGone(result.gone);
  }

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const [profileRes, clinicsRes, typesRes] = await Promise.all([
          apiFetch('/users/me'),
          apiFetch('/clinics'),
          apiFetch('/consultation-types'),
        ]);
        if (!profileRes.ok) throw new Error('profile');
        const loaded = await profileRes.json();
        // The lists only fill the drop-downs, so the page still works without them.
        const clinicList = clinicsRes.ok ? ((await clinicsRes.json()).data ?? []) : null;
        const typeList = typesRes.ok ? ((await typesRes.json()).data ?? []) : null;
        if (!current) return;
        setProfile(loaded);
        setLists({ clinics: clinicList, types: typeList });
        const filled = dropUnavailable(toForm(loaded), clinicList, typeList);
        setForm(filled.form);
        setGone(filled.gone);
        setClinics(clinicList || []);
        setTypes(typeList || []);
        setStatus('ready');
      } catch {
        if (current) setStatus('error');
      }
    }
    load();
    return () => {
      current = false;
    };
  }, []);

  function update(event) {
    const { name, type, value, checked } = event.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
    setSaved(false);
  }

  // UC-10 5a: Cancel puts back the saved profile.
  function cancel() {
    fillForm(profile);
    setErrors({});
    setMessage('');
    setSaved(false);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    setSaved(false);
    try {
      const res = await apiFetch('/users/me', { method: 'PATCH', body: toBody(form) });
      const body = await res.json();
      if (res.ok) {
        setProfile(body.profile);
        fillForm(body.profile);
        setSaved(true);
        refresh?.(); // the header shows the patient's name, so it may have changed
      } else if (body.error?.fields) {
        setErrors(body.error.fields); // FR-PPROF-05: nothing was saved
      } else {
        setMessage(body.error?.message || 'Your changes were not saved. Please try again.');
      }
    } catch {
      // UC-10 7a: keep what the patient typed, so they can try again.
      setMessage('Your changes were not saved. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  if (status === 'loading') {
    return (
      <p role="status" className="text-slate-700">
        Loading your profile…
      </p>
    );
  }

  if (status === 'error') {
    return (
      <section className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">My profile</h1>
        <p
          role="alert"
          className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ Your profile could not be loaded. Check your connection and refresh the page.
        </p>
      </section>
    );
  }

  const idLabel = profile.nicNumber ? 'NIC number' : 'Passport number';
  const idValue = profile.nicNumber || profile.passportNumber || '';

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">My profile</h1>

      {saved && (
        <p
          role="status"
          className="mt-4 px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ Your profile changes were saved.
        </p>
      )}
      {message && (
        <p
          role="alert"
          className="mt-4 px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {message}
        </p>
      )}

      <form onSubmit={save} noValidate className="mt-6 space-y-8">
        <fieldset className="space-y-4">
          <legend className="text-xl font-semibold">Personal details</legend>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium">
              Full name (required)
            </label>
            <input
              id="fullName"
              name="fullName"
              autoComplete="name"
              value={form.fullName}
              onChange={update}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby="fullName-error"
              className={inputClass(errors.fullName)}
            />
            <FieldError id="fullName-error" messages={errors.fullName} />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium">
              Email address
            </label>
            <input
              id="email"
              value={profile.email}
              readOnly
              aria-describedby="email-hint"
              className={readOnlyClass}
            />
            <p id="email-hint" className="mt-1 text-sm text-slate-600">
              Can&apos;t be changed here. Email changes need verification.
            </p>
          </div>

          <div>
            <label htmlFor="identity" className="block text-sm font-medium">
              {idLabel}
            </label>
            <input
              id="identity"
              value={idValue}
              readOnly
              aria-describedby="identity-hint"
              className={readOnlyClass}
            />
            <p id="identity-hint" className="mt-1 text-sm text-slate-600">
              Can&apos;t be changed here. Ask the clinic to correct it.
            </p>
          </div>

          <div>
            <label htmlFor="mobileNumber" className="block text-sm font-medium">
              Mobile number (required)
            </label>
            <input
              id="mobileNumber"
              name="mobileNumber"
              type="tel"
              autoComplete="tel"
              value={form.mobileNumber}
              onChange={update}
              aria-invalid={Boolean(errors.mobileNumber)}
              aria-describedby="mobileNumber-error"
              className={inputClass(errors.mobileNumber)}
            />
            <FieldError id="mobileNumber-error" messages={errors.mobileNumber} />
          </div>

          <div>
            <label htmlFor="address" className="block text-sm font-medium">
              Address (optional)
            </label>
            <input
              id="address"
              name="address"
              autoComplete="street-address"
              maxLength={500}
              value={form.address}
              onChange={update}
              aria-invalid={Boolean(errors.address)}
              aria-describedby="address-error"
              className={inputClass(errors.address)}
            />
            <FieldError id="address-error" messages={errors.address} />
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-xl font-semibold">Appointment preferences (optional)</legend>

          <div>
            <label htmlFor="preferredClinicId" className="block text-sm font-medium">
              Preferred clinic
            </label>
            <select
              id="preferredClinicId"
              name="preferredClinicId"
              value={form.preferredClinicId}
              onChange={update}
              aria-invalid={Boolean(errors.preferredClinicId)}
              aria-describedby="preferredClinicId-note preferredClinicId-error"
              className={inputClass(errors.preferredClinicId)}
            >
              <option value="">No preference</option>
              {clinics.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            {gone.preferredClinicId && (
              <p id="preferredClinicId-note" className="mt-1 text-sm text-slate-700">
                ℹ {NO_LONGER_AVAILABLE.preferredClinicId}
              </p>
            )}
            <FieldError id="preferredClinicId-error" messages={errors.preferredClinicId} />
          </div>

          <div>
            <label htmlFor="preferredConsultationTypeId" className="block text-sm font-medium">
              Preferred consultation type
            </label>
            <select
              id="preferredConsultationTypeId"
              name="preferredConsultationTypeId"
              value={form.preferredConsultationTypeId}
              onChange={update}
              aria-invalid={Boolean(errors.preferredConsultationTypeId)}
              aria-describedby="preferredConsultationTypeId-note preferredConsultationTypeId-error"
              className={inputClass(errors.preferredConsultationTypeId)}
            >
              <option value="">No preference</option>
              {types.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>
            {gone.preferredConsultationTypeId && (
              <p id="preferredConsultationTypeId-note" className="mt-1 text-sm text-slate-700">
                ℹ {NO_LONGER_AVAILABLE.preferredConsultationTypeId}
              </p>
            )}
            <FieldError
              id="preferredConsultationTypeId-error"
              messages={errors.preferredConsultationTypeId}
            />
          </div>

          <div>
            <label htmlFor="preferredContactMethod" className="block text-sm font-medium">
              Preferred contact method
            </label>
            <select
              id="preferredContactMethod"
              name="preferredContactMethod"
              value={form.preferredContactMethod}
              onChange={update}
              className={inputClass(errors.preferredContactMethod)}
            >
              <option value="">No preference</option>
              {CONTACT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-xl font-semibold">Notifications</legend>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="remindersEnabled"
              checked={form.remindersEnabled}
              onChange={update}
            />
            Appointment reminder 24 hours before
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="emailCopyEnabled"
              checked={form.emailCopyEnabled}
              onChange={update}
            />
            Email copies of my notifications
          </label>
          <p className="text-sm text-slate-600">
            Booking, change and cancellation messages always appear in ChronoCare.
          </p>
        </fieldset>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn-primary rounded-lg px-5 py-2">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button
            type="button"
            onClick={cancel}
            className="rounded border border-brand-600 px-5 py-2 font-medium text-brand-700"
          >
            Cancel
          </button>
        </div>
      </form>

      <div className="mt-10 space-y-6 border-t border-slate-200 pt-6">
        <Link to="/change-password" className="font-medium text-brand-700 underline">
          Change password
        </Link>
        <CloseAccountSection />
      </div>
    </section>
  );
}
