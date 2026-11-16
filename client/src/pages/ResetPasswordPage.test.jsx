// Tests for the forgot-password and choose-a-new-password pages (CC-39, CC-30 4.6).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ForgotPasswordPage from './ForgotPasswordPage';
import ResetPasswordPage from './ResetPasswordPage';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const TOKEN = 'Abc123_valid-looking-token-of-43-characters';
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function renderReset() {
  return render(
    <MemoryRouter initialEntries={['/reset-password']}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ForgotPasswordPage', () => {
  it('sends the email and shows the same green message for every address', async () => {
    const message = 'If an account exists for this email, we have sent a link.';
    apiFetch.mockResolvedValue(reply(202, { message }));
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: 'amaya@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect((await screen.findByRole('status')).textContent).toContain(message);
    expect(apiFetch).toHaveBeenCalledWith('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'amaya@example.com' },
    });
  });
});

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', `/reset-password#token=${TOKEN}`);
  });

  it('removes the token from the address bar at once and sends nothing yet', () => {
    renderReset();
    expect(window.location.hash).toBe('');
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('sends the token and the new password, then goes to the login page', async () => {
    apiFetch.mockResolvedValue(reply(200, { message: 'Your password has been changed.' }));
    renderReset();

    fireEvent.change(screen.getByLabelText(/New password/), {
      target: { value: 'green tea at four on sunday' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(await screen.findByText('Login page')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/auth/reset-password', {
      method: 'POST',
      body: { token: TOKEN, password: 'green tea at four on sunday' },
    });
  });

  it('shows the password rule message and keeps the form', async () => {
    apiFetch.mockResolvedValue(
      reply(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the form',
          fields: { password: ['This password is too common. Please choose a different one.'] },
        },
      }),
    );
    renderReset();

    fireEvent.change(screen.getByLabelText(/New password/), {
      target: { value: 'passwordpassword' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));

    expect((await screen.findByRole('alert')).textContent).toContain('too common');
    expect(screen.getByRole('button', { name: 'Save new password' })).toBeTruthy();
  });

  it('shows "no longer valid" with a link to ask for a new one', async () => {
    apiFetch.mockResolvedValue(
      reply(400, { error: { code: 'LINK_INVALID', message: 'This link is no longer valid.' } }),
    );
    renderReset();

    fireEvent.change(screen.getByLabelText(/New password/), {
      target: { value: 'green tea at four on sunday' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(
      await screen.findByRole('heading', { name: 'This link is no longer valid' }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Send me a new link' }).getAttribute('href')).toBe(
      '/forgot-password',
    );
  });

  it('opened without a token: shows "no longer valid" straight away', () => {
    window.history.replaceState(null, '', '/reset-password');
    renderReset();
    expect(screen.getByRole('heading', { name: 'This link is no longer valid' })).toBeTruthy();
  });
});
