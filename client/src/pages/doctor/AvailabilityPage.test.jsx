// CC-107: the doctor's availability page (UC-17, FR-AVL-01 to 06).
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '../../api/client';
import AvailabilityPage from './AvailabilityPage';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const SCHEDULE = {
  from: '2099-01-05',
  to: '2099-02-01',
  clinics: [
    {
      id: 2,
      name: 'ChronoCare Kandy',
      openingHours: [{ weekday: 1, isClosed: false, opensAt: '08:00', closesAt: '17:00' }],
    },
  ],
  sessions: [
    {
      id: 40,
      clinic: { id: 2, name: 'ChronoCare Kandy' },
      date: '2099-01-05',
      startTime: '09:00',
      endTime: '09:45',
      slotLength: 15,
      canChange: true,
      slots: [
        { startTime: '09:00', endTime: '09:15', state: 'booked' },
        { startTime: '09:15', endTime: '09:30', state: 'free' },
        { startTime: '09:30', endTime: '09:45', state: 'blocked' },
      ],
    },
  ],
  blocks: [
    {
      id: 7,
      clinic: null,
      date: '2099-01-05',
      startTime: '09:30',
      endTime: '10:00',
      reason: 'Leave',
    },
  ],
};

let answer;
beforeEach(() => {
  answer = reply(201, { success: true, data: {} });
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (path, options) =>
    options?.method ? answer : reply(200, { success: true, data: SCHEDULE }),
  );
});
afterEach(cleanup);

const sent = () => apiFetch.mock.calls.filter(([, options]) => options?.method);
const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

async function openPage() {
  render(<AvailabilityPage />);
  await screen.findByText(/09:00-09:45/);
}

describe('AvailabilityPage', () => {
  it('TC-AVL-06 marks booked, free and blocked slots with words and shows the blocked time', async () => {
    await openPage();

    const slots = within(screen.getByRole('list', { name: /Time slots on/ }));
    expect(slots.getByText('09:00 Booked')).toBeTruthy();
    expect(slots.getByText('09:15 Free')).toBeTruthy();
    expect(slots.getByText('09:30 Blocked')).toBeTruthy();
    expect(screen.getByText('Blocked 09:30-10:00 · All my clinics · Leave')).toBeTruthy();
  });

  it('TC-AVL-01 adds a session, shows the opening hours and loads the calendar again', async () => {
    await openPage();
    click('Add session');
    type('Date', '2099-01-12');
    expect(screen.getByText('ChronoCare Kandy on Mondays: 08:00-17:00')).toBeTruthy();
    click('Save');

    expect(await screen.findByText(/Session added/)).toBeTruthy();
    expect(sent()).toEqual([
      [
        '/doctors/me/sessions',
        {
          method: 'POST',
          body: {
            clinicId: 2,
            date: '2099-01-12',
            startsAt: '09:00',
            endsAt: '12:00',
            slotLength: 15,
          },
        },
      ],
    ]);
    expect(apiFetch.mock.calls.filter(([p]) => p.startsWith('/doctors/me/schedule?'))).toHaveLength(
      2,
    );
  });

  it('TC-AVL-01 changes a session', async () => {
    await openPage();
    click(/Change the session on Mon/);
    type('End time', '10:30');
    click('Save');

    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual([
      '/doctors/me/sessions/40',
      {
        method: 'PATCH',
        body: {
          clinicId: 2,
          date: '2099-01-05',
          startTime: '09:00',
          endTime: '10:30',
          slotLength: 15,
        },
      },
    ]);
  });

  it('TC-AVL-04 lists the affected appointments, tells the doctor to contact the clinic and keeps the form', async () => {
    answer = reply(409, {
      error: {
        code: 'BOOKED_SLOTS_AFFECTED',
        message: 'This change would remove 1 booked appointment(s). Please contact the clinic.',
        details: {
          affectedAppointments: [
            {
              timeSlotId: 9,
              startsAt: '2099-01-05T03:30:00.000Z',
              appointment: { id: 3, reference: 'CC-APT-1', status: 'Confirmed' },
            },
          ],
        },
      },
    });
    await openPage();
    click(/Change the session on Mon/);
    click('Save');

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/contact the clinic/);
    expect(alert.textContent).toMatch(/CC-APT-1 · 5 Jan 2099, 09:00 · Confirmed/);
    expect(screen.getByRole('heading', { name: 'Change session' })).toBeTruthy();
  });

  it('TC-AVL-02 adds a weekly pattern', async () => {
    await openPage();
    click('Add weekly pattern');
    type('First date', '2099-01-05');
    type('Last date', '2099-01-26');
    click('Save');

    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0][0]).toBe('/doctors/me/schedule-templates');
    expect(sent()[0][1].body).toEqual({
      clinicId: 2,
      weekday: 1,
      startsAt: '09:00',
      endsAt: '12:00',
      slotLength: 15,
      validFrom: '2099-01-05',
      validUntil: '2099-01-26',
    });
  });

  it('TC-AVL-03 blocks a time at all clinics', async () => {
    await openPage();
    click('Block a time');
    type('Date', '2099-01-12');
    type(/Reason/, 'Leave');
    click('Save');

    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual([
      '/doctors/me/availability-blocks',
      {
        method: 'POST',
        body: {
          clinicId: null,
          date: '2099-01-12',
          startsAt: '09:00',
          endsAt: '12:00',
          reason: 'Leave',
        },
      },
    ]);
  });

  it('asks for missing details without calling the API', async () => {
    await openPage();
    click('Add session');
    click('Save');

    expect(screen.getByText('Choose a date.')).toBeTruthy();
    expect(sent()).toHaveLength(0);
  });

  it("shows the API's reason when a session clashes", async () => {
    answer = reply(409, { error: { code: 'SESSION_OVERLAP', message: 'This clashes.' } });
    await openPage();
    click('Add session');
    type('Date', '2099-01-12');
    click('Save');

    expect((await screen.findByRole('alert')).textContent).toBe('This clashes.');
  });

  it('says so when the schedule cannot be loaded', async () => {
    apiFetch.mockRejectedValue(new Error('offline'));
    render(<AvailabilityPage />);

    expect((await screen.findByRole('alert')).textContent).toMatch(/cannot be reached/);
  });
});
