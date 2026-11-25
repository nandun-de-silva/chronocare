// Tests for the reports page (CC-56, UC-45). The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import ReportsPage from './ReportsPage';
import { toCsv } from './report-tables';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const APPOINTMENTS = {
  type: 'appointments',
  name: 'Appointment activity',
  from: '2026-11-01',
  to: '2026-11-03',
  clinicId: null,
  groupBy: 'day',
  empty: false,
  totals: { booked: 7, Confirmed: 3, Rescheduled: 1, Cancelled: 1, Completed: 2 },
  byClinic: [
    { id: 1, name: 'Colombo', booked: 7, Confirmed: 3, Rescheduled: 1, Cancelled: 1, Completed: 2 },
  ],
  byDoctor: [],
  trend: [
    { label: '2026-11-01', value: 2 },
    { label: '2026-11-02', value: 5 },
    { label: '2026-11-03', value: 0 },
  ],
};

const CANCELLATIONS = {
  ...APPOINTMENTS,
  type: 'cancellations',
  name: 'Cancellations',
  totals: {
    booked: 20,
    cancelled: 4,
    rate: 20,
    byPatient: { count: 3, rate: 15 },
    byClinic: { count: 1, rate: 5 },
  },
};

function api(reports) {
  apiFetch.mockImplementation(async (path) => {
    if (path.startsWith('/admin/clinics')) return reply(200, [{ id: 1, name: 'Colombo' }]);
    const type = path.split('?')[0].split('/').pop();
    const answer = reports[type];
    return typeof answer === 'function' ? answer(path) : answer;
  });
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <ReportsPage />
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ReportsPage', () => {
  it('shows the last 30 days of appointment activity when it opens (FR-RPT-02, 04)', async () => {
    api({ appointments: reply(200, APPOINTMENTS) });
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Appointment activity' })).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/admin/reports/appointments?groupBy=day');
    const tiles = screen.getAllByRole('definition').map((d) => d.textContent);
    expect(tiles).toEqual(['7', '2', '1']);
  });

  it('has a chart with a text alternative and the same figures in a table (FR-RPT-11)', async () => {
    api({ appointments: reply(200, APPOINTMENTS) });
    renderPage();

    const chart = await screen.findByRole('img', { name: 'Booked appointments' });
    expect(chart.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByLabelText('2026-11-02: 5')).toBeTruthy();

    const table = screen.getByRole('table', { name: 'By day' });
    expect(within(table).getByRole('row', { name: '2026-11-02 5' })).toBeTruthy();
  });

  it('sends the chosen filters', async () => {
    api({ appointments: reply(200, APPOINTMENTS), cancellations: reply(200, CANCELLATIONS) });
    renderPage();
    await screen.findByRole('heading', { name: 'Appointment activity' });

    fireEvent.change(screen.getByLabelText('Report'), {
      target: { name: 'type', value: 'cancellations' },
    });
    fireEvent.change(screen.getByLabelText('From'), {
      target: { name: 'from', value: '2026-11-01' },
    });
    fireEvent.change(screen.getByLabelText('To'), { target: { name: 'to', value: '2026-11-30' } });
    await screen.findByRole('option', { name: 'Colombo' });
    fireEvent.change(screen.getByLabelText('Clinic'), { target: { name: 'clinicId', value: '1' } });
    fireEvent.change(screen.getByLabelText('Group by'), {
      target: { name: 'groupBy', value: 'week' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Show report' }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith(
        '/admin/reports/cancellations?from=2026-11-01&to=2026-11-30&clinicId=1&groupBy=week',
      ),
    );
    expect((await screen.findAllByText('20.0%')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('15.0%').length).toBeGreaterThan(0);
  });

  it('shows the message for a wrong period (UC-45 6a)', async () => {
    api({
      appointments: (path) =>
        path.includes('from=')
          ? reply(400, {
              error: {
                message: 'Check the report filters.',
                fields: { to: ['The end date must be on or after the start date.'] },
              },
            })
          : reply(200, APPOINTMENTS),
    });
    renderPage();
    await screen.findByRole('heading', { name: 'Appointment activity' });

    fireEvent.change(screen.getByLabelText('From'), {
      target: { name: 'from', value: '2026-11-10' },
    });
    fireEvent.change(screen.getByLabelText('To'), { target: { name: 'to', value: '2026-11-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show report' }));

    expect(
      await screen.findByText('The end date must be on or after the start date.'),
    ).toBeTruthy();
  });

  it('says when there is no data (FR-RPT-10)', async () => {
    api({ appointments: reply(200, { ...APPOINTMENTS, empty: true }) });
    renderPage();

    expect(await screen.findByText(/No data for this period/)).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).toBeNull();
  });
});

describe('CSV download', () => {
  it('has the same figures as the tables, quoted', () => {
    const csv = toCsv(APPOINTMENTS);
    expect(csv).toContain('"Appointment activity"');
    expect(csv).toContain('"By status"\r\n"Status","Appointments"\r\n"Confirmed","3"');
    expect(csv).toContain('"2026-11-02","5"');
  });

  it('stops a spreadsheet from running a name as a formula', () => {
    const csv = toCsv({
      ...APPOINTMENTS,
      byClinic: [{ ...APPOINTMENTS.byClinic[0], name: '=HYPERLINK("x")' }],
    });
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
