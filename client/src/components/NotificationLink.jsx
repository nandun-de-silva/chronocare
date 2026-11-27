// "Notifications" in the top bar, with the unread count (CC-53, FR-NOT-09).
// The count is asked for again on every page change, every minute, and when the
// notifications page marks something as read (NOTIFICATIONS_CHANGED).
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { NOTIFICATIONS_CHANGED } from './notification-events';

const REFRESH_MS = 60 * 1000;

export default function NotificationLink({ className }) {
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let current = true;
    const load = () =>
      apiFetch('/notifications/unread-count')
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => current && body && setUnread(body.unread))
        .catch(() => {}); // the count is a convenience; the page still works without it
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
    };
  }, [location.pathname]);

  return (
    <NavLink to="/notifications" className={className}>
      Notifications
      {unread > 0 && (
        <span className="ml-1 rounded-full bg-white px-1.5 text-xs font-bold text-brand-700">
          <span className="sr-only">, </span>
          {unread > 99 ? '99+' : unread}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </NavLink>
  );
}
