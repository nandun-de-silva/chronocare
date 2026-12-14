// Tests for the healthcare service pages (CC-46, UC-41).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ServicesPage from './ServicesPage';
import ServiceFormPage from './ServiceFormPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const OPTIONS = {
  specialisations: [
    { id: 1, name: 'Cardiology' },
    { id: 2, name: 'Dermatology' },
  ],
  doctors: [
    { id: 5, fullName: 'Nimal Perera', specialisationId: 1 },
    { id: 7, fullName: 'Ruwani Silva', specialisationId: 2 },
  ],
};
const HEART = {
  id: 3,
  name: 'Heart Assessment',
  description: 'Assessment of the heart.',
  usualDuration: 30,
  status: 'ACTIVE',
  specialisation: { id: 1, name: 'Cardiology' },
  doctors: [],
  clinics: [],
  futureAppointments: 0,
};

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
        <Route path="/admin/services" element={<ServicesPage />} />
        <Route path="/admin/services/new" element={<ServiceFormPage />} />
        <Route path="/admin/services/:id" element={<ServiceFormPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ServicesPage', () => {
  it('lists services with specialisation, length, clinics and status', async () => {
    api({
      'GET /admin/services': reply(200, [
        { ...HEART, clinics: [{ id: 1, name: 'Colombo' }] },
        { ...HEART, id: 4, name: 'ECG Consultation', status: 'DEACTIVATED' },
      ]),
    });
    renderAt('/admin/services');

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Heart Assessment')).toBeTruthy();
    expect(within(table).getByText('Colombo')).toBeTruthy();
    expect(within(table).getAllByText('30 min')).toHaveLength(2);
    expect(within(table).getByText('Deactivated')).toBeTruthy();
  });

  it('filters by status', async () => {
    api({ 'GET /admin/services': reply(200, []) });
    renderAt('/admin/services');
    await screen.findByText('No services match.');

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'DEACTIVATED' } });

    await vi.waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/admin/services?status=DEACTIVATED'),
    );
  });
});

describe('ServiceFormPage', () => {
  it('adds a service with name, description, specialisation and length', async () => {
    api({
      'GET /admin/services/options': reply(200, OPTIONS),
      'POST /admin/services': reply(201, HEART),
      'GET /admin/services/3': reply(200, HEART),
    });
    renderAt('/admin/services/new');

    const set = (label, value) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    await screen.findByLabelText(/Service name/);
    set(/Service name/, 'Heart Assessment');
    set(/Description/, 'Assessment of the heart.');
    set(/Related specialisation/, '1');
    set(/Usual appointment length/, '30');
    fireEvent.click(screen.getByRole('button', { name: 'Add service' }));

    expect((await screen.findByRole('status')).textContent).toContain('Service added');
    expect(apiFetch).toHaveBeenCalledWith('/admin/services', {
      method: 'POST',
      body: {
        name: 'Heart Assessment',
        description: 'Assessment of the heart.',
        specialisationId: 1,
        usualDuration: 30,
      },
    });
  });

  it('only doctors of the chosen specialisation can be ticked, and saving sends them', async () => {
    api({
      'GET /admin/services/options': reply(200, OPTIONS),
      'GET /admin/services/3': reply(200, HEART),
      'PUT /admin/services/3/doctors': reply(200, {
        ...HEART,
        doctors: [{ id: 5, fullName: 'Nimal Perera', isActive: true }],
        clinics: [{ id: 1, name: 'Colombo' }],
      }),
    });
    renderAt('/admin/services/3');

    fireEvent.click(await screen.findByLabelText('Dr Nimal Perera'));
    expect(screen.queryByLabelText('Dr Ruwani Silva')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await screen.findByRole('status')).textContent).toContain('Changes saved');
    expect(apiFetch).toHaveBeenCalledWith('/admin/services/3/doctors', {
      method: 'PUT',
      body: { doctorIds: [5] },
    });
    expect(screen.getByText(/Offered at: Colombo/)).toBeTruthy();
  });

  it('with future appointments, offers Cancel only (no Reassign) before deactivating', async () => {
    api({
      'GET /admin/services/options': reply(200, OPTIONS),
      'GET /admin/services/3': reply(200, { ...HEART, futureAppointments: 1 }),
      'GET /admin/services/3/affected-appointments': reply(200, [
        {
          id: 300,
          reference: 'CC-2026-000300',
          status: 'Confirmed',
          startsAt: '2026-11-20T04:00:00.000Z',
          patientName: 'Kamala Silva',
          clinic: { id: 1, name: 'Colombo' },
          doctor: { id: 5, fullName: 'Nimal Perera' },
        },
      ]),
    });
    renderAt('/admin/services/3');

    expect(await screen.findByText(/Patient: Kamala Silva/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel appointment' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reassign' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).toBeNull();
  });

  it('asks before deactivating, then calls the API', async () => {
    api({
      'GET /admin/services/options': reply(200, OPTIONS),
      'GET /admin/services/3': reply(200, HEART),
      'POST /admin/services/3/deactivate': reply(200, { ...HEART, status: 'DEACTIVATED' }),
    });
    renderAt('/admin/services/3');

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate service' }));

    expect((await screen.findByRole('status')).textContent).toContain('Service deactivated.');
    expect(screen.getByRole('button', { name: 'Reactivate service' })).toBeTruthy();
  });
});
