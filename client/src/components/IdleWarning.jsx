// Warns a logged-in user shortly before the 30-minute idle limit (CC-30 3.2).
// This is only a convenience: the server ends the session itself (requireAuth).
// The server records activity at most once a minute, so its clock can be up to a
// minute ahead of ours; the warning therefore starts at 27 minutes, not 28.
import { useEffect, useState } from 'react';

import { useAuth } from '../auth/auth-context';

const MINUTE = 60 * 1000;
const WARN_AFTER = 27 * MINUTE;
const CHECK_AFTER = 29 * MINUTE; // ask the server; a 401 sends the user to the login page
const TICK = 15 * 1000;

export default function IdleWarning() {
  const { user, lastActivity, refresh } = useAuth();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(() => setNow(Date.now()), TICK);
    return () => clearInterval(timer);
  }, [user]);

  const idle = now - lastActivity;

  useEffect(() => {
    if (user && idle >= CHECK_AFTER) refresh();
  }, [user, idle, refresh]);

  if (!user || idle < WARN_AFTER) return null;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-labelledby="idle-title"
      className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <p id="idle-title">
          You will be logged out in about 2 minutes because you have not used ChronoCare for a
          while.
        </p>
        <button
          type="button"
          onClick={refresh}
          className="rounded bg-brand-600 px-3 py-1.5 font-medium text-white hover:bg-brand-700"
        >
          Stay logged in
        </button>
      </div>
    </div>
  );
}
