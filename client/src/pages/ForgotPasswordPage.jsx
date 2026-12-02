// Forgot password screen (CC-39, UC-05 step 1). Wireframe: CC-74 forgot-password.png.
// The answer is the same whether or not the email has an account (SEC-PW-04), so this
// page always shows the same green message. Works while an account is locked (CC-30 4.4).
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await apiFetch('/auth/forgot-password', { method: 'POST', body: { email } });
      const data = await res.json();
      if (res.ok) {
        setSent(data.message);
        return;
      }
      setError(
        res.status === 429
          ? 'Too many attempts. Please wait a few minutes and try again.'
          : data.error?.fields?.email?.[0] || 'Enter an email like name@example.com',
      );
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">Reset your password</h1>

      {sent && (
        <p
          role="status"
          className="mt-4 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {sent}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <p className="mt-4 text-sm text-slate-600">
        Enter the email address you use for ChronoCare. We will send you a link to choose a new
        password.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Email address (required)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full rounded bg-brand-600 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link
          to="/login"
          className="text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          Back to log in
        </Link>
      </p>
    </section>
  );
}
