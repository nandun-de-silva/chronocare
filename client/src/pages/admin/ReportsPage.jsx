// Administrator reports (CC-56, UC-45; CC-6 FR-RPT-01 to 11; CC-9 PRV-05).
// /admin/reports: choose a report, a period, a clinic and a grouping, then read the
// totals, a bar chart of the trend and the same figures as a table (FR-RPT-11: the
// chart is never the only way to read the data). Every figure is a total from the API;
// no patient is shown (FR-RPT-09). "Download CSV" saves the table (FR-RPT, Could).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../../api/client';
import TrendChart from './TrendChart';
import { chartOf, tablesOf, tilesOf, toCsv } from './report-tables';

const TYPES = [
  ['appointments', 'Appointment activity'],
  ['cancellations', 'Cancellations'],
  ['clinics', 'Clinic activity'],
  ['services', 'Service demand'],
  ['users', 'User activity'],
];
export default function ReportsPage() {
  const [filters, setFilters] = useState({
    type: 'appointments',
    from: '',
    to: '',
    clinicId: '',
    groupBy: 'day',
  });
  const [clinics, setClinics] = useState([]);
  const [report, setReport] = useState(null);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch('/admin/clinics?status=ACTIVE')
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => setClinics(Array.isArray(list) ? list : []))
      .catch(() => setClinics([]));
  }, []);

  async function generate(event) {
    event?.preventDefault();
    const params = new URLSearchParams();
    for (const key of ['from', 'to', 'clinicId', 'groupBy']) {
      if (filters[key]) params.set(key, filters[key]);
    }
    setLoading(true);
    setProblem('');
    setErrors({});
    try {
      const res = await apiFetch(`/admin/reports/${filters.type}?${params}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReport(null);
        setErrors(body.error?.fields || {});
        setProblem(body.error?.message || 'The report could not be made.');
        return;
      }
      setReport(body);
    } catch {
      setProblem('ChronoCare cannot be reached. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  // Show the default report (last 30 days) when the page opens.
  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (event) => setFilters((f) => ({ ...f, [event.target.name]: event.target.value }));

  function download() {
    const blob = new Blob([toCsv(report)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronocare-${report.type}-${report.from}-to-${report.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const clinicName = report?.clinicId
    ? clinics.find((c) => c.id === report.clinicId)?.name || `Clinic #${report.clinicId}`
    : 'All clinics';

  return (
    <section className="space-y-4">
      <p>
        <Link
          to="/admin"
          className="text-sm text-brand-600 underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
        >
          ← Back to administration
        </Link>
      </p>
      <h1 className="text-3xl font-bold">Reports</h1>
      <p className="text-sm text-slate-600">
        Totals and trends only. No patient names or contact details are shown. Dates are appointment
        dates, Sri Lanka time.
      </p>

      <form
        onSubmit={generate}
        noValidate
        className="grid gap-3 rounded-lg bg-white p-4 shadow sm:grid-cols-2 lg:grid-cols-6"
      >
        <Field label="Report" name="type" className="lg:col-span-2">
          <select id="type" name="type" value={filters.type} onChange={set} className={INPUT}>
            {TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="From" name="from" error={errors.from}>
          <input
            id="from"
            name="from"
            type="date"
            value={filters.from}
            onChange={set}
            className={INPUT}
          />
        </Field>
        <Field label="To" name="to" error={errors.to}>
          <input
            id="to"
            name="to"
            type="date"
            value={filters.to}
            onChange={set}
            className={INPUT}
          />
        </Field>
        <Field label="Clinic" name="clinicId">
          <select
            id="clinicId"
            name="clinicId"
            value={filters.clinicId}
            onChange={set}
            disabled={filters.type === 'users'}
            className={INPUT}
          >
            <option value="">All clinics</option>
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Group by" name="groupBy">
          <select
            id="groupBy"
            name="groupBy"
            value={filters.groupBy}
            onChange={set}
            className={INPUT}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </Field>
        <div className="flex flex-wrap gap-2 lg:col-span-6">
          <button
            type="submit"
            disabled={loading}
            className="rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? 'Making report…' : 'Show report'}
          </button>
          {report && !report.empty && (
            <button
              type="button"
              onClick={download}
              className="rounded border border-brand-600 px-4 py-2 text-brand-600"
            >
              Download CSV
            </button>
          )}
        </div>
      </form>

      {problem && (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {problem}
        </p>
      )}
      {!report && !problem && <p className="text-slate-500">Loading…</p>}

      {report && (
        <div className="space-y-4" aria-live="polite">
          <div>
            <h2 className="text-xl font-semibold">{report.name}</h2>
            <p className="text-sm text-slate-600">
              {report.from} to {report.to} ·{' '}
              {report.clinicFilterApplies === false ? 'All accounts' : clinicName}
            </p>
          </div>

          {report.empty ? (
            <p className="rounded bg-white p-4 text-slate-600 shadow">
              No data for this period. Try a longer period or another clinic.
            </p>
          ) : (
            <>
              <dl className="grid gap-3 sm:grid-cols-3">
                {tilesOf(report).map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-white p-4 shadow">
                    <dt className="text-sm text-slate-600">{label}</dt>
                    <dd className="text-3xl font-bold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <TrendChart {...chartOf(report)} />

              {tablesOf(report).map((t) => (
                // tabIndex and the name let keyboard users scroll a wide table (CC-61, axe
                // scrollable-region-focusable).
                <div
                  key={t.title}
                  className="overflow-x-auto rounded-lg bg-white shadow"
                  tabIndex={0}
                  role="region"
                  aria-label={t.title}
                >
                  <table className="w-full text-left text-sm">
                    <caption className="p-3 text-left font-semibold">{t.title}</caption>
                    <thead className="bg-slate-100">
                      <tr>
                        {t.columns.map((c, i) => (
                          <th key={c} scope="col" className={`p-3 ${i ? 'text-right' : ''}`}>
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r) => (
                        <tr key={r[0]} className="border-t border-slate-200">
                          {r.map((v, i) =>
                            i === 0 ? (
                              <th key={i} scope="row" className="p-3 font-normal">
                                {v}
                              </th>
                            ) : (
                              <td key={i} className="p-3 text-right tabular-nums">
                                {v}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}

const INPUT = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 disabled:opacity-50';

function Field({ label, name, error, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-700">{error[0]}</p>}
    </div>
  );
}
