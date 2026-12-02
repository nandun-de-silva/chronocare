// "Cancel this appointment?" (CC-48, UC-14; CC-3 FR-RSC-04). Wireframe:
// docs/design/wireframes/booking/cancel-appointment.png.
// Nothing changes until the patient presses the red Cancel appointment button.
// "Keep appointment" (or Escape) closes it with no change (UC-14 alternative flow 5a).
import { useEffect, useRef, useState } from 'react';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';

const CANCEL_REASONS = ['I feel better', "I can't make it", 'I booked by mistake', 'Other'];

export default function CancelAppointmentDialog({ appointment, onClose, onCancelled }) {
  const [choice, setChoice] = useState('');
  const [other, setOther] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const keepRef = useRef(null);

  // Focus starts on the safe button, and Escape closes the dialog.
  useEffect(() => {
    keepRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function confirm() {
    setSaving(true);
    setError('');
    const reason = choice === 'Other' ? other.trim() : choice;
    try {
      const res = await apiFetch(`/appointments/${appointment.id}/cancel`, {
        method: 'POST',
        body: reason ? { reason } : {},
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          body?.error?.message || 'The appointment could not be cancelled. Please try again.',
        );
        return;
      }
      onCancelled();
    } catch {
      setError('The appointment could not be cancelled. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-lg"
      >
        <h2 id="cancel-title" className="text-lg font-semibold">
          Cancel this appointment?
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          {formatSlot(appointment.startsAt)} with {appointment.doctor.name}. The time will be freed
          for other patients. You can&apos;t undo this.
        </p>

        <label htmlFor="cancel-reason" className="mt-4 block text-sm font-medium">
          Reason (optional)
        </label>
        <select
          id="cancel-reason"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          className="cc-input rounded-lg mt-1 px-3 py-2"
        >
          <option value="">Choose a reason</option>
          {CANCEL_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        {choice === 'Other' && (
          <>
            <label htmlFor="cancel-other" className="mt-3 block text-sm font-medium">
              Your reason
            </label>
            <input
              id="cancel-other"
              value={other}
              maxLength={500}
              onChange={(e) => setOther(e.target.value)}
              className="cc-input rounded-lg mt-1 px-3 py-2"
            />
          </>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
          >
            ⚠ {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={confirm}
            disabled={saving}
            className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? 'Cancelling…' : 'Cancel appointment'}
          </button>
          <button
            ref={keepRef}
            type="button"
            onClick={onClose}
            className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
          >
            Keep appointment
          </button>
        </div>
      </div>
    </div>
  );
}
