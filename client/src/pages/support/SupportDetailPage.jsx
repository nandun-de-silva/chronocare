// One support request and its conversation (CC-44, FR-SUP-04 and 05).
// CC-52: the patient can reply while the request is not Closed (FR-SUP-08), and reopen a
// Resolved request within 7 days (FR-SUP-10).
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import SupportStatusBadge from './SupportStatusBadge';
import ReplyForm from './ReplyForm';
import { typeLabel } from './support-labels';
import { LoadingState } from '../../components/ui/PageStates.jsx';

export default function SupportDetailPage() {
  const { requestId } = useParams();
  const { state } = useLocation();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(
    () =>
      apiFetch(`/support/requests/${encodeURIComponent(requestId)}`)
        .then((res) => {
          if (res.status === 404) throw new Error('We could not find that support request.');
          if (!res.ok) throw new Error('This support request could not be loaded.');
          return res.json();
        })
        .then((body) => setRequest(body.data))
        .catch((err) => setError(err.message)),
    [requestId],
  );

  useEffect(() => {
    setRequest(null);
    setError('');
    load();
  }, [load]);

  async function reopen() {
    setActionError('');
    setMessage('');
    const res = await apiFetch(`/support/requests/${request.id}/reopen`, { method: 'POST' }).catch(
      () => null,
    );
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setActionError(
        body?.error?.message || 'The request could not be reopened. Please try again.',
      );
      return;
    }
    setMessage('Your request is open again. The clinic will reply here.');
    await load();
  }

  return (
    <section className="max-w-3xl space-y-4">
      <Link
        to="/support"
        className="text-sm text-brand-700 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
      >
        ← My support requests
      </Link>

      {state?.sentReference && (
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ Request sent. Your reference is {state.sentReference}.
        </p>
      )}
      {message && (
        <p
          role="status"
          className="px-3 py-2 text-sm text-green-800 rounded-lg border border-green-200 bg-green-50"
        >
          ✓ {message}
        </p>
      )}
      {(error || actionError) && (
        <p
          role="alert"
          className="px-3 py-2 text-sm text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {error || actionError}
        </p>
      )}
      {!error && !request && <LoadingState message="Loading…" />}

      {request && (
        <>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {request.reference} · {request.subject}
          </h1>
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 bg-white p-4 text-sm rounded-2xl border border-slate-200 shadow-card">
            <dt className="text-slate-600">Type</dt>
            <dd>{typeLabel(request.type)}</dd>
            <dt className="text-slate-600">Appointment</dt>
            <dd>{request.appointment ? formatSlot(request.appointment.startsAt) : 'None'}</dd>
            <dt className="text-slate-600">Clinic</dt>
            <dd>{request.clinic || 'No specific clinic'}</dd>
            <dt className="text-slate-600">Status</dt>
            <dd>
              <SupportStatusBadge status={request.status} />
            </dd>
          </dl>

          <div className="space-y-2">
            <article className="bg-white p-3 sm:mr-16 rounded-2xl border border-slate-200 shadow-card">
              <h2 className="text-sm font-semibold">You · {formatSlot(request.createdAt)}</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm">{request.description}</p>
            </article>
            {request.replies.map((reply) => (
              <article
                key={reply.id}
                className={`rounded-lg border bg-white p-3 ${
                  reply.author === 'You' ? 'border-slate-300 sm:mr-16' : 'border-brand-600 sm:ml-16'
                }`}
              >
                <h2 className="text-sm font-semibold">
                  {reply.author} · {formatSlot(reply.createdAt)}
                </h2>
                <p className="mt-1 whitespace-pre-wrap text-sm">{reply.message}</p>
              </article>
            ))}
          </div>

          {request.canReopen && (
            <div className="rounded-lg border border-brand-600 bg-brand-50 p-4 text-sm">
              <p>Not sorted out? You can reopen this request within 7 days of it being resolved.</p>
              <button
                type="button"
                onClick={reopen}
                className="mt-2 rounded border border-brand-600 bg-white px-3 py-2 font-medium text-brand-700"
              >
                Reopen request
              </button>
            </div>
          )}

          {request.canReply ? (
            <ReplyForm
              requestId={request.id}
              onSent={() => {
                setMessage('Your reply is sent.');
                load();
              }}
            />
          ) : (
            <p className="text-sm text-slate-600">
              This request is closed. If you still need help, please{' '}
              <Link to="/support/new" className="text-brand-700 underline">
                send a new request
              </Link>
              .
            </p>
          )}
        </>
      )}
    </section>
  );
}
