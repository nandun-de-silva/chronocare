// Tests for where Log in sends each role (FR-LOG-04). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import LoginPage from './LoginPage';
import { apiFetch } from '../api/client';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function Landed() {
  return <p>Landed on {useLocation().pathname}</p>;
}

// state: what the login page was opened with (for example a saved return page).
function show(state) {
  render(
    <AuthContext.Provider value={{ user: null, refresh: vi.fn(), logout: vi.fn() }}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Landed />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

function logIn() {
  fireEvent.change(screen.getByLabelText('Email address'), {
    target: { value: 'someone@example.test' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'a long enough password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

beforeEach(() => apiFetch.mockReset());
afterEach(cleanup);

describe('LoginPage: where each role lands (FR-LOG-04)', () => {
  it.each([
    ['PATIENT', '/dashboard'],
    ['DOCTOR', '/doctor'],
    ['RECEPTIONIST', '/reception'],
    ['ADMIN', '/admin'],
  ])('TC-LOG-04 a %s lands on %s', async (role, path) => {
    apiFetch.mockResolvedValue(reply(200, { role }));
    show();
    logIn();
    expect(await screen.findByText(`Landed on ${path}`)).toBeTruthy();
  });

  it('TC-LOG-04 a saved return page still wins over the role dashboard', async () => {
    apiFetch.mockResolvedValue(reply(200, { role: 'ADMIN' }));
    show({ from: '/admin/users' });
    logIn();
    expect(await screen.findByText('Landed on /admin/users')).toBeTruthy();
  });

  it('TC-LOG-04 an administrator with MFA reaches /admin only after the code step', async () => {
    apiFetch.mockResolvedValueOnce(reply(200, { mfaRequired: true }));
    show();
    logIn();
    const code = await screen.findByLabelText('6-digit code');
    expect(screen.queryByText(/Landed on/)).toBeNull();
    apiFetch.mockResolvedValueOnce(reply(200, { role: 'ADMIN' }));
    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Landed on /admin')).toBeTruthy();
    expect(apiFetch).toHaveBeenLastCalledWith('/auth/mfa/verify', expect.anything());
  });
});
