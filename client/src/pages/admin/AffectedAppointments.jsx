// Affected appointments (CC-45, UC-40; CC-6 FR-ADM-08). Shown before a doctor (or, from
// CC-46, a service; from CC-55, a clinic) is deactivated, or before a schedule change
// that removes booked slots (CC-55): the administrator reassigns or cancels each future
// appointment. Each action is one saved change on the server, so leaving half-way is safe.
//
// props:
//   listPath  the API path that lists the affected appointments
//   onChange  called after each reassign or cancel (the parent reloads its counts)
//   allowReassign  false for a service (CC-46): moving the appointment to another doctor
//                  would not help, because the service itself is being withdrawn
//   excludeClinicId  set when that clinic is being deactivated (CC-55, UC-42 3a.2): only
//                  doctors at OTHER clinics are offered
import { useCallback, useEffect, useState } from 'react';

import { apiFetch } from '../../api/client';
import { formatWhen } from './admin-format';

export default function AffectedAppointments({
  listPath,
  onChange,
  allowReassign = true,
  excludeClinicId,
}) {
  const [appointments, setAppointments] = useState(null);
  const [open, setOpen] = useState(null); // { id, mode: 'reassign' | 'cancel', options }
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      apiFetch(listPath)
        .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
        .then(setAppointments)
        .catch(() => setProblem('The affected appointments could not be loaded.')),
    [listPath],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function startReassign(a) {
    setProblem('');
    setMessage('');
    const query = excludeClinicId ? `?excludeClinicId=${excludeClinicId}` : '';
    const res = await apiFetch(`/admin/appointments/${a.id}/reassign-options${query}`);
    const options = res.ok ? await res.json() : [];
    setOpen({ id: a.id, mode: 'reassign', options });
  }

  async function send(a, path, body) {
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      const res = await apiFetch(path, { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setMessage(`${a.reference}: ${data.message}`);
      else setProblem(data.error?.message || 'Something went wrong. Please try again.');
      setOpen(null);
      await load(); // refresh after success AND after a 409 (someone else changed it)
      onChange?.();
    } catch {
      setProblem('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!appointments) {
    return <p className="text-sm text-slate-600">{problem || 'Loading affected appointments…'}</p>;
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Affected appointments ({appointments.length})</h3>
      {message && (
        <p
          role="status"
          className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
        >
          ✓ {message}
        </p>
      )}
      {problem && (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {problem}
        </p>
      )}
      {appointments.length === 0 && (
        <p className="text-sm text-slate-700">No future appointments remain.</p>
      )}

      <ul className="space-y-3">
        {appointments.map((a) => (
          <li key={a.id} className="space-y-2 rounded border border-slate-200 p-3 text-sm">
            <p className="font-medium">
              {a.reference} · {formatWhen(a.startsAt)} · {a.clinic.name}
            </p>
            <p className="text-slate-700">
              Patient: {a.patientName} · Dr {a.doctor.fullName} · {a.status}
            </p>

            {open?.id === a.id && open.mode === 'reassign' && (
              <div className="space-y-2">
                {open.options.length === 0 ? (
                  <p className="text-slate-700">
                    No doctor with the same specialisation is free at this time, so this appointment
                    must be cancelled.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {open.options.map((o) => (
                      <li key={o.doctorId}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            send(a, `/admin/appointments/${a.id}/reassign`, {
                              doctorId: o.doctorId,
                              expectedStatus: a.status,
                              ...(excludeClinicId ? { excludeClinicId } : {}),
                            })
                          }
                          className="rounded border border-brand-600 px-3 py-1 text-brand-600 disabled:opacity-60"
                        >
                          Move to Dr {o.fullName} ({o.clinic.name})
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {open?.id === a.id && open.mode === 'cancel' ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    send(a, `/admin/appointments/${a.id}/cancel`, { expectedStatus: a.status })
                  }
                  className="rounded bg-red-700 px-3 py-1 font-medium text-white disabled:opacity-60"
                >
                  Yes, cancel {a.reference}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(null)}
                  className="rounded border border-slate-400 px-3 py-1"
                >
                  Keep it
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allowReassign && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startReassign(a)}
                    className="rounded border border-brand-600 px-3 py-1 text-brand-600 disabled:opacity-60"
                  >
                    Reassign
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOpen({ id: a.id, mode: 'cancel' })}
                  className="rounded border border-red-700 px-3 py-1 text-red-700 disabled:opacity-60"
                >
                  Cancel appointment
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
