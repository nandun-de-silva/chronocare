// Tests for the doctor screens (CC-106; CC-3 FR-DOC-01 to 05, 07, 08). The API is a fake
// (apiFetch is mocked); the server's own checks are in server/tests.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import DoctorDashboardPage from './DoctorDashboardPage';
import DoctorAppointmentPage from './DoctorAppointmentPage';
import RequireRole from '../../auth/RequireRole.jsx';
import { AuthContext } from '../../auth/auth-context';
import { apiFetch } from '../../api/client';
import { completeAppointmentPath } from './doctor-api';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function renderAt(path, role = 'DOCTOR') {
  return render(
    <AuthContext.Provider value={{ user: { role, fullName: 'Test User' } }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/doctor"
            element={
              <RequireRole roles={['DOCTOR']}>
                <DoctorDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/doctor/appointments/:appointmentId"
            element={
              <RequireRole roles={['DOCTOR']}>
                <DoctorAppointmentPage />
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const row = (id, status, startsAt, extra = {}) => ({
  id,
  reference: `CC-APT-${id}`,
  status,
  serviceName: 'General Consultation',
  consultationType: { id: 1, name: 'In-person' },
  patient: { id: id + 100, name: `Patient ${id}` },
  timeSlot: { startsAt, endsAt: startsAt },
  clinic: { id: 1, name: 'Colombo Central', address: '1 Main St', city: 'Colombo' },
  ...extra,
});

const DASHBOARD = {
  date: '2026-12-01',
  counts: { today: 2, thisWeek: 5 },
  todayAppointments: [
    row(1, 'Confirmed', '2026-12-01T03:30:00.000Z'),
    row(2, 'Cancelled', '2026-12-01T04:00:00.000Z'),
    row(3, 'Rescheduled', '2026-12-01T04:30:00.000Z'),
  ],
  upcomingAppointments: [
    row(4, 'Confirmed', '2026-12-03T03:30:00.000Z', {
      clinic: { id: 2, name: 'Kandy Clinic', address: '2 Hill St', city: 'Kandy' },
    }),
  ],
  filters: { from: null, to: null, clinicId: null },
};

const DETAIL = {
  ...row(25, 'Confirmed', '2026-11-20T03:30:00.000Z'),
  patient: { id: 7, name: 'Nimal Silva', mobileNumber: '0771234567' },
  reason: 'Chest pain for two days',
  previousAppointments: [
    {
      id: 20,
      reference: 'CC-APT-20',
      status: 'Completed',
      startsAt: '2026-10-01T03:30:00.000Z',
      clinicName: 'Colombo Central',
    },
  ],
  hasNote: false,
  canComplete: true,
  canAddNote: false,
};

describe('DoctorDashboardPage', () => {
  it('TC-DOC-01 TC-DOC-07 shows the counts and today’s appointments in the order given', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/doctor');

    const today = await screen.findByRole('region', { name: 'Today' });
    const items = within(today).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining('Patient 1'),
      expect.stringContaining('Patient 2'),
      expect.stringContaining('Patient 3'),
    ]);
    const counts = screen.getByLabelText('Appointment counts');
    expect(counts.textContent).toContain('Today2');
    expect(counts.textContent).toContain('This week5');
    expect(apiFetch).toHaveBeenCalledWith('/doctors/me/dashboard');
  });

  it('TC-DOC-08 marks cancelled and rescheduled appointments and offers no Open for a cancelled one', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/doctor');

    const today = await screen.findByRole('region', { name: 'Today' });
    const [active, cancelled, rescheduled] = within(today).getAllByRole('listitem');
    expect(within(active).getByRole('link', { name: /Open/ })).toBeTruthy();
    expect(cancelled.textContent).toContain('Cancelled: not an active booking');
    expect(within(cancelled).queryByRole('link')).toBeNull();
    expect(rescheduled.textContent).toContain('Rescheduled: check the new time');
  });

  it('TC-DOC-02 filters upcoming appointments by date range and clinic', async () => {
    apiFetch.mockResolvedValue(reply(200, DASHBOARD));
    renderAt('/doctor');
    await screen.findByRole('region', { name: 'Upcoming' });

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-02' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-09' } });
    fireEvent.change(screen.getByLabelText('Clinic'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenLastCalledWith(
        '/doctors/me/dashboard?from=2026-12-02&to=2026-12-09&clinicId=2',
      ),
    );
  });

  it('TC-DOC-02 shows the server’s message for a wrong date range', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, DASHBOARD))
      .mockResolvedValueOnce(
        reply(400, { error: { message: 'The end date must be on or after the start date.' } }),
      );
    renderAt('/doctor');
    await screen.findByRole('region', { name: 'Upcoming' });

    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect((await screen.findByRole('alert')).textContent).toContain('on or after the start date');
  });

  it('TC-RBAC-07 a patient, receptionist or administrator cannot open the doctor pages', () => {
    for (const role of ['PATIENT', 'RECEPTIONIST', 'ADMIN']) {
      renderAt('/doctor', role);
      expect(screen.getByRole('heading', { name: 'Access denied' })).toBeTruthy();
      cleanup();
    }
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe('DoctorAppointmentPage', () => {
  it('TC-DOC-03 shows only the permitted details and earlier visits with this doctor', async () => {
    apiFetch.mockResolvedValue(reply(200, { data: DETAIL }));
    renderAt('/doctor/appointments/25');

    expect(await screen.findByRole('heading', { name: 'Nimal Silva' })).toBeTruthy();
    expect(screen.getByText('0771234567')).toBeTruthy();
    expect(screen.getByText('Chest pain for two days')).toBeTruthy();
    const earlier = screen.getByRole('region', { name: 'Earlier visits with you' });
    expect(within(earlier).getAllByRole('listitem')).toHaveLength(1);
    expect(apiFetch).toHaveBeenCalledWith('/doctors/me/appointments/25');
  });

  it('TC-DOC-04 marks the appointment Completed and reloads it', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: DETAIL }))
      .mockResolvedValueOnce(reply(200, { success: true, data: { id: 25, status: 'Completed' } }))
      .mockResolvedValueOnce(
        reply(200, {
          data: { ...DETAIL, status: 'Completed', canComplete: false, canAddNote: true },
        }),
      );
    renderAt('/doctor/appointments/25');

    fireEvent.click(await screen.findByRole('button', { name: 'Mark as Completed' }));

    expect((await screen.findByRole('status')).textContent).toContain('Marked as Completed.');
    expect(apiFetch).toHaveBeenCalledWith(completeAppointmentPath(25), {
      method: 'POST',
    });
    expect(await screen.findByRole('button', { name: 'Save note' })).toBeTruthy();
  });

  it('TC-DOC-04 shows why Complete was refused', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, { data: DETAIL })).mockResolvedValueOnce(
      reply(409, {
        error: { message: 'An appointment cannot be completed before its start time.' },
      }),
    );
    renderAt('/doctor/appointments/25');

    fireEvent.click(await screen.findByRole('button', { name: 'Mark as Completed' }));

    expect((await screen.findByRole('alert')).textContent).toContain('before its start time');
  });

  it('TC-DOC-05 saves a private note for a Completed appointment', async () => {
    const completed = { ...DETAIL, status: 'Completed', canComplete: false, canAddNote: true };
    const note = { id: 40, notes: 'Rest and fluids.', diagnosis: null, treatment: null };
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: completed }))
      .mockResolvedValueOnce(reply(201, { success: true, data: note }))
      .mockResolvedValueOnce(
        reply(200, { data: { ...completed, hasNote: true, canAddNote: false } }),
      );
    renderAt('/doctor/appointments/25');

    fireEvent.change(await screen.findByLabelText('Notes'), {
      target: { value: 'Rest and fluids.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect((await screen.findByRole('status')).textContent).toContain('Note saved.');
    expect(apiFetch).toHaveBeenCalledWith('/appointments/25/consultation-notes', {
      method: 'POST',
      body: { notes: 'Rest and fluids.' },
    });
    expect(await screen.findByText('Rest and fluids.')).toBeTruthy();
  });

  it('TC-DOC-05 shows the message under the notes field when the server refuses it', async () => {
    const completed = { ...DETAIL, status: 'Completed', canComplete: false, canAddNote: true };
    apiFetch.mockResolvedValueOnce(reply(200, { data: completed })).mockResolvedValueOnce(
      reply(400, {
        error: { message: 'Check the note.', fields: { notes: ['Enter the consultation notes.'] } },
      }),
    );
    renderAt('/doctor/appointments/25');

    fireEvent.click(await screen.findByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Enter the consultation notes.')).toBeTruthy();
  });

  it('TC-SEC-DATA-03 fetches an existing note only when the doctor asks to see it', async () => {
    const withNote = { ...DETAIL, status: 'Completed', canComplete: false, hasNote: true };
    apiFetch.mockResolvedValueOnce(reply(200, { data: withNote })).mockResolvedValueOnce(
      reply(200, {
        data: { id: 40, notes: 'Rest and fluids.', diagnosis: 'Viral fever', treatment: null },
      }),
    );
    renderAt('/doctor/appointments/25');

    const show = await screen.findByRole('button', { name: 'Show note' });
    expect(apiFetch).toHaveBeenCalledTimes(1); // not read yet: every read is audited
    fireEvent.click(show);

    expect(await screen.findByText('Viral fever')).toBeTruthy();
    expect(apiFetch).toHaveBeenLastCalledWith('/appointments/25/consultation-notes', undefined);
  });

  it('TC-RBAC-07 shows "not found" for an appointment that is not the doctor’s (404)', async () => {
    apiFetch.mockResolvedValue(reply(404, { error: { code: 'APPOINTMENT_NOT_FOUND' } }));
    renderAt('/doctor/appointments/99');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'We could not find this appointment in your list.',
    );
  });
});
