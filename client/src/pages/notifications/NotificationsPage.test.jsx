// Tests for the notifications page and the top bar's unread count (CC-53, FR-NOT-09).
// The API is a fake (apiFetch is mocked).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import NotificationsPage from './NotificationsPage';
import NotificationLink from '../../components/NotificationLink';
import { notificationsChanged } from '../../components/notification-events';
import { apiFetch } from '../../api/client';
import { AuthContext } from '../../auth/auth-context';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const LIST = {
  items: [
    {
      id: 9,
      type: 'BOOKING_CONFIRMED',
      title: 'Your ChronoCare appointment is confirmed',
      message: 'Your appointment CC-APT-1 is confirmed.',
      appointmentId: 4,
      createdAt: '2026-11-20T04:00:00.000Z',
      read: false,
    },
    {
      id: 8,
      type: 'SYSTEM',
      title: 'Older notice',
      message: 'Already read.',
      appointmentId: null,
      createdAt: '2026-11-01T04:00:00.000Z',
      read: true,
    },
  ],
  total: 2,
  unread: 1,
  page: 1,
  pageSize: 20,
};

function renderPage(role = 'PATIENT') {
  return render(
    <AuthContext.Provider value={{ user: { role, fullName: 'Kasun' } }}>
      <MemoryRouter initialEntries={['/notifications']}>
        <NotificationsPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('NotificationsPage', () => {
  it('lists notifications with the unread count, and new ones are marked', async () => {
    apiFetch.mockResolvedValue(reply(200, LIST));
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Notifications (1 new)' })).toBeTruthy();
    expect(screen.getByText('Your appointment CC-APT-1 is confirmed.')).toBeTruthy();
    expect(screen.getAllByText('New')).toHaveLength(1);
    expect(apiFetch).toHaveBeenCalledWith('/notifications?page=1');
  });

  it('a patient gets a link to the appointment; staff do not', async () => {
    apiFetch.mockResolvedValue(reply(200, LIST));
    renderPage('PATIENT');
    const link = await screen.findByRole('link', { name: 'View appointment' });
    expect(link.getAttribute('href')).toBe('/appointments/4');
    cleanup();

    renderPage('DOCTOR');
    await screen.findByText('Older notice');
    expect(screen.queryByRole('link', { name: 'View appointment' })).toBeNull();
  });

  it('marks one as read, reloads, and tells the top bar', async () => {
    const heard = vi.fn();
    window.addEventListener('chronocare:notifications-changed', heard);
    apiFetch
      .mockResolvedValueOnce(reply(200, LIST))
      .mockResolvedValueOnce(reply(200, { id: 9, read: true }))
      .mockResolvedValueOnce(
        reply(200, { ...LIST, unread: 0, items: LIST.items.map((n) => ({ ...n, read: true })) }),
      );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' }));

    expect(await screen.findByRole('heading', { name: 'Notifications' })).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/notifications/9/read', { method: 'PATCH' });
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener('chronocare:notifications-changed', heard);
  });

  it('marks all as read', async () => {
    apiFetch
      .mockResolvedValueOnce(reply(200, LIST))
      .mockResolvedValueOnce(reply(200, { updated: 1 }))
      .mockResolvedValueOnce(reply(200, { ...LIST, unread: 0 }));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Mark all as read' }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/notifications/read-all', { method: 'POST' }),
    );
  });

  it('shows an error when marking fails', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, LIST)).mockResolvedValueOnce(reply(500, {}));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' }));
    expect((await screen.findByRole('alert')).textContent).toContain('could not be marked');
  });

  it('shows an empty message and a load error', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, { ...LIST, items: [], total: 0, unread: 0 }));
    renderPage();
    expect(await screen.findByText('You have no notifications yet.')).toBeTruthy();
    cleanup();

    apiFetch.mockResolvedValueOnce(reply(500, {}));
    renderPage();
    expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  });
});

describe('NotificationLink (top bar)', () => {
  it('shows the unread count and asks again when notifications change', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, { unread: 3 }));
    render(
      <MemoryRouter>
        <NotificationLink />
      </MemoryRouter>,
    );

    const link = await screen.findByRole('link', { name: /Notifications.*3.*unread/ });
    expect(link.getAttribute('href')).toBe('/notifications');

    apiFetch.mockResolvedValueOnce(reply(200, { unread: 0 }));
    notificationsChanged();
    await waitFor(() => expect(screen.getByRole('link').textContent).toBe('Notifications'));
  });
});
