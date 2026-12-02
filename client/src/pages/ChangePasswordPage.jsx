// Change password while logged in (CC-95, CC-30 4.6). Any logged-in role.
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';

const EMPTY = { currentPassword: '', newPassword: '' };

export default function ChangePasswordPage() {
  const [form, setForm] = useState(EMPTY);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setErrors({});
    setMessage('');
    try {
      const res = await apiFetch('/auth/change-password', { method: 'POST', body: form });
      const data = await res.json();
      setForm(EMPTY); // passwords are never kept on screen
      if (res.ok) {
        setDone(true);
      } else if (res.status === 429) {
        setMessage('Too many attempts. Please wait a few minutes and try again.');
      } else if (data.error?.fields) {
        setErrors(data.error.fields);
      } else {
        setMessage(data.error?.message || 'Something went wrong. Please try again.');
      }
    } catch {
      setForm(EMPTY);
      setMessage('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <section className="mx-auto max-w-md space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Password changed</h1>
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ Your password has been changed. Any other devices have been logged out.
        </p>
        <Link to="/" className="font-medium text-brand-700 underline">
          Back to the home page
        </Link>
      </section>
    );
  }

  const type = show ? 'text' : 'password';
  return (
    <section className="mx-auto max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Change password</h1>
      <p className="mt-1 text-sm text-slate-600">Changing it logs you out on your other devices.</p>
      {message && (
        <p
          role="alert"
          className="mt-3 px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {message}
        </p>
      )}
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="currentPassword" className="block text-sm font-medium">
            Current password
          </label>
          <input
            id="currentPassword"
            name="currentPassword"
            type={type}
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={update}
            aria-invalid={Boolean(errors.currentPassword)}
            aria-describedby="current-error"
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
          {errors.currentPassword && (
            <p id="current-error" role="alert" className="mt-1 text-sm text-red-700">
              ⚠ {errors.currentPassword[0]}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="newPassword" className="block text-sm font-medium">
            New password
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type={type}
            autoComplete="new-password"
            maxLength={64}
            value={form.newPassword}
            onChange={update}
            aria-invalid={Boolean(errors.newPassword)}
            aria-describedby="new-hint new-error"
            className="cc-input rounded-lg mt-1 px-3 py-2"
          />
          <p id="new-hint" className="mt-1 text-sm text-slate-600">
            15 to 64 characters. A short sentence is easy to remember.
          </p>
          {errors.newPassword && (
            <p id="new-error" role="alert" className="mt-1 text-sm text-red-700">
              ⚠ {errors.newPassword[0]}
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={show} onChange={() => setShow((s) => !s)} />
          Show passwords
        </label>
        <button
          type="submit"
          disabled={sending}
          className="btn-primary rounded-lg w-full px-4 py-2"
        >
          {sending ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </section>
  );
}
