// Where a user lands after logging in, when an earlier page was saved (FR-LOG-04, CC-34).
// AuthProvider, Header, RequireRole and LoginPage are the real ones; the API is a fake.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, configure, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import AuthProvider from './AuthProvider.jsx';
import RequireRole from './RequireRole.jsx';
import Header from '../components/Header.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import { SESSION_ENDED, apiFetch } from '../api/client';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal()),
  apiFetch: vi.fn(),
}));

// CC-121: these tests render the whole login flow (provider, header, login page, routes), so a
// busy computer or CI runner can need more than Testing Library's default 1 second per step.
configure({ asyncUtilTimeout: 5000 });

const ADMIN_A = { id: 1, fullName: 'Admin A', email: 'a@example.test', role: 'ADMIN' };
const ADMIN_C = { id: 3, fullName: 'Admin C', email: 'c@example.test', role: 'ADMIN' };
const DESK_B = { id: 2, fullName: 'Desk B', email: 'b@example.test', role: 'RECEPTIONIST' };
const PATIENT = { id: 4, fullName: 'Pat P', email: 'p@example.test', role: 'PATIENT' };

const reply = (status, body) => ({
  ok: status < 400,
  status,
  headers: { get: () => null },
  json: async () => body,
});

// The fake server: who is logged in, and who the next login is.
let server;

function Landed() {
  const { pathname, state } = useLocation();
  return (
    <p>
      Landed on {pathname} with {JSON.stringify(state)}
    </p>
  );
}
function SavedPage() {
  return <p data-testid="saved">{JSON.stringify(useLocation().state)}</p>;
}

function show(entry) {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <Header />
        <SavedPage />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin/users"
            element={
              <RequireRole roles={['ADMIN']}>
                <p>Users page</p>
              </RequireRole>
            }
          />
          <Route path="*" element={<Landed />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function logInAs(user) {
  server.next = user;
  await screen.findByRole('heading', { name: 'Log in' });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'a long enough password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

beforeEach(() => {
  server = { me: null, next: null };
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (path) => {
    if (path === '/auth/me') return server.me ? reply(200, { user: server.me }) : reply(401, {});
    if (path === '/auth/logout') {
      server.me = null;
      return reply(200, {});
    }
    if (path === '/auth/login') {
      server.me = server.next;
      return reply(200, { role: server.me.role });
    }
    return reply(200, { data: [], count: 0 });
  });
});
afterEach(cleanup);

describe('the page saved for after login', () => {
  it('TC-LOG-04 is cleared by an ordinary Log out, so the next user lands on their own dashboard', async () => {
    server.me = ADMIN_A;
    show('/admin/users');
    await screen.findByText('Users page');
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await screen.findByRole('heading', { name: 'Log in' });
    expect(screen.getByTestId('saved').textContent).not.toContain('/admin/users');
    await logInAs(DESK_B);
    expect(await screen.findByText(/Landed on \/reception/)).toBeTruthy();
  });

  it('TC-LOG-04 an ordinary Log out also clears it for the same user', async () => {
    server.me = ADMIN_A;
    show('/admin/users');
    await screen.findByText('Users page');
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await logInAs(ADMIN_A);
    expect(await screen.findByText(/Landed on \/admin with/)).toBeTruthy();
  });

  it('is kept when a visitor opens a protected page, and used after login', async () => {
    show('/admin/users');
    await screen.findByRole('heading', { name: 'Log in' });
    expect(screen.getByTestId('saved').textContent).toContain('/admin/users');
    await logInAs(ADMIN_C);
    expect(await screen.findByText('Users page')).toBeTruthy();
  });

  it('keeps the booking details (returnState) for the booking return', async () => {
    show({
      pathname: '/login',
      state: { from: '/booking/summary', returnState: { slotId: 41, doctorId: 7 } },
    });
    await logInAs(PATIENT);
    expect(
      await screen.findByText('Landed on /booking/summary with {"slotId":41,"doctorId":7}'),
    ).toBeTruthy();
  });

  describe('after the server ended the session', () => {
    async function endSession() {
      server.me = ADMIN_A;
      show('/admin/users');
      await screen.findByText('Users page');
      server.me = null;
      await act(async () => window.dispatchEvent(new Event(SESSION_ENDED)));
      await screen.findByText('Your session has ended. Please log in again.');
    }

    it('CC-34 the same user goes back to their page', async () => {
      await endSession();
      await logInAs(ADMIN_A);
      expect(await screen.findByText('Users page')).toBeTruthy();
    });

    it('TC-LOG-04 a different user goes to their own dashboard, not the earlier page', async () => {
      await endSession();
      await logInAs(DESK_B);
      expect(await screen.findByText(/Landed on \/reception with null/)).toBeTruthy();
    });

    it('TC-LOG-04 a different user of the same role also goes to their own dashboard', async () => {
      await endSession();
      await logInAs(ADMIN_C);
      expect(await screen.findByText(/Landed on \/admin with null/)).toBeTruthy();
    });
  });
});
