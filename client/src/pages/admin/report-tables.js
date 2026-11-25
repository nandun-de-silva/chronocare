// Tables, headline numbers, chart series and CSV for the reports page (CC-56).
// The page and the CSV download use the same tables, so both always agree.
const STATUS_ORDER = ['Confirmed', 'Rescheduled', 'Cancelled', 'Completed'];
const pct = (v) => (v === null || v === undefined ? 'n/a' : `${v.toFixed(1)}%`);

// The figures of a report as tables: [{ title, columns, rows }]. The page shows them and
// the CSV download uses the same data, so both always agree.
export function tablesOf(r) {
  const trendTitle = { day: 'By day', week: 'By week (starting Monday)', month: 'By month' }[
    r.groupBy
  ];
  switch (r.type) {
    case 'appointments':
      return [
        {
          title: 'By status',
          columns: ['Status', 'Appointments'],
          rows: STATUS_ORDER.map((s) => [s, r.totals[s]]),
        },
        {
          title: 'By clinic',
          columns: ['Clinic', 'Booked', ...STATUS_ORDER],
          rows: r.byClinic.map((c) => [c.name, c.booked, ...STATUS_ORDER.map((s) => c[s])]),
        },
        {
          title: 'By doctor',
          columns: ['Doctor', 'Booked', ...STATUS_ORDER],
          rows: r.byDoctor.map((d) => [d.name, d.booked, ...STATUS_ORDER.map((s) => d[s])]),
        },
        {
          title: trendTitle,
          columns: ['Period', 'Booked'],
          rows: r.trend.map((t) => [t.label, t.value]),
        },
      ];
    case 'cancellations':
      return [
        {
          title: 'Cancellations',
          columns: ['Cancelled by', 'Cancellations', 'Rate'],
          rows: [
            ['Patient', r.totals.byPatient.count, pct(r.totals.byPatient.rate)],
            ['Clinic', r.totals.byClinic.count, pct(r.totals.byClinic.rate)],
            ['All', r.totals.cancelled, pct(r.totals.rate)],
          ],
        },
        {
          title: trendTitle,
          columns: ['Period', 'Cancellations'],
          rows: r.trend.map((t) => [t.label, t.value]),
        },
      ];
    case 'clinics':
      return [
        {
          title: 'Clinics',
          columns: ['Clinic', 'Booked', 'Cancelled', 'Completed'],
          rows: [
            ...r.clinics.map((c) => [c.name, c.booked, c.cancelled, c.completed]),
            ['Total', r.totals.booked, r.totals.cancelled, r.totals.completed],
          ],
        },
        {
          title: trendTitle,
          columns: ['Period', 'Booked'],
          rows: r.trend.map((t) => [t.label, t.value]),
        },
      ];
    case 'services':
      return [
        {
          title: 'Services',
          columns: ['Service', 'Specialisation', 'Booked', 'Completed'],
          rows: r.services.map((s) => [s.name, s.specialisation, s.booked, s.completed]),
        },
        {
          title: 'Specialisations',
          columns: ['Specialisation', 'Booked', 'Completed'],
          rows: r.specialisations.map((s) => [s.name, s.booked, s.completed]),
        },
      ];
    case 'users':
      return [
        {
          title: 'Active accounts by role (today)',
          columns: ['Role', 'Active accounts'],
          rows: Object.entries(r.activeUsersByRole),
        },
        {
          title: trendTitle,
          columns: ['Period', 'New patients', 'Logins', 'Failed logins'],
          rows: r.trend.map((t) => [t.label, t.newPatients, t.logins, t.failedLogins]),
        },
      ];
    default:
      return [];
  }
}

// Headline numbers at the top of each report.
export function tilesOf(r) {
  switch (r.type) {
    case 'appointments':
      return [
        ['Booked', r.totals.booked],
        ['Completed', r.totals.Completed],
        ['Cancelled', r.totals.Cancelled],
      ];
    case 'cancellations':
      return [
        ['Cancellation rate', pct(r.totals.rate)],
        ['By patients', pct(r.totals.byPatient.rate)],
        ['By the clinic', pct(r.totals.byClinic.rate)],
      ];
    case 'clinics':
      return [
        ['Booked', r.totals.booked],
        ['Completed', r.totals.completed],
        ['Cancelled', r.totals.cancelled],
      ];
    case 'services':
      return [
        ['Booked', r.totals.booked],
        ['Completed', r.totals.completed],
        ['Services booked', r.services.length],
      ];
    case 'users':
      return [
        ['New patients', r.totals.newPatients],
        ['Logins', r.totals.logins],
        ['Failed logins', r.totals.failedLogins],
      ];
    default:
      return [];
  }
}

// The single series the chart shows for each report.
export function chartOf(r) {
  if (r.type === 'services') {
    return {
      title: 'Booked appointments by service',
      points: r.services.map((s) => ({ label: s.name, value: s.booked })),
    };
  }
  if (r.type === 'users') {
    return {
      title: 'New patient registrations',
      points: r.trend.map((t) => ({ label: t.label, value: t.newPatients })),
    };
  }
  return {
    title: r.type === 'cancellations' ? 'Cancellations' : 'Booked appointments',
    points: r.trend,
  };
}

const csvCell = (v) => {
  const s = String(v ?? '');
  // Quote everything; a leading = + - @ is prefixed so a spreadsheet does not run it.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
export function toCsv(r) {
  const lines = [[r.name], [`${r.from} to ${r.to}`], []];
  for (const t of tablesOf(r)) lines.push([t.title], t.columns, ...t.rows, []);
  return lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}
