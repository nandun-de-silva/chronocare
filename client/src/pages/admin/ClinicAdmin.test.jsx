// Tests for the clinic pages and the doctor schedule page (CC-55, UC-42, UC-44).
// The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ClinicsPage from './ClinicsPage';
import ClinicFormPage from './ClinicFormPage';
import DoctorSchedulePage from './DoctorSchedulePage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

// Answers by method and path, so the order of the page's requests does not matter.
function api(routes) {
  apiFetch.mockImplementation(async (path, options = {}) => {
    const key = `${options.method || 'GET'} ${path.split('?')[0]}`;
    const answer = routes[key];
    if (!answer) throw new Error(`unexpected ${key}`);
    return typeof answer === 'function' ? answer(options, path) : answer;
  });
}
const calls = (key) =>
  apiFetch.mock.calls.filter(
    ([path, o = {}]) => `${o.method || 'GET'} ${path.split('?')[0]}` === key,
  );

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/clinics" element={<ClinicsPage />} />
        <Route path="/admin/clinics/new" element={<ClinicFormPage />} />
        <Route path="/admin/clinics/:id" element={<ClinicFormPage />} />
        <Route path="/admin/doctors/:id/schedule" element={<DoctorSchedulePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const HOURS = [0, 1, 2, 3, 4, 5, 6].map((weekday) =>
  weekday === 0
    ? { weekday, isClosed: true, opensAt: null, closesAt: null }
    : { weekday, isClosed: false, opensAt: '08:00', closesAt: '17:00' },
);

const KANDY = {
  id: 2,
  name: 'ChronoCare Kandy',
  address: '12 Fictional Road',
  city: 'Kandy',
  phoneNumber: '0812345678',
  email: 'kandy@chronocare.test',
  status: 'ACTIVE',
  openingHours: HOURS,
  doctors: [{ id: 5, fullName: 'Nimal Perera' }],
  futureAppointments: 0,
  sessionsOutsideHours: 0,
};

describe('ClinicsPage', () => {
  it('lists clinics and filters by status (FR-ADM-14)', async () => {
    api({
      'GET /admin/clinics': reply(200, [
        { ...KANDY, doctorCount: 3 },
        { ...KANDY, id: 3, name: 'Old Clinic', status: 'DEACTIVATED', doctorCount: 0 },
      ]),
    });
    renderAt('/admin/clinics');

    const table = await screen.findByRole('table');
    expect(within(table).getByText('ChronoCare Kandy')).toBeTruthy();
    expect(within(table).getByText('Deactivated')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'DEACTIVATED' } });
    await waitFor(() =>
      expect(apiFetch.mock.calls.some(([p]) => p.includes('status=DEACTIVATED'))).toBe(true),
    );
  });
});

