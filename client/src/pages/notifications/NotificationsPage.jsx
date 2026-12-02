// The logged-in user's notifications, newest first, 20 per page (CC-53, FR-NOT-09).
// Every role has this page. Unread ones are marked "New" and can be marked as read one
// by one or all at once. A patient's appointment notification links to the appointment.
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import { useAuth } from '../../auth/auth-context';
import { notificationsChanged } from '../../components/notification-events';
import { formatSlot } from '../../utils/format';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/PageStates.jsx';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [data, setData] = useState(null);
  const [actionError, setActionError] = useState('');

  const load = useCallback(
    () =>
      apiFetch(`/notifications?page=${page}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then((body) => {
          setData(body);
          setStatus('ready');
        })
        .catch(() => setStatus('error')),
    [page],
  );

  useEffect(() => {
    setStatus('loading');
    load();
  }, [load]);

  async function send(path, method, failMessage) {
    setActionError('');
    const res = await apiFetch(path, { method }).catch(() => null);
    if (!res?.ok) {
      setActionError(failMessage);
      return;
    }
    await load();
    notificationsChanged();
  }

  const markRead = (id) =>
    send(
      `/notifications/${id}/read`,
      'PATCH',
      'The notification could not be marked as read. Please try again.',
    );
  const markAllRead = () =>
    send(
      '/notifications/read-all',
      'POST',
      'The notifications could not be marked as read. Please try again.',
    );

  if (status === 'loading') {
    return <LoadingState message="Loading your notifications…" />;
  }
  if (status === 'error') {
    return (
      <section className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Notifications</h1>
        <ErrorState
          message="Your notifications could not be loaded. Check your connection and try again."
          className="mt-4"
        />
      </section>
    );
  }

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <section className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Notifications{data.unread > 0 ? ` (${data.unread} new)` : ''}
        </h1>
        {data.unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="rounded border border-brand-600 px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            Mark all as read
          </button>
        )}
      </div>

      {actionError && (
        <p
          role="alert"
          className="mt-4 px-3 py-2 text-red-800 rounded-lg border border-red-200 bg-red-50"
        >
          ⚠ {actionError}
        </p>
      )}

      {data.items.length === 0 ? (
        <EmptyState message="You have no notifications yet." className="mt-6" />
      ) : (
        <ul className="mt-4 space-y-2">
          {data.items.map((n) => (
            <li
              key={n.id}
              className={`rounded-lg border bg-white p-4 ${n.read ? 'border-slate-200' : 'border-brand-600'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={n.read ? 'text-slate-800' : 'font-semibold text-slate-900'}>
                  {n.title}
                </p>
                {!n.read && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                    New
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-700">{n.message}</p>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span>{formatSlot(n.createdAt)}</span>
                {user?.role === 'PATIENT' && n.appointmentId && (
                  <Link
                    to={`/appointments/${n.appointmentId}`}
                    className="font-medium text-brand-700 underline"
                  >
                    View appointment
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="font-medium text-brand-700 underline"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setSearchParams({ page: String(page - 1) })}
            className="rounded border border-slate-300 px-3 py-2 disabled:opacity-50"
          >
            Newer
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setSearchParams({ page: String(page + 1) })}
            className="rounded border border-slate-300 px-3 py-2 disabled:opacity-50"
          >
            Older
          </button>
        </nav>
      )}
    </section>
  );
}
