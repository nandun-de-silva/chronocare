// Tests for the user account pages and the setup page (CC-40, UC-06, UC-48).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import UserAccountsPage from './UserAccountsPage';
import UserFormPage from './UserFormPage';
import SetupAccountPage from '../SetupAccountPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const CLINICS = [
  { id: 1, name: 'Colombo' },
  { id: 2, name: 'Kandy' },
];
const ISHARA = {
  id: 21,
  fullName: 'Ishara Fernando',
  email: 'ishara@example.com',
  role: 'RECEPTIONIST',
  status: 'ACTIVE',
  locked: false,
  clinics: [CLINICS[0]],
};

// Answers by path, so the order of the page's requests does not matter.
function api(routes) {
  apiFetch.mockImplementation(async (path, options = {}) => {
    const key = `${options.method || 'GET'} ${path.split('?')[0]}`;
    const answer = routes[key];
    if (!answer) throw new Error(`unexpected ${key}`);
    return typeof answer === 'function' ? answer(options) : answer;
  });
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/users" element={<UserAccountsPage />} />
        <Route path="/admin/users/new" element={<UserFormPage />} />
        <Route path="/admin/users/:id" element={<UserFormPage />} />
        <Route path="/setup-account" element={<SetupAccountPage />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('UserAccountsPage', () => {
  it('lists accounts with role, clinic and status', async () => {
    api({
      'GET /admin/users': reply(200, {
        users: [ISHARA, { ...ISHARA, id: 22, fullName: 'Dilani J', status: 'PENDING_SETUP' }],
        total: 2,
        page: 1,
        pageSize: 20,
      }),
    });
    renderAt('/admin/users');

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Ishara Fernando')).toBeTruthy();
    expect(within(table).getAllByText('Receptionist')).toHaveLength(2);
    expect(within(table).getAllByText('Colombo')).toHaveLength(2);
    expect(within(table).getByText('Pending setup')).toBeTruthy();
    expect(screen.getByText('Showing 1–2 of 2')).toBeTruthy();
  });

  it('CC-127 lets a long email wrap at the "@" so the table fits at 768 px', async () => {
    const email = 'ishara.fernando.reception@chronocare.example.com';
    api({
      'GET /admin/users': reply(200, {
        users: [{ ...ISHARA, email }],
        total: 1,
        page: 1,
        pageSize: 20,
      }),
    });
    renderAt('/admin/users');

    const table = await screen.findByRole('table');
    const cell = within(table).getByText(
      (_, el) => el.tagName === 'TD' && el.textContent === email,
    );
    expect(cell.className).toContain('wrap-break-word');
    expect(cell.innerHTML).toBe('ishara.fernando.reception<wbr>@chronocare.example.com');
  });
});

describe('UserFormPage', () => {
  it('Add staff account has no password field and sends name, email, role and clinics', async () => {
    api({
      'GET /admin/clinics': reply(200, CLINICS),
      'POST /admin/users': reply(201, { ...ISHARA, id: 30, status: 'PENDING_SETUP' }),
      'GET /admin/users/30': reply(200, { ...ISHARA, id: 30, status: 'PENDING_SETUP' }),
    });
    renderAt('/admin/users/new');

    expect(screen.queryByLabelText(/password/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: 'Ishara Fernando' } });
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: 'ishara@example.com' },
    });
    fireEvent.click(await screen.findByLabelText('Colombo'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account and send setup link' }));

    expect((await screen.findByRole('status')).textContent).toContain('setup link has been sent');
    expect(apiFetch).toHaveBeenCalledWith('/admin/users', {
      method: 'POST',
      body: {
        fullName: 'Ishara Fernando',
        email: 'ishara@example.com',
        role: 'RECEPTIONIST',
        clinicIds: [1],
      },
    });
  });

  it('shows the API’s reason when the last administrator would be demoted', async () => {
    api({
      'GET /admin/clinics': reply(200, CLINICS),
      'GET /admin/users/21': reply(200, { ...ISHARA, role: 'ADMIN', clinics: [] }),
      'PATCH /admin/users/21/role': reply(409, {
        error: { code: 'LAST_ADMIN', message: 'This is the last active administrator.' },
      }),
    });
    renderAt('/admin/users/21');

    fireEvent.change(await screen.findByLabelText(/Role/), { target: { value: 'RECEPTIONIST' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await screen.findByRole('alert')).textContent).toContain('last active administrator');
  });

  it('asks before deactivating, then calls the API', async () => {
    api({
      'GET /admin/clinics': reply(200, CLINICS),
      'GET /admin/users/21': reply(200, ISHARA),
      'POST /admin/users/21/deactivate': reply(200, { ...ISHARA, status: 'DEACTIVATED' }),
    });
    renderAt('/admin/users/21');

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate account' }));
    expect(apiFetch).not.toHaveBeenCalledWith('/admin/users/21/deactivate', expect.anything());
    fireEvent.click(screen.getByRole('button', { name: 'Yes, deactivate Ishara Fernando' }));

    expect((await screen.findByRole('status')).textContent).toContain('Account deactivated.');
    expect(screen.getByRole('button', { name: 'Reactivate account' })).toBeTruthy();
  });
});

describe('SetupAccountPage', () => {
  const TOKEN = 'Abc123_valid-looking-token-of-43-characters';

  it('shows who the account is for, removes the token from the address bar and saves', async () => {
    window.history.replaceState(null, '', `/setup-account#token=${TOKEN}`);
    api({
      'POST /auth/setup-account/details': reply(200, {
        fullName: 'Ishara Fernando',
        email: 'ishara@example.com',
        role: 'RECEPTIONIST',
      }),
      'POST /auth/setup-account': reply(200, { message: 'Your account is ready.' }),
    });
    renderAt('/setup-account');

    expect(await screen.findByText(/Welcome, Ishara Fernando/)).toBeTruthy();
    expect(window.location.hash).toBe('');
    fireEvent.change(screen.getByLabelText(/Choose a password/), {
      target: { value: 'green tea at four on sunday' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));

    expect(await screen.findByText('Login page')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/auth/setup-account', {
      method: 'POST',
      body: { token: TOKEN, password: 'green tea at four on sunday' },
    });
  });

  it('a used or expired link says to ask the administrator for a new one', async () => {
    window.history.replaceState(null, '', `/setup-account#token=${TOKEN}`);
    api({ 'POST /auth/setup-account/details': reply(400, { error: { code: 'LINK_INVALID' } }) });
    renderAt('/setup-account');

    expect(
      await screen.findByRole('heading', { name: 'This link is no longer valid' }),
    ).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('administrator');
  });
});
