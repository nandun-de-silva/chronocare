// Tests for reschedule and cancel (CC-48, UC-13, UC-14). The API is a fake.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import AppointmentDetailPage from '../AppointmentDetailPage';
import RescheduleAppointmentPage from './RescheduleAppointmentPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const DETAIL = {
  id: 4,
  reference: 'CC-APT-4',
  status: 'Confirmed',
  startsAt: '2026-12-01T04:00:00.000Z',
  endsAt: '2026-12-01T04:30:00.000Z',
  doctor: { id: 5, name: 'Dr. Kavindu Perera', specialisation: 'Cardiology' },
  clinic: {
    id: 1,
    name: 'Colombo Central',
    city: 'Colombo',
    address: '1 Road',
    phone: '0112345678',
  },
  consultationType: 'In-person',
  service: 'General Consultation',
  fee: 2500,
  reason: null,
  upcoming: true,
  canChangeOnline: true,
};

const SLOTS = {
  data: [
    {
      id: 70,
      startsAt: '2026-12-02T03:30:00.000Z',
      endsAt: '2026-12-02T03:45:00.000Z',
      clinic: { id: 1, name: 'Colombo Central' },
    },
    {
      id: 71,
      startsAt: '2026-12-02T04:00:00.000Z',
      endsAt: '2026-12-02T04:15:00.000Z',
      clinic: { id: 1, name: 'Colombo Central' },
    },
  ],
};

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/appointments/:appointmentId" element={<AppointmentDetailPage />} />
        <Route
          path="/appointments/:appointmentId/reschedule"
          element={<RescheduleAppointmentPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('appointment details: change buttons (FR-RSC-01, 04, 06)', () => {
  it('TC-PDASH-08 shows Reschedule and Cancel while online changes are open', async () => {
    apiFetch.mockResolvedValue(reply(200, DETAIL));
    renderAt('/appointments/4');
    const link = await screen.findByRole('link', { name: 'Reschedule appointment' });
    expect(link.getAttribute('href')).toBe('/appointments/4/reschedule');
    expect(screen.getByRole('button', { name: 'Cancel appointment' })).toBeTruthy();
  });

  it('inside 2 hours: no buttons, the clinic phone number instead', async () => {
    apiFetch.mockResolvedValue(reply(200, { ...DETAIL, canChangeOnline: false }));
    renderAt('/appointments/4');
    expect(await screen.findByText(/Online changes close 2 hours before/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '0112345678' }).getAttribute('href')).toBe(
      'tel:0112345678',
    );
    expect(screen.queryByRole('button', { name: 'Cancel appointment' })).toBeNull();
  });
});

describe('cancel dialog (UC-14)', () => {
  it('Keep appointment closes it with no change', async () => {
    apiFetch.mockResolvedValue(reply(200, DETAIL));
    renderAt('/appointments/4');
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    expect(screen.getByRole('dialog', { name: 'Cancel this appointment?' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Keep appointment' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(apiFetch).toHaveBeenCalledTimes(1); // only the first load
  });

  it('cancels with the chosen reason and shows the result', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, DETAIL))
      .mockResolvedValueOnce(reply(200, { id: 4, status: 'Cancelled' }))
      .mockResolvedValueOnce(
        reply(200, { ...DETAIL, status: 'Cancelled', upcoming: false, canChangeOnline: false }),
      );
    renderAt('/appointments/4');
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    fireEvent.change(screen.getByLabelText('Reason (optional)'), {
      target: { value: 'I feel better' },
    });
    const dialog = screen.getByRole('dialog');
    fireEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (b) => b.textContent === 'Cancel appointment',
      ),
    );

    expect(await screen.findByText(/Your appointment is cancelled/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/appointments/4/cancel', {
      method: 'POST',
      body: { reason: 'I feel better' },
    });
  });

  it('shows the API message when it is too late', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, DETAIL)).mockResolvedValueOnce(
      reply(409, {
        error: { code: 'TOO_LATE_TO_CHANGE', message: 'Please call Colombo Central.' },
      }),
    );
    renderAt('/appointments/4');
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (b) => b.textContent === 'Cancel appointment',
      ),
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Please call Colombo Central.',
    );
  });
});

describe('reschedule page (UC-13)', () => {
  it('offers the same doctor’s free times and saves the chosen one', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, DETAIL))
      .mockResolvedValueOnce(reply(200, SLOTS))
      .mockResolvedValueOnce(
        reply(200, { id: 4, status: 'Rescheduled', startsAt: SLOTS.data[1].startsAt }),
      )
      .mockResolvedValueOnce(reply(200, { ...DETAIL, status: 'Rescheduled' }));
    renderAt('/appointments/4/reschedule');

    fireEvent.click(await screen.findByRole('button', { name: /9:30 am/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reschedule appointment' }));

    expect(await screen.findByText(/Your appointment is now on/)).toBeTruthy();
    expect(apiFetch.mock.calls[1][0]).toMatch(/^\/doctors\/5\/availability\?from=/);
    expect(apiFetch).toHaveBeenCalledWith('/appointments/4/reschedule', {
      method: 'PATCH',
      body: { newTimeSlotId: 71 },
    });
  });

  it('a time taken meanwhile is removed and the message shown', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, DETAIL))
      .mockResolvedValueOnce(reply(200, SLOTS))
      .mockResolvedValueOnce(
        reply(409, {
          error: { code: 'SLOT_TAKEN', message: 'This time slot has just been taken.' },
        }),
      );
    renderAt('/appointments/4/reschedule');

    fireEvent.click(await screen.findByRole('button', { name: /9:30 am/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reschedule appointment' }));

    expect((await screen.findByRole('alert')).textContent).toContain('just been taken');
    await waitFor(() => expect(screen.queryByRole('button', { name: /9:30 am/ })).toBeNull());
  });

  it('when online changes have closed, says so with the phone number', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, { ...DETAIL, canChangeOnline: false }));
    renderAt('/appointments/4/reschedule');
    expect((await screen.findByRole('alert')).textContent).toContain('0112345678');
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});
