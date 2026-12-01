// Tests for the patient dashboard, appointment list and details (CC-51, UC-11, UC-19).
// The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import PatientDashboardPage from './PatientDashboardPage';
import MyAppointmentsPage from './MyAppointmentsPage';
import AppointmentDetailPage from './AppointmentDetailPage';
import StatusBadge from '../components/StatusBadge';
import { apiFetch } from '../api/client';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const appointment = (id, status, startsAt, extra = {}) => ({
  id,
  reference: `CC-2026-00000${id}`,
  status,
  startsAt,
  endsAt: startsAt,
  doctor: { id: 5, name: 'Dr. Kavindu Perera', specialisation: 'Cardiology' },
  clinic: { id: 1, name: 'ChronoCare Colombo Central', city: 'Colombo' },
  consultationType: 'In-person',
  service: 'General Consultation',
  ...extra,
});

// 04:00 UTC is 9:30 am in Sri Lanka.
const DASHBOARD = {
  upcoming: [
    appointment(1, 'Confirmed', '2026-12-01T04:00:00.000Z'),
    appointment(2, 'Rescheduled', '2026-12-03T10:30:00.000Z'),
  ],
  upcomingTotal: 2,
  previous: [appointment(3, 'Completed', '2026-11-02T04:30:00.000Z')],
  notifications: {
    unread: 1,
    items: [
      {
        id: 9,
        title: 'Booking confirmed',
        message: 'Appointment CC-2026-000001 is confirmed.',
        createdAt: '2026-11-20T04:00:00.000Z',
        read: false,
      },
      {
        id: 8,
        title: 'Reminder',
        message: 'Older message.',
        createdAt: '2026-11-01T04:00:00.000Z',
        read: true,
      },
    ],
  },
  services: [
    { id: 7, name: 'ECG Consultation' },
    { id: 8, name: 'Skin Assessment' },
  ],
};

function ShowLocation() {
  const { pathname, search } = useLocation();
  return <p>At {pathname + search}</p>;
}

function renderAt(path) {
  return render(
    <AuthContext.Provider value={{ user: { role: 'PATIENT', fullName: 'Kasun Silva' } }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/dashboard" element={<PatientDashboardPage />} />
          <Route path="/appointments" element={<MyAppointmentsPage />} />
          <Route path="/appointments/:appointmentId" element={<AppointmentDetailPage />} />
          <Route path="*" element={<ShowLocation />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('PatientDashboardPage', () => {
  it('TC-PDASH-01 TC-PDASH-02 TC-PDASH-03 TC-PDASH-04 welcomes the patient and lists upcoming then previous appointments (FR-PDASH-01 to 04)', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/dashboard');

    expect(await screen.findByRole('heading', { name: 'Welcome, Kasun' })).toBeTruthy();
    const upcoming = screen.getByRole('region', { name: 'Upcoming appointments' });
    const cards = within(upcoming).getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain('9:30 am');
    expect(cards[0].textContent).toContain('Dr. Kavindu Perera · Cardiology');
    expect(cards[0].textContent).toContain('ChronoCare Colombo Central · In-person');
    expect(cards[0].textContent).toContain('Confirmed');
    expect(cards[1].textContent).toContain('Rescheduled');

    const previous = screen.getByRole('region', { name: 'Previous appointments' });
    expect(within(previous).getByText('Completed')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/patients/me/dashboard');
  });

  it('TC-PDASH-08 opens an appointment’s details (FR-PDASH-08)', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/dashboard');

    const links = await screen.findAllByRole('link', { name: /View details/ });
    expect(links[0].getAttribute('href')).toBe('/appointments/1');
  });

  it('says so, with Find a doctor, when nothing is upcoming (FR-PDASH-09)', async () => {
    apiFetch.mockResolvedValue(reply(200, { ...DASHBOARD, upcoming: [], upcomingTotal: 0 }));
    renderAt('/dashboard');

    expect(await screen.findByText('You have no upcoming appointments.')).toBeTruthy();
    const upcoming = screen.getByRole('region', { name: 'Upcoming appointments' });
    expect(within(upcoming).getByRole('link', { name: 'Find a doctor' })).toBeTruthy();
  });

  it('shows notifications with the unread count and marks new ones (FR-PDASH-06)', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/dashboard');

    expect(await screen.findByRole('heading', { name: 'Notifications (1 new)' })).toBeTruthy();
    const items = within(screen.getByRole('region', { name: /Notifications/ })).getAllByRole(
      'listitem',
    );
    expect(within(items[0]).getByText('New')).toBeTruthy();
    expect(within(items[1]).queryByText('New')).toBeNull();
  });

  it('opens Find a doctor filtered by a service (FR-PDASH-07)', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/dashboard');

    fireEvent.click(await screen.findByRole('link', { name: 'ECG Consultation' }));
    expect(await screen.findByText('At /doctors?serviceId=7')).toBeTruthy();
  });

  it('links to Find a doctor and My profile (FR-PDASH-10)', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/dashboard');

    await screen.findByRole('heading', { name: 'Welcome, Kasun' });
    expect(screen.getByRole('link', { name: 'My profile' }).getAttribute('href')).toBe('/profile');
    expect(
      screen
        .getAllByRole('link', { name: 'Find a doctor' })
        .some((l) => l.getAttribute('href') === '/doctors'),
    ).toBe(true);
  });

  it('shows an error when the dashboard cannot be loaded', async () => {
    apiFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderAt('/dashboard');

    expect((await screen.findByRole('alert')).textContent).toMatch(/could not be loaded/);
  });
});

