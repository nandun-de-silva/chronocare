// One support request for staff (CC-52, UC-25; CC-4 FR-SUP-07, 13). The conversation in
// date order, a reply box, a status change limited to the allowed next statuses (the API
// checks them again), and Escalate for receptionists.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { useAuth } from '../../auth/auth-context';
import { formatSlot } from '../../utils/format';
import ReplyForm from './ReplyForm';
import SupportStatusBadge from './SupportStatusBadge';
import { STATUSES, typeLabel } from './support-labels';
import { LoadingState } from '../../components/ui/PageStates.jsx';

export default function StaffSupportDetailPage() {
  const { requestId } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | not-found | error
  const [nextStatus, setNextStatus] = useState('');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/support/staff/requests/${encodeURIComponent(requestId)}`);
      if (res.status === 404) return setState('not-found');
      if (!res.ok) throw new Error(String(res.status));
      setRequest((await res.json()).data);
      setNextStatus('');
      setState('ready');
    } catch {
      setState('error');
    }
  }, [requestId]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(path, options, done) {
    setActionError('');
    setMessage('');
    const res = await apiFetch(path, options).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setActionError(body?.error?.message || 'That did not work. Please try again.');
      return;
    }
    setMessage(done);
    await load();
  }

  const back = (
    <Link
      to="/staff/support"
      className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
    >
      ← Support requests
    </Link>
  );

  if (state === 'loading') return <LoadingState message="Loading…" />;
  if (state !== 'ready') {
    return (
      <section className="max-w-3xl space-y-4">
        {back}
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠{' '}
          {state === 'not-found'
            ? 'We could not find that support request among yours.'
            : 'This support request could not be loaded.'}
        </p>
      </section>
    );
  }

  const r = request;
  return (
    <section className="max-w-3xl space-y-4">
      {back}
      {message && (
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {actionError}
        </p>
      )}

      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {r.reference} · {r.subject}
      </h1>
      <dl className="grid grid-cols-[8rem_1fr] gap-y-2 bg-white p-4 text-sm rounded-2xl border border-slate-200 shadow-card">
        <dt className="text-slate-600">Patient</dt>
        <dd>{r.patientName}</dd>
        <dt className="text-slate-600">Type</dt>
        <dd>{typeLabel(r.type)}</dd>
        <dt className="text-slate-600">Clinic</dt>
        <dd>{r.clinic || 'No specific clinic'}</dd>
        <dt className="text-slate-600">Appointment</dt>
        <dd>
          {r.appointment
            ? `${r.appointment.reference}, ${formatSlot(r.appointment.startsAt)}`
            : 'None'}
        </dd>
        <dt className="text-slate-600">Status</dt>
        <dd className="flex flex-wrap items-center gap-2">
          <SupportStatusBadge status={r.status} />
          {r.escalated && (
            <span className="px-2 text-xs text-red-800 rounded-lg border border-red-200 bg-red-50">
              Escalated
            </span>
          )}
        </dd>
      </dl>

      <div className="space-y-2">
        <article className="bg-white p-3 sm:mr-16 rounded-2xl border border-slate-200 shadow-card">
          <h2 className="text-sm font-semibold">
            {r.patientName} · {formatSlot(r.createdAt)}
          </h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{r.description}</p>
        </article>
        {r.replies.map((reply) => (
          <article
            key={reply.id}
            className={`rounded-lg border bg-white p-3 ${
              reply.fromPatient ? 'border-slate-300 sm:mr-16' : 'border-brand-600 sm:ml-16'
            }`}
          >
            <h2 className="text-sm font-semibold">
              {reply.author} · {formatSlot(reply.createdAt)}
            </h2>
            <p className="mt-1 whitespace-pre-wrap text-sm">{reply.message}</p>
          </article>
        ))}
      </div>

      {r.status !== 'CLOSED' && (
        <ReplyForm
          requestId={r.id}
          onSent={() => {
            setMessage('Your reply is sent. The patient has been told.');
            load();
          }}
        />
      )}

      {r.nextStatuses.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <label className="text-sm">
            <span className="block font-medium">Change status</span>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="cc-input rounded-lg mt-1 px-3 py-2 w-auto"
            >
              <option value="">Choose a status</option>
              {r.nextStatuses.map((s) => (
                <option key={s} value={s}>
                  {STATUSES[s].label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!nextStatus}
            onClick={() =>
              act(
                `/support/requests/${r.id}/status`,
                { method: 'PATCH', body: { status: nextStatus } },
                'The status is changed. The patient has been told.',
              )
            }
            className="btn-primary rounded-lg px-4 py-2"
          >
            Save status
          </button>
        </div>
      )}

      {user?.role === 'RECEPTIONIST' && !r.escalated && r.status !== 'CLOSED' && (
        <button
          type="button"
          onClick={() =>
            act(
              `/support/requests/${r.id}/escalate`,
              { method: 'POST' },
              'Escalated to the administrators.',
            )
          }
          className="rounded border border-brand-600 px-4 py-2 font-medium text-brand-700"
        >
          Escalate to administrators
        </button>
      )}
    </section>
  );
}