describe('ClinicFormPage', () => {
  it('adds a clinic with its weekly opening hours (FR-ADM-13)', async () => {
    api({
      'POST /admin/clinics': reply(201, KANDY),
      'GET /admin/clinics/2': reply(200, KANDY),
    });
    renderAt('/admin/clinics/new');

    fireEvent.change(screen.getByLabelText('Clinic name (required)'), {
      target: { name: 'name', value: 'ChronoCare Kandy' },
    });
    fireEvent.change(screen.getByLabelText('Saturday closes'), { target: { value: '13:00' } });
    fireEvent.click(screen.getByLabelText('Saturday closed'));
    fireEvent.click(screen.getByLabelText('Saturday closed')); // open again
    fireEvent.click(screen.getByRole('button', { name: 'Add clinic' }));

    await waitFor(() => expect(calls('POST /admin/clinics')).toHaveLength(1));
    const body = calls('POST /admin/clinics')[0][1].body;
    expect(body.name).toBe('ChronoCare Kandy');
    expect(body.openingHours).toHaveLength(7);
    expect(body.openingHours.find((d) => d.weekday === 0)).toEqual({ weekday: 0, isClosed: true });
    expect(body.openingHours.find((d) => d.weekday === 6)).toEqual({
      weekday: 6,
      isClosed: false,
      opensAt: '08:00',
      closesAt: '13:00',
    });
    expect(await screen.findByText(/Clinic added/)).toBeTruthy();
  });

  it('shows the messages the API gives (UC-42 7a)', async () => {
    api({
      'POST /admin/clinics': reply(400, {
        error: {
          message: 'Please correct the highlighted fields.',
          fields: {
            phoneNumber: ['Enter a phone number like 0112345678'],
            openingHours: ['Tuesday: the closing time must be after the opening time'],
          },
        },
      }),
    });
    renderAt('/admin/clinics/new');

    fireEvent.click(screen.getByRole('button', { name: 'Add clinic' }));

    expect(await screen.findByText('Enter a phone number like 0112345678')).toBeTruthy();
    expect(
      screen.getByText('Tuesday: the closing time must be after the opening time'),
    ).toBeTruthy();
  });

  it('sends only what changed', async () => {
    api({
      'GET /admin/clinics/2': reply(200, KANDY),
      'PATCH /admin/clinics/2': reply(200, { ...KANDY, city: 'Kandy City' }),
    });
    renderAt('/admin/clinics/2');

    fireEvent.change(await screen.findByLabelText('City (required)'), {
      target: { name: 'city', value: 'Kandy City' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(calls('PATCH /admin/clinics/2')).toHaveLength(1));
    expect(calls('PATCH /admin/clinics/2')[0][1].body).toEqual({ city: 'Kandy City' });
  });

  it('before deactivating, lists future appointments and offers only OTHER clinics (UC-42 3a)', async () => {
    api({
      'GET /admin/clinics/2': reply(200, { ...KANDY, futureAppointments: 1 }),
      'GET /admin/clinics/2/affected-appointments': reply(200, [
        {
          id: 50,
          reference: 'CC-2099-000050',
          status: 'Confirmed',
          startsAt: '2099-01-05T03:30:00.000Z',
          patientName: 'A Patient',
          clinic: { id: 2, name: 'ChronoCare Kandy' },
          doctor: { id: 5, fullName: 'Nimal Perera' },
        },
      ]),
      'GET /admin/appointments/50/reassign-options': reply(200, []),
    });
    renderAt('/admin/clinics/2');

    expect(await screen.findByText(/still has 1 future appointment/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Reassign' }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith(
        '/admin/appointments/50/reassign-options?excludeClinicId=2',
      ),
    );
  });

  it('deactivates after confirmation when no future appointments remain', async () => {
    api({
      'GET /admin/clinics/2': reply(200, KANDY),
      'POST /admin/clinics/2/deactivate': reply(200, { ...KANDY, status: 'DEACTIVATED' }),
    });
    renderAt('/admin/clinics/2');

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate clinic' }));

    expect(await screen.findByText('✓ Clinic deactivated.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reactivate clinic' })).toBeTruthy();
  });
});

describe('DoctorSchedulePage', () => {
  const SCHEDULE = {
    doctor: { id: 5, fullName: 'Nimal Perera', isActive: true },
    clinics: [{ id: 2, name: 'ChronoCare Kandy', openingHours: HOURS }],
    from: '2099-01-05',
    to: '2099-02-01',
    sessions: [
      {
        id: 40,
        clinic: { id: 2, name: 'ChronoCare Kandy' },
        date: '2099-01-05',
        startTime: '09:00',
        endTime: '10:00',
        slotLength: 15,
        slotCount: 4,
        bookedCount: 1,
        canChange: true,
      },
    ],
  };

  it('shows the sessions with how many slots are booked', async () => {
    api({ 'GET /admin/doctors/5/sessions': reply(200, SCHEDULE) });
    renderAt('/admin/doctors/5/schedule');

    expect(await screen.findByText('Schedule: Dr Nimal Perera')).toBeTruthy();
    expect(
      screen.getByText(/09:00-10:00 · ChronoCare Kandy · 15-minute slots · 1 of 4 booked/),
    ).toBeTruthy();
  });

  it("adds a session and shows the clinic's opening hours for the chosen day (UC-44)", async () => {
    api({
      'GET /admin/doctors/5/sessions': reply(200, SCHEDULE),
      'POST /admin/sessions': reply(201, {}),
    });
    renderAt('/admin/doctors/5/schedule');

    fireEvent.click(await screen.findByRole('button', { name: 'Add session' }));
    fireEvent.change(screen.getByLabelText('Date'), {
      target: { name: 'date', value: '2099-01-05' },
    });
    expect(screen.getByText('ChronoCare Kandy on Mondays: 08:00-17:00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save session' }));

    await waitFor(() => expect(calls('POST /admin/sessions')).toHaveLength(1));
    expect(calls('POST /admin/sessions')[0][1].body).toEqual({
      doctorId: 5,
      clinicId: 2,
      date: '2099-01-05',
      startTime: '09:00',
      endTime: '12:00',
      slotLength: 15,
    });
    expect(await screen.findByText(/Session added/)).toBeTruthy();
  });

  it('shows which session it clashes with (FR-ADM-17)', async () => {
    const message =
      "This clashes with the doctor's session at ChronoCare Colombo on Mon 5 Jan 2099, 09:30-11:00.";
    api({
      'GET /admin/doctors/5/sessions': reply(200, SCHEDULE),
      'POST /admin/sessions': reply(409, {
        error: { code: 'SESSION_OVERLAP', message, fields: { startTime: [message] } },
      }),
    });
    renderAt('/admin/doctors/5/schedule');

    fireEvent.click(await screen.findByRole('button', { name: 'Add session' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save session' }));

    expect((await screen.findByRole('alert')).textContent).toContain('ChronoCare Colombo');
  });

  it('protects booked slots: shows the affected appointments and lets the change be tried again (FR-ADM-19)', async () => {
    let attempts = 0;
    api({
      'GET /admin/doctors/5/sessions': reply(200, SCHEDULE),
      'POST /admin/sessions/40/remove': () => {
        attempts += 1;
        return attempts === 1
          ? reply(409, {
              error: {
                code: 'BOOKED_SLOTS_AFFECTED',
                message: 'This change would remove 1 booked appointment(s).',
                details: { affectedAppointments: [{ appointment: { id: 901 } }] },
              },
            })
          : reply(200, { message: 'Session removed.' });
      },
      'GET /admin/sessions/40/affected-appointments': reply(200, []),
    });
    renderAt('/admin/doctors/5/schedule');

    fireEvent.click(await screen.findByRole('button', { name: /Remove the session/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove' }));

    expect(await screen.findByText(/would remove 1 booked appointment/)).toBeTruthy();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith(
        '/admin/sessions/40/affected-appointments?appointmentIds=901',
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try the change again' }));
    expect(await screen.findByText(/Session removed/)).toBeTruthy();
    expect(attempts).toBe(2);
  });

  it('says the doctor needs an active clinic first (UC-44 2a)', async () => {
    api({
      'GET /admin/doctors/5/sessions': reply(200, { ...SCHEDULE, clinics: [], sessions: [] }),
    });
    renderAt('/admin/doctors/5/schedule');

    expect(await screen.findByText(/not linked to an active clinic yet/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add session' })).toBeNull();
  });
});
