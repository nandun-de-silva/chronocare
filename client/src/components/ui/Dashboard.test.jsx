// Tests for the dashboard pieces (CC-120) and the admin dashboard that uses them.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { DashboardHero, StatCards, WelcomeLine } from './Dashboard';
import PatientDashboardPage from '../../pages/PatientDashboardPage';
import AdminPage from '../../pages/AdminPage';
import { AuthContext } from '../../auth/auth-context';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (body, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });

describe('dashboard pieces (CC-120)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('the welcome line names the person and their role', () => {
    render(<WelcomeLine user={{ fullName: 'Ishara Fernando', role: 'RECEPTIONIST' }} />);
    expect(screen.getByText(/Signed in as/).textContent).toBe(
      'Signed in as Ishara Fernando · Receptionist',
    );
  });

  it('shows nothing when nobody is signed in', () => {
    const { container } = render(<WelcomeLine user={null} />);
    expect(container.textContent).toBe('');
  });

  it('each number card keeps its label and value together in a named list', () => {
    render(
      <StatCards
        label="Appointment counts"
        items={[
          { label: 'Today', value: 2 },
          { label: 'This week', value: 5 },
        ]}
      />,
    );
    const list = screen.getByLabelText('Appointment counts');
    expect(list.tagName).toBe('DL');
    expect(list.textContent).toBe('Today2This week5');
  });

  it('the admin dashboard shows the welcome line, the open support requests and the status numbers', async () => {
    apiFetch.mockImplementation(async (path) =>
      path === '/admin/system-status'
        ? reply({ auditFailures: 0, uptimeSeconds: 600 })
        : reply({ items: [], total: 4, open: 4, page: 1, pageSize: 20 }),
    );
    render(
      <AuthContext.Provider value={{ user: { fullName: 'Admin Testuser', role: 'ADMIN' } }}>
        <MemoryRouter>
          <AdminPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    const cards = screen.getByLabelText('Key numbers');
    await vi.waitFor(() => expect(cards.textContent).toContain('API running for10 min'));
    expect(cards.textContent).toContain('Open support requests4');
    expect(cards.textContent).toContain('Audit-log write failures0');
    expect(apiFetch).toHaveBeenCalledWith('/support/staff/requests?status=OPEN&page=1');
    expect(screen.getByText(/Signed in as/).textContent).toContain('Administrator');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /^User accounts/ }).getAttribute('href')).toBe(
      '/admin/users',
    );
  });

  it('the admin dashboard still works when the numbers cannot be loaded', async () => {
    apiFetch.mockResolvedValue(reply({}, false));
    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('The system status could not be loaded.')).toBeTruthy();
    expect(screen.getByLabelText('Key numbers').textContent).toContain('Open support requests–');
    expect(screen.getByRole('link', { name: /^Reports/ })).toBeTruthy();
  });

  it('the dashboard hero has the one h1, the welcome line and a decorative illustration', () => {
    render(
      <DashboardHero
        title="My appointments"
        user={{ fullName: 'Ezra Testwood', role: 'DOCTOR' }}
      />,
    );
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'My appointments',
    ]);
    expect(screen.getByText(/Signed in as/).textContent).toContain('Doctor');
    const svgs = [...document.querySelectorAll('svg')];
    expect(svgs.length).toBeGreaterThan(0);
    expect(svgs.every((svg) => svg.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('the patient dashboard shows the first upcoming appointment as the next appointment', async () => {
    const appt = (id, startsAt) => ({
      id,
      startsAt,
      status: 'Confirmed',
      reference: `CC-2026-00000${id}`,
      doctor: { id: 5, name: 'Dr. Kavindu Perera', specialisation: 'Cardiology' },
      clinic: { id: 1, name: 'ChronoCare Colombo Central' },
      consultationType: 'In-person',
    });
    apiFetch.mockResolvedValue(
      reply({
        upcoming: [appt(4, '2026-12-20T04:00:00.000Z'), appt(5, '2026-12-22T04:00:00.000Z')],
        upcomingTotal: 2,
        previous: [],
        notifications: { unread: 1, items: [] },
        services: [],
      }),
    );
    render(
      <AuthContext.Provider value={{ user: { fullName: 'Kasun Silva', role: 'PATIENT' } }}>
        <MemoryRouter>
          <PatientDashboardPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    const next = await screen.findByLabelText('Your next appointment');
    expect(next.textContent).toContain('Dr. Kavindu Perera · ChronoCare Colombo Central');
    expect(next.textContent).toContain('Confirmed');
    expect(screen.getByRole('link', { name: 'Open this appointment' }).getAttribute('href')).toBe(
      '/appointments/4',
    );
    expect(screen.getByLabelText('Your numbers').textContent).toContain('Upcoming bookings2');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
