// Patient registration screen (CC-32, UC-01). Wireframe: CC-74 register.png.
// The API checks every rule; this page shows its answers next to the right field.
import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import AuthFrame from '../components/ui/AuthFrame.jsx';

const EMPTY = {
  fullName: '',
  email: '',
  mobileNumber: '',
  nicNumber: '',
  passportNumber: '',
  password: '',
  preferredContactMethod: '',
  privacyConsent: false,
};

function Field({ id, label, hint, error, children, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          name={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={`${id}-note`}
          className={`w-full rounded border px-3 py-2 ${error ? 'border-red-600' : 'border-slate-300'}`}
          {...inputProps}
        />
        {children}
      </div>
      <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-red-700' : 'text-slate-500'}`}>
        {error ? `⚠ ${error}` : hint}
      </p>
    </div>
  );
}

export default function RegisterPage() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({}); // one message per field, from the API
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [doneMessage, setDoneMessage] = useState('');
  // The privacy notice the patient reads before agreeing (CC-9 PRV-01).
  const [notice, setNotice] = useState(null);
  const [noticeError, setNoticeError] = useState('');

  async function loadNotice() {
    setNoticeError('');
    try {
      const res = await apiFetch('/privacy-notice/current');
      if (!res.ok) throw new Error('not loaded');
      setNotice(await res.json());
    } catch {
      setNotice(null);
      setNoticeError('The privacy notice cannot be loaded, so you cannot register right now.');
    }
  }

  useEffect(() => {
    loadNotice();
  }, []);

  function update(event) {
    const { name, type, value, checked } = event.target;
    setForm((old) => ({ ...old, [name]: type === 'checkbox' ? checked : value }));
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    setSending(true);
    setErrors({});
    setFormError('');

    // Optional fields left empty are not sent at all.
    const body = { ...form, privacyNoticeVersion: notice?.version };
    if (!body.nicNumber) delete body.nicNumber;
    if (!body.passportNumber) delete body.passportNumber;
    if (!body.preferredContactMethod) delete body.preferredContactMethod;

    try {
      const res = await apiFetch('/auth/register', { method: 'POST', body });
      const data = await res.json();

      if (res.ok) {
        setDoneMessage(data.message);
        return;
      }
      if (data.error?.code === 'NOTICE_CHANGED') {
        // A new notice came into force while the form was open: show it and ask again.
        setForm((f) => ({ ...f, privacyConsent: false }));
        loadNotice();
      }
      const fields = data.error?.fields || {};
      setErrors(Object.fromEntries(Object.entries(fields).map(([name, list]) => [name, list[0]])));
      setFormError(data.error?.message || 'Something went wrong. Please try again.');
    } catch {
      setFormError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  // Same screen for a new account and a duplicate (CC-30 4.2, SEC-PW-04).
  if (doneMessage) {
    return (
      <section
        className="mx-auto max-w-md space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-card"
        aria-live="polite"
      >
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Registration received</h1>
        <p className="text-slate-600">{doneMessage}</p>
      </section>
    );
  }

  return (
    <AuthFrame line="One free account for all our clinics and doctors.">
      <section className="mx-auto max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Create your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Register as a patient to book appointments online.
        </p>

        {formError && (
          <p
            role="alert"
            className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            {formError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <Field
            id="fullName"
            label="Full name (required)"
            placeholder="e.g. Nimal Perera"
            autoComplete="name"
            value={form.fullName}
            onChange={update}
            error={errors.fullName}
          />
          <Field
            id="email"
            label="Email address (required)"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            value={form.email}
            onChange={update}
            error={errors.email}
          />
          <Field
            id="mobileNumber"
            label="Mobile number (required)"
            type="tel"
            placeholder="07X XXX XXXX"
            autoComplete="tel"
            value={form.mobileNumber}
            onChange={update}
            error={errors.mobileNumber}
          />
          <Field
            id="nicNumber"
            label="NIC number"
            placeholder="e.g. 199012345678"
            value={form.nicNumber}
            onChange={update}
            error={errors.nicNumber}
            hint="Enter your NIC, or your passport number if you do not have an NIC. One of them is needed."
          />
          <Field
            id="passportNumber"
            label="Passport number (if you do not have an NIC)"
            placeholder="e.g. N1234567"
            value={form.passportNumber}
            onChange={update}
            error={errors.passportNumber}
          />
          <Field
            id="password"
            label="Password (required)"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.password}
            onChange={update}
            error={errors.password}
            hint='At least 15 characters. A short sentence is easy to remember, e.g. "blue tea at four o clock".'
          >
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="btn-secondary rounded-lg px-3 text-sm"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </Field>

          <fieldset className="rounded-lg border border-slate-300 p-4">
            <legend className="px-1 font-semibold">Appointment preferences (optional)</legend>
            {/* FR-REG-05: the API already accepts preferredClinicId and preferredConsultationTypeId.
              Their drop-downs are added when a public clinics and consultation-types list
              exists (doctor search, CC-79); until then only the contact method is shown. */}
            <label htmlFor="preferredContactMethod" className="block text-sm font-medium">
              Preferred contact method
            </label>
            <select
              id="preferredContactMethod"
              name="preferredContactMethod"
              value={form.preferredContactMethod}
              onChange={update}
              className="cc-input rounded-lg mt-1 px-3 py-2"
            >
              <option value="">No preference</option>
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="PHONE">Phone call</option>
            </select>
          </fieldset>

          <div>
            <h2 id="privacy-heading" className="text-sm font-semibold">
              Privacy notice{notice && ` (version ${notice.version})`}
            </h2>
            {notice ? (
              <>
                <div
                  role="region"
                  aria-labelledby="privacy-heading"
                  tabIndex={0}
                  className="mt-1 max-h-40 overflow-y-auto whitespace-pre-line rounded border border-slate-300 bg-slate-50 p-3 text-sm text-slate-700"
                >
                  {notice.content}
                </div>
                {/* CC-132: the same facts in full, with headings, on the Privacy policy page. */}
                <p className="mt-1 text-sm">
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 items-center text-brand-700 underline underline-offset-2"
                  >
                    Read the full privacy policy (opens in a new tab)
                  </a>
                </p>
              </>
            ) : (
              <p className={`mt-1 text-sm ${noticeError ? 'text-red-700' : 'text-slate-500'}`}>
                {noticeError || 'Loading the privacy notice…'}
              </p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="privacyConsent"
                checked={form.privacyConsent}
                onChange={update}
                disabled={!notice}
                className="mt-1"
                aria-describedby="privacyConsent-note"
              />
              <span>I confirm that I have read the privacy notice above. (required)</span>
            </label>
            {errors.privacyConsent && (
              <p id="privacyConsent-note" className="mt-1 text-sm text-red-700">
                ⚠ {errors.privacyConsent}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={sending || !notice}
            className="btn-primary rounded-lg w-full py-2"
          >
            {sending ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </section>
    </AuthFrame>
  );
}
