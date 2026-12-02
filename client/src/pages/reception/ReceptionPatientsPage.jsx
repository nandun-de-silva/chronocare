// Find a patient, or register a walk-in (CC-54, UC-31, UC-30; CC-4 FR-REC-03, 06).
// Search by name, phone, appointment reference or NIC/passport. The NIC is shown masked.
// A walk-in gets an email link to set their own password (FR-REC-06).
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { EmptyState } from '../../components/ui/PageStates.jsx';

const EMPTY = {
  fullName: '',
  email: '',
  mobileNumber: '',
  nicNumber: '',
  passportNumber: '',
  privacyConsent: false,
};

function WalkInForm({ onRegistered }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (field) => (e) =>
    setForm((f) => ({
      ...f,
      [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setErrors({});
    const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
    try {
      const res = await apiFetch('/reception/patients/walk-in', { method: 'POST', body });
      const answer = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(answer?.error?.message || 'The patient could not be registered.');
        setErrors(answer?.error?.fields || {});
        return;
      }
      setForm(EMPTY);
      onRegistered(answer.data);
    } catch {
      setError('The patient could not be registered. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, props = {}) => (
    <label className="block text-sm font-medium">
      {label}
      <input
        value={form[name]}
        onChange={set(name)}
        aria-invalid={Boolean(errors[name])}
        className="cc-input rounded-lg mt-1 px-3 py-2"
        {...props}
      />
      {errors[name] && <span className="block text-xs text-red-700">⚠ {errors[name][0]}</span>}
    </label>
  );

  return (
    <form
      onSubmit={save}
      className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card"
      aria-labelledby="walk-in-heading"
    >
      <h2 id="walk-in-heading" className="text-lg font-semibold">
        Register a walk-in patient
      </h2>
      {field('fullName', 'Full name', { required: true })}
      {field('email', 'Email', { type: 'email', required: true })}
      {field('mobileNumber', 'Mobile number', { required: true })}
      <div className="grid gap-3 sm:grid-cols-2">
        {field('nicNumber', 'NIC number')}
        {field('passportNumber', 'Passport number (if no NIC)')}
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={form.privacyConsent} onChange={set('privacyConsent')} />
        The patient has seen the privacy notice and agrees.
      </label>
      {errors.privacyConsent && (
        <p className="text-xs text-red-700">⚠ {errors.privacyConsent[0]}</p>
      )}
      {error && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error}
        </p>
      )}
      <button type="submit" disabled={saving} className="btn-primary rounded-lg px-4 py-2">
        {saving ? 'Registering…' : 'Register patient'}
      </button>
    </form>
  );
}

export default function ReceptionPatientsPage() {
  const [q, setQ] = useState('');
  const [state, setState] = useState('idle'); // idle | loading | ready | error
  const [results, setResults] = useState([]);
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [message, setMessage] = useState('');

  async function search(e) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setState('loading');
    try {
      const res = await apiFetch(`/reception/patients?q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) throw new Error(String(res.status));
      setResults((await res.json()).data);
      setState('ready');
    } catch {
      setState('error');
    }
  }

  return (
    <section className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Find patient</h1>
      <form onSubmit={search} className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="block font-medium">Name, phone, reference, NIC or passport</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="cc-input rounded-lg mt-1 w-72 px-3 py-2 w-auto"
          />
        </label>
        <button type="submit" className="btn-primary rounded-lg px-4 py-2">
          Search
        </button>
        <button
          type="button"
          onClick={() => setShowWalkIn((v) => !v)}
          className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
        >
          {showWalkIn ? 'Hide walk-in form' : 'Register walk-in'}
        </button>
      </form>

      {message && (
        <p
          role="status"
          className="px-3 py-2 text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}

      {showWalkIn && (
        <WalkInForm
          onRegistered={(patient) => {
            setShowWalkIn(false);
            setMessage(`${patient.name} is registered and will get an email to set a password.`);
            setResults([{ ...patient, idNumber: null, accountSetUp: false, active: true }]);
            setState('ready');
          }}
        />
      )}

      {state === 'loading' && <p className="text-slate-600">Searching…</p>}
      {state === 'error' && (
        <p
          role="alert"
          className="px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ The search did not work. Please try again.
        </p>
      )}
      {state === 'ready' && results.length === 0 && (
        <EmptyState message="No patient found. You can register them as a walk-in." />
      )}
      {state === 'ready' && results.length > 0 && (
        <ul className="space-y-2">
          {results.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200 shadow-card"
            >
              <div>
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-slate-600">
                  {p.mobileNumber}
                  {p.idNumber ? ` · ID ${p.idNumber}` : ''}
                  {!p.accountSetUp ? ' · account not set up yet' : ''}
                </p>
              </div>
              <Link
                to={`/reception/book/${p.id}`}
                state={{ patient: { id: p.id, name: p.name } }}
                className="btn-primary rounded-lg px-3 py-2 text-sm"
              >
                Book
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
