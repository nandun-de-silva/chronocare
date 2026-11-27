// Tests for staff support, patient reply and reopen, and the help page (CC-52).
// The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import StaffSupportListPage from './StaffSupportListPage';
import StaffSupportDetailPage from './StaffSupportDetailPage';
import SupportDetailPage from './SupportDetailPage';
import HelpPage from '../HelpPage';
import { apiFetch } from '../../api/client';
import { AuthContext } from '../../auth/auth-context';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function renderAt(path, role) {
  return render(
    <AuthContext.Provider value={{ user: role ? { role, fullName: 'Kasun' } : null }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/staff/support" element={<StaffSupportListPage />} />
          <Route path="/staff/support/:requestId" element={<StaffSupportDetailPage />} />
          <Route path="/support/:requestId" element={<SupportDetailPage />} />
          <Route path="/help" element={<HelpPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const STAFF_VIEW = {
  id: 5,
  reference: 'SR-2026-00005',
  type: 'INQUIRY',
  subject: 'Parking',
  description: 'Is there parking?',
  status: 'OPEN',
  createdAt: '2026-11-20T04:00:00.000Z',
  escalated: false,
  clinic: 'Colombo Central',
  appointment: null,
  patientName: 'Kamala Silva',
  nextStatuses: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  replies: [],
};

describe('staff list (FR-SUP-06)', () => {
  it('lists requests and sends the status filter to the API', async () => {
    apiFetch.mockResolvedValue(
      reply(200, {
        items: [
          {
            id: 5,
            reference: 'SR-2026-00005',
            type: 'INQUIRY',
            subject: 'Parking',
            status: 'OPEN',
            updatedAt: '2026-11-20T04:00:00.000Z',
            escalated: true,
            clinic: 'Colombo Central',
            patientName: 'Kamala Silva',
          },
        ],
        total: 1,
        open: 1,
        page: 1,
        pageSize: 20,
      }),
    );
    renderAt('/staff/support', 'RECEPTIONIST');

    expect(await screen.findByRole('link', { name: 'SR-2026-00005' })).toBeTruthy();
    expect(screen.getByText('Escalated')).toBeTruthy();
    expect(screen.queryByLabelText('Escalated only')).toBeNull(); // administrators only

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'RESOLVED' } });
    await waitFor(() =>
      expect(apiFetch).toHaveBeenLastCalledWith('/support/staff/requests?page=1&status=RESOLVED'),
    );
  });
});

describe('staff request page (FR-SUP-07, 13)', () => {
  it('sends a reply and offers only the allowed next statuses', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: STAFF_VIEW }))
      .mockResolvedValueOnce(reply(201, { data: { id: 1, status: 'IN_PROGRESS' } }))
      .mockResolvedValueOnce(reply(200, { data: { ...STAFF_VIEW, status: 'IN_PROGRESS' } }));
    renderAt('/staff/support/5', 'RECEPTIONIST');

    const options = (await screen.findByLabelText('Change status')).querySelectorAll('option');
    expect(Array.from(options).map((o) => o.textContent)).toEqual([
      'Choose a status',
      'In Progress',
      'Resolved',
      'Closed',
    ]);
    expect(screen.getByRole('button', { name: 'Escalate to administrators' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Your reply'), {
      target: { value: 'Yes, at the back.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }));

    expect(await screen.findByText(/Your reply is sent/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/support/requests/5/replies', {
      method: 'POST',
      body: { message: 'Yes, at the back.' },
    });
  });

  it('shows the API message for a refused status change', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: STAFF_VIEW }))
      .mockResolvedValueOnce(
        reply(409, { error: { message: 'A Closed request cannot be changed to Open.' } }),
      );
    renderAt('/staff/support/5', 'ADMIN');
    fireEvent.change(await screen.findByLabelText('Change status'), {
      target: { value: 'RESOLVED' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save status' }));
    expect((await screen.findByRole('alert')).textContent).toContain('cannot be changed');
    // Administrators do not escalate.
    expect(screen.queryByRole('button', { name: 'Escalate to administrators' })).toBeNull();
  });
});

describe('patient request page (FR-SUP-08, 10)', () => {
  const PATIENT_VIEW = {
    id: 5,
    reference: 'SR-2026-00005',
    type: 'INQUIRY',
    subject: 'Parking',
    description: 'Is there parking?',
    status: 'RESOLVED',
    createdAt: '2026-11-20T04:00:00.000Z',
    clinic: 'Colombo Central',
    appointment: null,
    replies: [
      { id: 1, author: 'Clinic staff', message: 'Yes.', createdAt: '2026-11-21T04:00:00.000Z' },
    ],
    canReply: true,
    canReopen: true,
  };

  it('can reopen a resolved request and reply', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, { data: PATIENT_VIEW }))
      .mockResolvedValueOnce(reply(200, { data: { id: 5, status: 'OPEN' } }))
      .mockResolvedValueOnce(
        reply(200, { data: { ...PATIENT_VIEW, status: 'OPEN', canReopen: false } }),
      );
    renderAt('/support/5', 'PATIENT');

    fireEvent.click(await screen.findByRole('button', { name: 'Reopen request' }));
    expect(await screen.findByText(/open again/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/support/requests/5/reopen', { method: 'POST' });
    expect(screen.getByLabelText('Your reply')).toBeTruthy();
  });

  it('a closed request has no reply box', async () => {
    apiFetch.mockResolvedValueOnce(
      reply(200, {
        data: { ...PATIENT_VIEW, status: 'CLOSED', canReply: false, canReopen: false },
      }),
    );
    renderAt('/support/5', 'PATIENT');
    expect(await screen.findByText(/This request is closed/)).toBeTruthy();
    expect(screen.queryByLabelText('Your reply')).toBeNull();
  });
});

describe('help page (FR-SUP-12)', () => {
  it('works without a login and shows FAQs and clinic hours, Monday first', async () => {
    apiFetch.mockResolvedValueOnce(
      reply(200, {
        data: {
          faqs: [{ id: 1, question: 'How do I book?', answer: 'Find a doctor.' }],
          clinics: [
            {
              id: 1,
              name: 'Colombo Central',
              address: '1 Road',
              city: 'Colombo',
              phoneNumber: '0112345678',
              email: 'colombo@example.com',
              openingHours: [
                { weekday: 0, isClosed: true, opensAt: '08:00', closesAt: '17:00' },
                { weekday: 1, isClosed: false, opensAt: '08:00', closesAt: '17:00' },
              ],
            },
          ],
        },
      }),
    );
    renderAt('/help');

    expect(await screen.findByText('How do I book?')).toBeTruthy();
    const rows = screen.getAllByRole('row').map((r) => r.textContent);
    expect(rows).toEqual(['Monday08:00 to 17:00', 'SundayClosed']);
    expect(screen.getByRole('link', { name: '0112345678' }).getAttribute('href')).toBe(
      'tel:0112345678',
    );
  });
});
