// Tests for the doctor pages (CC-45, UC-39, UC-40, UC-43).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import DoctorsPage from './DoctorsPage';
import DoctorFormPage from './DoctorFormPage';
import LookupListsPage from './LookupListsPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const OPTIONS = {
  specialisations: [
    { id: 1, name: 'Cardiology' },
    { id: 2, name: 'Dermatology' },
  ],
  clinics: [
    { id: 1, name: 'Colombo' },
    { id: 2, name: 'Kandy' },
  ],
  services: [
    { id: 3, name: 'Heart Assessment', specialisationId: 1 },
    { id: 5, name: 'Skin Assessment', specialisationId: 2 },
  ],
  consultationTypes: [{ id: 1, name: 'In-person' }],
};
const NIMAL = {
  id: 5,
  userId: 40,
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  mobileNumber: '0771234567',
  slmcNumber: 'SLMC-12345',
  status: 'ACTIVE',
  locked: false,
  specialisation: { id: 1, name: 'Cardiology' },
  clinics: [{ id: 1, name: 'Colombo' }],
  services: [{ id: 3, name: 'Heart Assessment' }],
  consultationTypes: [{ id: 1, name: 'In-person' }],
  futureAppointments: 0,
};
const APPOINTMENT = {
  id: 300,
  reference: 'CC-2026-000300',
  status: 'Confirmed',
  startsAt: '2026-11-20T04:00:00.000Z',
  endsAt: '2026-11-20T04:30:00.000Z',
  patientName: 'Kamala Silva',
  clinic: { id: 1, name: 'Colombo' },
  doctor: { id: 5, fullName: 'Nimal Perera' },
};

// Answers by method and path, so the order of the page's requests does not matter.
function api(routes) {
  apiFetch.mockImplementation(async (path, options = {}) => {
    const key = `${options.method || 'GET'} ${path.split('?')[0]}`;
    const answer = routes[key];
    if (!answer) throw new Error(`unexpected ${key}`);
    return typeof answer === 'function' ? answer(options) : answer;
  });
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/doctors" element={<DoctorsPage />} />
        <Route path="/admin/doctors/new" element={<DoctorFormPage />} />
        <Route path="/admin/doctors/:id" element={<DoctorFormPage />} />
        <Route path="/admin/lists" element={<LookupListsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('DoctorsPage', () => {
  it('lists doctors with specialisation, SLMC number, clinic and status', async () => {
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'GET /admin/doctors': reply(200, {
        doctors: [NIMAL, { ...NIMAL, id: 6, fullName: 'Sunil Dias', status: 'DEACTIVATED' }],
        total: 2,
        page: 1,
        pageSize: 20,
      }),
    });
    renderAt('/admin/doctors');

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Dr Nimal Perera')).toBeTruthy();
    expect(within(table).getAllByText('SLMC-12345')).toHaveLength(2);
    expect(within(table).getByText('Deactivated')).toBeTruthy();
    expect(screen.getByText('Showing 1–2 of 2')).toBeTruthy();
  });
});

