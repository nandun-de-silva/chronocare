// Tests for the reception screens (CC-54). The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ReceptionDayPage from './ReceptionDayPage';
import ReceptionPatientsPage from './ReceptionPatientsPage';
import ReceptionBookPage from './ReceptionBookPage';
import ReceptionAppointmentPage from './ReceptionAppointmentPage';
import ReceptionSchedulesPage from './ReceptionSchedulesPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function renderAt(path, state) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <Routes>
        <Route path="/reception" element={<ReceptionDayPage />} />
        <Route path="/reception/patients" element={<ReceptionPatientsPage />} />
        <Route path="/reception/book/:patientId" element={<ReceptionBookPage />} />
        <Route
          path="/reception/appointments/:appointmentId"
          element={<ReceptionAppointmentPage />}
        />
        <Route path="/reception/schedules" element={<ReceptionSchedulesPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const row = (id, status, extra = {}) => ({
  id,
  reference: `CC-APT-${id}`,
  status,
  startsAt: '2026-11-27T03:30:00.000Z',
  endsAt: '2026-11-27T03:45:00.000Z',
  service: 'General Consultation',
  consultationType: 'In-person',
  patient: { id: id + 10, name: `Patient ${id}`, mobileNumber: '0771234567' },
  doctor: { id: 5, name: 'Kavindu Perera' },
  clinic: { id: 1, name: 'Colombo Central' },
  arrivedAt: null,
  canMarkArrived: status === 'Confirmed',
  canComplete: false,
  ...extra,
});

const DAY = {
  date: '2026-11-27',
  counts: { total: 2, arrived: 1, cancelled: 1 },
  openSupportRequests: 3,
  clinics: [{ id: 1, name: 'Colombo Central', phoneNumber: '011' }],
  doctors: [{ id: 5, name: 'Kavindu Perera', isActive: true }],
  appointments: [
    row(1, 'Confirmed'),
    row(2, 'Confirmed', { arrivedAt: '2026-11-27T03:20:00.000Z', canComplete: true }),
    row(3, 'Cancelled', { canMarkArrived: false }),
  ],
};

describe('day view (FR-REC-01, 02, 09, 10)', () => {
  it('shows counts, the arrival indicator and the right action per row', async () => {
    apiFetch.mockResolvedValue(reply(200, DAY));
    renderAt('/reception');

    expect(await screen.findByText(/3 open support requests/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Mark arrived' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Undo arrival' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Mark completed' })).toHaveLength(1);
    expect(screen.getByText('—')).toBeTruthy(); // a cancelled row has no arrival
  });

  it('marks arrival, reloads, and filters by doctor through the API', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, DAY))
      .mockResolvedValueOnce(reply(200, { data: { arrived: true } }))
      .mockResolvedValue(reply(200, DAY));
    renderAt('/reception');

    fireEvent.click(await screen.findByRole('button', { name: 'Mark arrived' }));
    expect(await screen.findByText(/Patient 1 marked as arrived/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/reception/appointments/1/arrival', { method: 'POST' });

    fireEvent.change(screen.getByLabelText('Doctor'), { target: { value: '5' } });
    await waitFor(() => expect(apiFetch.mock.lastCall[0]).toMatch(/doctorId=5/));
  });
});

describe('find patient and walk-in (FR-REC-03, 06)', () => {
  it('searches and offers Book; registers a walk-in', async () => {
    apiFetch
      .mockResolvedValueOnce(
        reply(200, {
          data: [
            {
              id: 7,
              name: 'Kamala Silva',
              mobileNumber: '0771234567',
              idNumber: '••••5678',
              accountSetUp: true,
              active: true,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        reply(201, {
          data: { id: 8, name: 'New Person', mobileNumber: '0779999999', message: 'x' },
        }),
      );
    renderAt('/reception/patients');

    fireEvent.change(screen.getByLabelText(/Name, phone, reference/), {
      target: { value: 'Kamala' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect((await screen.findByRole('link', { name: 'Book' })).getAttribute('href')).toBe(
      '/reception/book/7',
    );
    expect(screen.getByText(/••••5678/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Register walk-in' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New Person' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '0779999999' } });
    fireEvent.change(screen.getByLabelText('NIC number'), { target: { value: '199012345678' } });
    fireEvent.click(screen.getByLabelText(/seen the privacy notice/));
    fireEvent.click(screen.getByRole('button', { name: 'Register patient' }));

    expect(await screen.findByText(/New Person is registered/)).toBeTruthy();
    expect(apiFetch).toHaveBeenLastCalledWith('/reception/patients/walk-in', {
      method: 'POST',
      body: {
        fullName: 'New Person',
        email: 'new@example.com',
        mobileNumber: '0779999999',
        nicNumber: '199012345678',
        privacyConsent: true,
      },
    });
  });
});

describe('book for a patient (FR-REC-04, 05)', () => {
  it('picks a doctor and a free time, then books', async () => {
    apiFetch
      .mockResolvedValueOnce(
        reply(200, {
          data: [
            {
              id: 5,
              name: 'Kavindu Perera',
              specialisation: 'Cardiology',
              clinics: [{ id: 1, name: 'Colombo Central' }],
              services: [{ id: 3, name: 'ECG' }],
              consultationTypes: [{ id: 2, name: 'In-person' }],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        reply(200, {
          data: [
            {
              id: 70,
              startsAt: '2026-12-02T03:30:00.000Z',
              endsAt: '2026-12-02T03:45:00.000Z',
              clinic: { id: 1, name: 'Colombo Central' },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        reply(201, {
          data: {
            id: 99,
            reference: 'CC-APT-99',
            status: 'Confirmed',
            startsAt: '2026-12-02T03:30:00.000Z',
          },
        }),
      )
      .mockResolvedValue(reply(200, { data: { ...row(99, 'Confirmed'), canChange: true } }));
    renderAt('/reception/book/7', { patient: { id: 7, name: 'Kamala Silva' } });

    fireEvent.change(await screen.findByLabelText('Doctor'), { target: { value: '5' } });
    fireEvent.click(await screen.findByRole('button', { name: '9:00 am' }));
    fireEvent.click(screen.getByRole('button', { name: /^Book / }));

    expect(await screen.findByText(/Booked CC-APT-99 for Kamala Silva/)).toBeTruthy();
    expect(apiFetch.mock.calls[1][0]).toMatch(/\/doctors\/5\/availability\?.*clinicId=1/);
    expect(apiFetch).toHaveBeenCalledWith('/reception/appointments', {
      method: 'POST',
      body: { patientId: 7, timeSlotId: 70, serviceId: 3, consultationTypeId: 2 },
    });
  });
});

describe('one appointment (FR-REC-07, 08)', () => {
  it('cancel needs a reason and uses the general cancel route', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: { ...row(4, 'Confirmed'), canChange: true } }))
      .mockResolvedValueOnce(reply(200, { id: 4, status: 'Cancelled' }))
      .mockResolvedValue(reply(200, { data: row(4, 'Cancelled', { canMarkArrived: false }) }));
    renderAt('/reception/appointments/4');

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    const confirm = screen.getAllByRole('button', { name: 'Cancel appointment' }).at(-1);
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Reason (required)'), {
      target: { value: 'Patient phoned' },
    });
    fireEvent.click(confirm);

    expect(await screen.findByText(/Appointment cancelled/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/appointments/4/cancel', {
      method: 'POST',
      body: { reason: 'Patient phoned' },
    });
  });
});

describe('schedules (FR-REC-11)', () => {
  it('shows sessions with free and booked slots and no edit controls', async () => {
    apiFetch.mockResolvedValueOnce(
      reply(200, {
        date: '2026-11-27',
        sessions: [
          {
            id: 1,
            startsAt: '2026-11-27T03:30:00.000Z',
            endsAt: '2026-11-27T04:00:00.000Z',
            clinic: { id: 1, name: 'Colombo Central' },
            doctor: { id: 5, name: 'Kavindu Perera' },
            slots: [
              { id: 10, startsAt: '2026-11-27T03:30:00.000Z', free: true },
              { id: 11, startsAt: '2026-11-27T03:45:00.000Z', free: false },
            ],
          },
        ],
      }),
    );
    renderAt('/reception/schedules');
    expect(await screen.findByText('1 of 2 slots free', { exact: false })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
