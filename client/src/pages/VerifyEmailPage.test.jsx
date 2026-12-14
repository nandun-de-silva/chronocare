// Tests for the verify email page (CC-38, CC-30 4.3).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import VerifyEmailPage from './VerifyEmailPage';
import { AuthContext } from '../auth/auth-context';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const TOKEN = 'Abc123_valid-looking-token-of-43-characters';

function renderPage(user = null) {
  return render(
    <AuthContext.Provider value={{ user, refresh: vi.fn() }}>
      <MemoryRouter>
        <VerifyEmailPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  window.history.replaceState(null, '', `/verify-email#token=${TOKEN}`);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('VerifyEmailPage', () => {
  it('removes the token from the address bar at once', () => {
    renderPage();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/verify-email');
  });

  it('does not use the token until "Confirm my email" is selected', () => {
    renderPage();
    expect(apiFetch).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm my email' })).toBeTruthy();
  });

  it('sends the token in the request body and shows success', async () => {
    apiFetch.mockResolvedValue(
      reply(200, { message: 'Thank you. Your email address is verified.' }),
    );
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm my email' }));

    expect(await screen.findByRole('heading', { name: 'Email address verified' })).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/auth/verify-email', {
      method: 'POST',
      body: { token: TOKEN },
    });
  });

  it('shows one clear message for a link that is no longer valid', async () => {
    apiFetch.mockResolvedValue(reply(400, { error: { code: 'LINK_INVALID' } }));
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm my email' }));

    expect(
      await screen.findByRole('heading', { name: 'This link is no longer valid' }),
    ).toBeTruthy();
    expect(screen.getAllByText(/Send a new link/)).toHaveLength(1);
  });

  it('a server error keeps the button and does not call the link invalid', async () => {
    apiFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not JSON');
      },
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm my email' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong');
    expect(screen.queryByRole('heading', { name: 'This link is no longer valid' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirm my email' })).toBeTruthy();
  });

  it('says the link is not valid when there is no token at all', () => {
    window.history.replaceState(null, '', '/verify-email');
    renderPage();
    expect(screen.getByRole('heading', { name: 'This link is no longer valid' })).toBeTruthy();
  });
});