describe('DoctorFormPage', () => {
  it('Add doctor has no password field, shows the services of the chosen specialisation and sends the form', async () => {
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'POST /admin/doctors': reply(201, { ...NIMAL }),
      'GET /admin/doctors/5': reply(200, NIMAL),
    });
    renderAt('/admin/doctors/new');

    const nameInput = await screen.findByLabelText(/Full name/);
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    // CC-129: the hint says not to type "Dr", and is read out with the field.
    const hint = document.getElementById(nameInput.getAttribute('aria-describedby'));
    expect(hint.textContent).toBe("Without 'Dr': it is added automatically.");
    const set = (label, value) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    set(/Full name/, 'Nimal Perera');
    set(/Email address/, 'nimal@example.com');
    set(/Mobile number/, '0771234567');
    set(/SLMC registration number/, 'SLMC-12345');
    set(/Specialisation/, '1');
    expect(screen.getByLabelText('Heart Assessment')).toBeTruthy();
    expect(screen.queryByLabelText('Skin Assessment')).toBeNull();
    fireEvent.click(screen.getByLabelText('Colombo'));
    fireEvent.click(screen.getByLabelText('Heart Assessment'));
    fireEvent.click(screen.getByLabelText('In-person'));
    fireEvent.click(screen.getByRole('button', { name: 'Add doctor and send setup link' }));

    expect((await screen.findByRole('status')).textContent).toContain('setup link has been sent');
    expect(apiFetch).toHaveBeenCalledWith('/admin/doctors', {
      method: 'POST',
      body: {
        fullName: 'Nimal Perera',
        email: 'nimal@example.com',
        mobileNumber: '0771234567',
        slmcNumber: 'SLMC-12345',
        specialisationId: 1,
        clinicIds: [1],
        serviceIds: [3],
        consultationTypeIds: [1],
      },
    });
  });

  it('shows the API’s message under the field for a duplicate SLMC number', async () => {
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'POST /admin/doctors': reply(409, {
        error: {
          code: 'SLMC_TAKEN',
          message: 'This SLMC number is already used by another doctor.',
          fields: { slmcNumber: ['This SLMC number is already used by another doctor.'] },
        },
      }),
    });
    renderAt('/admin/doctors/new');

    fireEvent.click(await screen.findByRole('button', { name: 'Add doctor and send setup link' }));

    expect((await screen.findByRole('alert')).textContent).toContain('already used');
    expect(screen.getAllByText(/already used by another doctor/)).toHaveLength(2);
  });

  it('edit sends only what changed', async () => {
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'GET /admin/doctors/5': reply(200, NIMAL),
      'PATCH /admin/doctors/5': reply(200, { ...NIMAL, mobileNumber: '0712223334' }),
    });
    renderAt('/admin/doctors/5');

    fireEvent.change(await screen.findByLabelText(/Mobile number/), {
      target: { value: '0712223334' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await screen.findByRole('status')).textContent).toContain('Changes saved');
    expect(apiFetch).toHaveBeenCalledWith('/admin/doctors/5', {
      method: 'PATCH',
      body: { mobileNumber: '0712223334' },
    });
  });

  it('with future appointments, shows them instead of the Deactivate button, and can cancel one', async () => {
    let remaining = [APPOINTMENT];
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'GET /admin/doctors/5': () => reply(200, { ...NIMAL, futureAppointments: remaining.length }),
      'GET /admin/doctors/5/affected-appointments': () => reply(200, remaining),
      'POST /admin/appointments/300/cancel': () => {
        remaining = [];
        return reply(200, { message: 'Appointment cancelled.' });
      },
    });
    renderAt('/admin/doctors/5');

    expect(await screen.findByText(/still has 1 future appointment/)).toBeTruthy();
    expect(await screen.findByText(/Patient: Kamala Silva/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel appointment' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel CC-2026-000300' }));

    expect(await screen.findByRole('button', { name: 'Deactivate' })).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/admin/appointments/300/cancel', {
      method: 'POST',
      body: { expectedStatus: 'Confirmed' },
    });
  });

  it('asks before deactivating, then calls the API', async () => {
    api({
      'GET /admin/doctors/options': reply(200, OPTIONS),
      'GET /admin/doctors/5': reply(200, NIMAL),
      'POST /admin/doctors/5/deactivate': reply(200, { ...NIMAL, status: 'DEACTIVATED' }),
    });
    renderAt('/admin/doctors/5');

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    expect(screen.getByText(/hidden from patients and cannot log in/)).toBeTruthy();
    expect(apiFetch).not.toHaveBeenCalledWith('/admin/doctors/5/deactivate', expect.anything());
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate doctor' }));

    expect((await screen.findByRole('status')).textContent).toContain('Doctor deactivated.');
    expect(screen.getByRole('button', { name: 'Reactivate doctor' })).toBeTruthy();
  });
});

describe('LookupListsPage', () => {
  it('shows both lists and adds an item', async () => {
    api({
      'GET /admin/specialisations': reply(200, [{ id: 1, name: 'Cardiology', isActive: true }]),
      'GET /admin/consultation-types': reply(200, [{ id: 2, name: 'Video', isActive: false }]),
      'POST /admin/specialisations': reply(201, { id: 6, name: 'Neurology', isActive: true }),
    });
    renderAt('/admin/lists');

    expect(await screen.findByText('Cardiology')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Reactivate Video' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('New specialisation'), {
      target: { value: 'Neurology' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0]);

    expect((await screen.findByRole('status')).textContent).toContain('Added “Neurology”');
    expect(apiFetch).toHaveBeenCalledWith('/admin/specialisations', {
      method: 'POST',
      body: { name: 'Neurology' },
    });
  });
});
