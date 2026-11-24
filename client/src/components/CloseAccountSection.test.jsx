// Tests for Request account closure (CC-93, UC-49). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import CloseAccountSection from './CloseAccountSection';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (path, options) =>
    options?.method === 'POST'
      ? reply(202, {
          message: 'Your request was sent. We will email you when your account is closed.',
        })
      : reply(200, { requestedAt: null }),
  );
  render(<CloseAccountSection />);
});
afterEach(cleanup);

describe('CloseAccountSection', () => {
  it('needs the box ticked before sending', async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Request account closure' }));
    const send = screen.getByRole('button', { name: 'Send request' });
    expect(send.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/my personal data will be erased/));
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    expect(await screen.findByText(/Your request was sent/)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/users/me/close-account', {
      method: 'POST',
      body: { confirm: true },
    });
  });

  it('Keep my account closes the dialog without sending', async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Request account closure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep my account' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});
