// One support request and its conversation (CC-44, FR-SUP-04 and 05).
// Sending replies comes in Sprint 4 (CC-52), so this page is read-only.
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { formatSlot } from '../../utils/format';
import SupportStatusBadge from './SupportStatusBadge';
import { typeLabel } from './support-labels';

export default function SupportDetailPage() {
  const { requestId } = useParams();
  const { state } = useLocation();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    setRequest(null);
    setError('');
    apiFetch(`/support/requests/${encodeURIComponent(requestId)}`)
      .then((res) => {
        if (res.status === 404) throw new Error('We could not find that support request.');
        if (!res.ok) throw new Error('This support request could not be loaded.');
        return res.json();
      })
      .then((body) => current && setRequest(body.data))
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [requestId]);

  return (
    <section className="max-w-3xl space-y-4">
      <Link to="/support" className="text-sm text-brand-600 underline">
        ← My support requests
      </Link>

      {state?.sentReference && (
        <p role="status" className="rounded bg-green-100 px-3 py-2 text-sm text-green-800">
          ✓ Request sent. Your reference is {state.sentReference}.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          ⚠ {error}
        </p>
      )}
      {!error && !request && <p className="text-slate-500">Loading…</p>}

      {request && (
        <>
          <h1 className="text-2xl font-bold">
            {request.reference} · {request.subject}
          </h1>
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 rounded-lg border border-slate-300 bg-white p-4 text-sm">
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
            <article className="rounded-lg border border-slate-300 bg-white p-3 sm:mr-16">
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
        </>
      )}
    </section>
  );
}
