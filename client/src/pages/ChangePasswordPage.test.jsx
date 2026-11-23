// Tests for Change password (CC-95). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import ChangePasswordPage from './ChangePasswordPage';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function fillAndSend() {
  fireEvent.change(screen.getByLabelText('Current password'), {
    target: { value: 'my old long password' },
  });
  fireEvent.change(screen.getByLabelText('New password'), {
    target: { value: 'green tea at four on sunday' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

beforeEach(() => {
  apiFetch.mockReset();
  render(
    <MemoryRouter>
      <ChangePasswordPage />
    </MemoryRouter>,
  );
});
afterEach(cleanup);

describe('ChangePasswordPage', () => {
  it('sends both passwords and confirms', async () => {
    apiFetch.mockResolvedValue(reply(200, { message: 'ok' }));
    fillAndSend();
    expect(await screen.findByText(/Any other devices have been logged out/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/auth/change-password', {
      method: 'POST',
      body: { currentPassword: 'my old long password', newPassword: 'green tea at four on sunday' },
    });
  });

  it('shows a field error and clears the passwords', async () => {
    apiFetch.mockResolvedValue(
      reply(400, {
        error: { fields: { currentPassword: ['Your current password is not correct.'] } },
      }),
    );
    fillAndSend();
    expect(await screen.findByText(/current password is not correct/)).toBeTruthy();
    await waitFor(() => expect(screen.getByLabelText('New password').value).toBe(''));
    expect(screen.getByLabelText('Current password').value).toBe('');
  });

  it('explains a rate limit', async () => {
    apiFetch.mockResolvedValue(reply(429, { error: { code: 'TOO_MANY_REQUESTS' } }));
    fillAndSend();
    expect(await screen.findByText(/Too many attempts/)).toBeTruthy();
  });
});