describe('MyAppointmentsPage', () => {
  it('lists previous appointments page by page', async () => {
    apiFetch.mockResolvedValue(
      reply(200, {
        appointments: [appointment(3, 'Cancelled', '2026-10-30T06:00:00.000Z')],
        total: 12,
        page: 1,
        pageSize: 10,
      }),
    );
    renderAt('/appointments?when=previous');

    expect(await screen.findByText('Cancelled')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/patients/me/appointments?when=previous&page=1');
    expect(screen.getByText('Page 1 of 2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/patients/me/appointments?when=previous&page=2'),
    );
  });

  it('switches between upcoming and previous', async () => {
    apiFetch.mockResolvedValue(reply(200, { appointments: [], total: 0, page: 1, pageSize: 10 }));
    renderAt('/appointments');

    expect(await screen.findByText('You have no upcoming appointments.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(await screen.findByText('You have no previous appointments.')).toBeTruthy();
  });
});

describe('AppointmentDetailPage', () => {
  const DETAIL = {
    ...appointment(1, 'Confirmed', '2026-12-01T04:00:00.000Z'),
    clinic: {
      id: 1,
      name: 'ChronoCare Colombo Central',
      city: 'Colombo',
      address: '100 Fictional Avenue',
      phone: '0110000000',
    },
    fee: 2500,
    reason: null,
    cancellationReason: null,
    upcoming: true,
  };

  it('TC-PDASH-08 shows the full details and how to change an upcoming appointment (FR-PDASH-08)', async () => {
    apiFetch.mockResolvedValue(reply(200, DETAIL));
    renderAt('/appointments/1');

    expect(await screen.findByText('CC-2026-000001')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/patients/me/appointments/1');
    expect(screen.getByText('100 Fictional Avenue, Colombo')).toBeTruthy();
    expect(screen.getByText('LKR 2,500.00, paid at the clinic')).toBeTruthy();
    expect(screen.getByRole('link', { name: '0110000000' }).getAttribute('href')).toBe(
      'tel:0110000000',
    );
  });

  it('TC-PDASH-08 does not offer changes for a past or cancelled appointment', async () => {
    apiFetch.mockResolvedValue(reply(200, { ...DETAIL, status: 'Cancelled', upcoming: false }));
    renderAt('/appointments/1');

    expect(await screen.findByText('Cancelled')).toBeTruthy();
    expect(screen.queryByText('Need to change this appointment?')).toBeNull();
  });

  it('says "not found" for an appointment that is not the patient’s', async () => {
    apiFetch.mockResolvedValue(reply(404, { error: { code: 'NOT_FOUND' } }));
    renderAt('/appointments/77');

    expect(await screen.findByRole('heading', { name: 'Appointment not found' })).toBeTruthy();
  });
});

describe('StatusBadge', () => {
  it.each([
    ['Pending', '#92400E'],
    ['Confirmed', '#166534'],
    ['Rescheduled', '#1E40AF'],
    ['Cancelled', '#991B1B'],
    ['Completed', '#334155'],
  ])('TC-PDASH-05 shows %s as a word in the style-guide colour (FR-PDASH-05)', (status, colour) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(status);
    expect(badge.className).toContain(colour);
  });
});
