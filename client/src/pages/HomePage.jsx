// Home page. It also calls GET /api/health and shows whether the API and the
// database are reachable, so a new laptop setup can be checked in the browser (CC-73).
import { useEffect, useState } from 'react';

export default function HomePage() {
  const [health, setHealth] = useState(null); // null = still checking

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then(setHealth)
      .catch(() => setHealth({ status: 'unreachable' }));
  }, []); // [] = run once, when the page opens

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome to ChronoCare</h1>
        <p className="mt-2 text-slate-600">
          Find doctors and healthcare services across our clinics, and book your appointment online.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm" aria-live="polite">
        <h2 className="font-semibold">System status</h2>
        {health === null ? (
          <p className="mt-1 text-slate-500">Checking…</p>
        ) : (
          <ul className="mt-1 space-y-1">
            <li>API: {health.status === 'ok' ? 'running' : 'not reachable'}</li>
            {health.database && <li>Database: {health.database}</li>}
          </ul>
        )}
      </div>
    </section>
  );
}
