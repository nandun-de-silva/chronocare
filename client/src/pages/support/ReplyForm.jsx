// The reply box under a support conversation (CC-52; FR-SUP-07, 08). Used by the patient
// and by staff. The API checks who may reply and that the request is not Closed.
import { useState } from 'react';

import { apiFetch } from '../../api/client';

const MAX = 2000;

export default function ReplyForm({ requestId, onSent }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) {
      setError('Write your reply.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const res = await apiFetch(`/support/requests/${requestId}/replies`, {
        method: 'POST',
        body: { message: text },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.error?.message || 'Your reply could not be sent. Please try again.');
        return;
      }
      setText('');
      onSent(body.data);
    } catch {
      setError('Your reply could not be sent. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={send} className="space-y-2">
      <label htmlFor="reply" className="block text-sm font-medium">
        Your reply
      </label>
      <textarea
        id="reply"
        rows={4}
        maxLength={MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'reply-error' : undefined}
        className="w-full rounded border border-slate-300 px-3 py-2"
      />
      {error && (
        <p id="reply-error" role="alert" className="text-sm text-red-700">
          ⚠ {error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {sending ? 'Sending…' : 'Send reply'}
      </button>
    </form>
  );
}
