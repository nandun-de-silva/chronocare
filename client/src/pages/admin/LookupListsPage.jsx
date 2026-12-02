// Specialisations and consultation types (CC-45, UC-43; CC-6 FR-ADM-09).
// One page with two lists, using the same layout as the service list (CC-29 wireframe
// note). Items can be added, renamed, deactivated and reactivated; nothing is deleted.
// A deactivated item cannot be chosen for new doctors or services, or as a search filter.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import StatusBadge from './StatusBadge';

const LISTS = [
  { kind: 'specialisations', title: 'Specialisations', one: 'specialisation' },
  { kind: 'consultation-types', title: 'Consultation types', one: 'consultation type' },
];

export default function LookupListsPage() {
  return (
    <section className="space-y-6">
      <p>
        <Link
          to="/admin"
          className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to administration
        </Link>
      </p>
      <h1 className="text-3xl font-bold">Specialisations and consultation types</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        {LISTS.map((list) => (
          <LookupList key={list.kind} {...list} />
        ))}
      </div>
    </section>
  );
}

function LookupList({ kind, title, one }) {
  const [items, setItems] = useState(null);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null); // { id, name }
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      apiFetch(`/admin/${kind}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then(setItems)
        .catch(() => setError(`The ${title.toLowerCase()} could not be loaded.`)),
    [kind, title],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function send(path, method, body, done) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch(path, { method, body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error?.fields?.name?.[0] || data.error?.message || 'Please try again.');
        return false;
      }
      setMessage(done);
      await load();
      return true;
    } catch {
      setError('ChronoCare cannot be reached. Check your connection and try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const add = async (event) => {
    event.preventDefault();
    if (await send(`/admin/${kind}`, 'POST', { name }, `Added “${name.trim()}”.`)) setName('');
  };

  const rename = async (event) => {
    event.preventDefault();
    const ok = await send(
      `/admin/${kind}/${editing.id}`,
      'PATCH',
      { name: editing.name },
      'Name saved.',
    );
    if (ok) setEditing(null);
  };

  const inputId = `${kind}-new`;

  return (
    <div className="space-y-3 rounded-lg bg-white p-4 shadow">
      <h2 className="text-xl font-semibold">{title}</h2>
      {message && (
        <p role="status" className="text-sm text-green-800">
          ✓ {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={add} noValidate className="flex flex-wrap items-end gap-2">
        <div className="grow">
          <label htmlFor={inputId} className="block text-sm font-medium">
            New {one}
          </label>
          <input
            id={inputId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded bg-brand-600 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          Add
        </button>
      </form>

      {!items && !error && <p className="text-sm text-slate-500">Loading…</p>}
      <ul className="divide-y divide-slate-200">
        {items?.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            {editing?.id === item.id ? (
              <form onSubmit={rename} className="flex grow flex-wrap gap-2">
                <label className="sr-only" htmlFor={`${kind}-${item.id}`}>
                  New name for {item.name}
                </label>
                <input
                  id={`${kind}-${item.id}`}
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                  className="grow rounded border border-slate-300 px-2 py-1"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-brand-600 px-3 py-1 text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded border border-slate-400 px-3 py-1"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <span className="grow font-medium">{item.name}</span>
                <StatusBadge status={item.isActive ? 'ACTIVE' : 'DEACTIVATED'} />
                <button
                  type="button"
                  onClick={() => setEditing({ id: item.id, name: item.name })}
                  className="rounded border border-brand-600 px-3 py-1 text-brand-600"
                  aria-label={`Rename ${item.name}`}
                >
                  Rename
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    send(
                      `/admin/${kind}/${item.id}`,
                      'PATCH',
                      { isActive: !item.isActive },
                      item.isActive ? `“${item.name}” deactivated.` : `“${item.name}” reactivated.`,
                    )
                  }
                  className="rounded border border-slate-500 px-3 py-1 disabled:opacity-60"
                  aria-label={`${item.isActive ? 'Deactivate' : 'Reactivate'} ${item.name}`}
                >
                  {item.isActive ? 'Deactivate' : 'Reactivate'}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
