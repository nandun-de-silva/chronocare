// "Please verify your email" banner for a logged-in patient whose email is not verified
// yet (CC-38, CC-30 4.3). Logging in is allowed before verification, so the patient can
// see this and ask for a new link; booking is refused until they verify (SEC-ID-01).
import { useState } from 'react';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';

export default function VerifyEmailBanner() {
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  if (!user || user.role !== 'PATIENT' || user.emailVerified) return null;

  async function resend() {
    setSending(true);
    try {
      const res = await apiFetch('/auth/resend-verification', { method: 'POST' });
      const data = await res.json();
      setNote(
        res.status === 429
          ? 'You have asked for several links. Please wait an hour and try again.'
          : data.message || data.error?.message || 'Something went wrong. Please try again.',
      );
    } catch {
      setNote('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div role="status" className="border-b border-amber-300 bg-amber-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 text-sm text-amber-900">
        <p className="flex-1">
          <span className="font-semibold">Please verify your email address.</span> We sent a link to{' '}
          {user.email}. You need to verify it before you can book appointments.
        </p>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="min-h-[44px] rounded border border-amber-700 px-3 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Send a new link'}
        </button>
        {note && <p className="w-full">{note}</p>}
      </div>
    </div>
  );
}
