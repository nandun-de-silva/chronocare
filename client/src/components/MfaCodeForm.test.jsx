// Tests for the second login step (CC-91). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import MfaCodeForm from './MfaCodeForm';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

let onSuccess;
let onRestart;

beforeEach(() => {
  apiFetch.mockReset();
  onSuccess = vi.fn();
  onRestart = vi.fn();
  render(<MfaCodeForm onSuccess={onSuccess} onRestart={onRestart} />);
});
afterEach(cleanup);

function send(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
}

describe('MfaCodeForm', () => {
  it('sends the app code and finishes the login', async () => {
    apiFetch.mockResolvedValue(reply(200, { role: 'ADMIN' }));
    send('6-digit code', '123456');
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ role: 'ADMIN' }));
    expect(apiFetch).toHaveBeenCalledWith('/auth/mfa/verify', {
      method: 'POST',
      body: { code: '123456' },
    });
  });

  it('can use a recovery code instead', async () => {
    apiFetch.mockResolvedValue(reply(200, { role: 'ADMIN' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use a recovery code' }));
    send('Recovery code', 'ABCD-EFGH-JKLM-NPQR');
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/auth/mfa/verify', {
        method: 'POST',
        body: { recoveryCode: 'ABCD-EFGH-JKLM-NPQR' },
      }),
    );
  });

  it('shows a wrong code and clears the box', async () => {
    apiFetch.mockResolvedValue(
      reply(401, { error: { code: 'MFA_INVALID', message: 'That code is not correct.' } }),
    );
    send('6-digit code', '000000');
    expect(await screen.findByText(/That code is not correct/)).toBeTruthy();
    expect(screen.getByLabelText('6-digit code').value).toBe('');
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('goes back to the password step when the challenge has ended', async () => {
    apiFetch.mockResolvedValue(
      reply(401, { error: { code: 'MFA_CHALLENGE_INVALID', message: 'Please log in again.' } }),
    );
    send('6-digit code', '123456');
    await waitFor(() => expect(onRestart).toHaveBeenCalledWith('Please log in again.'));
  });
});
