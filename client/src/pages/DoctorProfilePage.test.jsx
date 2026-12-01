// Tests for the doctor profile (CC-43, UC-09; CC-5 FR-DPROF-01 to 08).
// The API is a fake (apiFetch is mocked) and "today" is fixed at Mon 16 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import DoctorProfilePage from './DoctorProfilePage';
import { apiFetch } from '../api/client';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const DOCTOR = {
  id: 5,
  name: 'Dr. Kavindu Perera',
  biography: 'Fictional test profile.',
  specialisation: { id: 1, name: 'Cardiology' },
  clinics: [
    { id: 1, name: 'Colombo Central', address: '100 Fictional Avenue', city: 'Colombo' },
    { id: 2, name: 'Kandy Medical Centre', address: '25 Sample Road', city: 'Kandy' },
  ],
  consultationTypes: [
    { id: 1, name: 'In-person' },
    { id: 2, name: 'Video' },
  ],
  fee: 2500,
};

// 03:30 UTC is 9:00 am in Sri Lanka.
const SLOTS = [
  {
    id: 101,
    sessionId: 1,
    startsAt: '2026-11-17T03:30:00.000Z',
    endsAt: '2026-11-17T04:00:00.000Z',
    clinic: { id: 1, name: 'Colombo Central', city: 'Colombo' },
  },
  {
    id: 102,
    sessionId: 1,
    startsAt: '2026-11-17T04:00:00.000Z',
    endsAt: '2026-11-17T04:30:00.000Z',
    clinic: { id: 1, name: 'Colombo Central', city: 'Colombo' },
  },
  {
    id: 201,
    sessionId: 2,
    startsAt: '2026-11-19T08:30:00.000Z',
    endsAt: '2026-11-19T09:00:00.000Z',
    clinic: { id: 2, name: 'Kandy Medical Centre', city: 'Kandy' },
  },
];

function mockApi({ doctor = reply(200, { success: true, data: DOCTOR }), slots = SLOTS } = {}) {
  apiFetch.mockImplementation(async (path) => {
    if (path.includes('/availability')) return reply(200, { success: true, data: slots });
    return doctor;
  });
}

// Shows where "Continue to booking" went and what it carried.
function BookingSpy() {
  const { state } = useLocation();
  return <p>Booking summary for slot {state?.booking?.slot?.id}</p>;
}

function renderPage({ user = null } = {}) {
  return render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter initialEntries={['/doctors/5']}>
        <Routes>
          <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
          <Route path="/booking/summary" element={<BookingSpy />} />
          <Route path="/doctors" element={<p>Find a doctor page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-16T04:00:00.000Z'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe('DoctorProfilePage', () => {
  it('TC-DPROF-01 TC-DPROF-02 TC-DPROF-03 TC-DPROF-04 shows name, specialisation, every clinic, consultation types and fee (FR-DPROF-01 to 04)', async () => {
    mockApi();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Dr. Kavindu Perera' })).toBeTruthy();
    expect(screen.getByText('Cardiology')).toBeTruthy();
    expect(screen.getByText('Colombo Central', { selector: 'aside p' })).toBeTruthy();
    expect(screen.getByText('Kandy Medical Centre', { selector: 'aside p' })).toBeTruthy();
    expect(screen.getByText('In-person')).toBeTruthy();
    expect(screen.getByText('Video')).toBeTruthy();
    expect(screen.getByText('LKR 2,500.00 per consultation, paid at the clinic')).toBeTruthy();
  });

  it('asks the API for the next 28 days of free slots', async () => {
    mockApi();
    renderPage();
    await screen.findByRole('heading', { name: 'Dr. Kavindu Perera' });

    const paths = apiFetch.mock.calls.map(([path]) => path);
    expect(paths).toContain('/doctors/5');
    expect(paths).toContain('/doctors/5/availability?from=2026-11-16&to=2026-12-13');
  });

  it('shows only the dates that have free slots, the first one chosen (FR-DPROF-05)', async () => {
    mockApi();
    renderPage();

    const tuesday = await screen.findByRole('button', { name: 'Tuesday 17 November' });
    const thursday = screen.getByRole('button', { name: 'Thursday 19 November' });
    expect(tuesday.getAttribute('aria-pressed')).toBe('true');
    expect(thursday.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Wednesday 18 November' })).toBeNull();
  });

  it('TC-DPROF-06 shows the free times of the chosen date with their clinic (FR-DPROF-06)', async () => {
    mockApi();
    renderPage();

    expect(await screen.findByRole('button', { name: /9:00 am/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /9:30 am/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /2:00 pm/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Thursday 19 November' }));
    const kandySlot = screen.getByRole('button', { name: /2:00 pm/ });
    expect(kandySlot.textContent).toContain('Kandy Medical Centre');
    expect(screen.queryByRole('button', { name: /9:00 am/ })).toBeNull();
  });

  it('TC-DPROF-07 continues to booking with the chosen slot (FR-DPROF-07)', async () => {
    mockApi();
    renderPage({ user: { role: 'PATIENT' } });

    const button = await screen.findByRole('button', { name: 'Continue to booking' });
    expect(button.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /9:30 am/ }));
    fireEvent.click(button);

    expect(await screen.findByText('Booking summary for slot 102')).toBeTruthy();
  });

  it('clears the chosen time when another date is picked', async () => {
    mockApi();
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: /9:30 am/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Thursday 19 November' }));

    expect(screen.getByRole('button', { name: 'Continue to booking' }).disabled).toBe(true);
  });

  it('TC-DPROF-07 tells a visitor that login comes before booking, but not a logged-in user (UC-09 5a)', async () => {
    mockApi();
    renderPage({ user: null });
    expect(await screen.findByText(/asked to log in or register before booking/)).toBeTruthy();

    cleanup();
    mockApi();
    renderPage({ user: { role: 'PATIENT' } });
    await screen.findByRole('heading', { name: 'Dr. Kavindu Perera' });
    expect(screen.queryByText(/asked to log in or register before booking/)).toBeNull();
  });

  it('TC-DPROF-08 shows "no longer available" with a way back for a deactivated or unknown doctor (FR-DPROF-08)', async () => {
    mockApi({
      doctor: reply(404, {
        error: { code: 'DOCTOR_NOT_AVAILABLE', message: 'This doctor is no longer available.' },
      }),
    });
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'This doctor is no longer available.' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Find a doctor' }));
    expect(await screen.findByText('Find a doctor page')).toBeTruthy();
  });

  it('says so, with a link to search, when there are no free times (UC-09 2a)', async () => {
    mockApi({ slots: [] });
    renderPage();

    expect(await screen.findByText('No free times in the next 28 days.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Search for other doctors' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue to booking' })).toBeNull();
  });

  it('shows an error, not "no longer available", when the server cannot be reached', async () => {
    apiFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderPage();

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText('This doctor is no longer available.')).toBeNull();
  });
});
