// Tests for the home page (CC-120): the doctor-name search opens /doctors?name=..., visitors and
// patients see their own links, staff get a link to their dashboard, the clinics' phone numbers
// come from /faqs, and the old "System status" box is gone.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import HomePage from './HomePage';
import { AuthContext } from '../auth/auth-context';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const CLINICS = [
  { id: 1, name: 'Lakeside Clinic', city: 'Kandy', phoneNumber: '0812345678' },
  { id: 2, name: 'Harbour Clinic', city: 'Galle', phoneNumber: '0912345678' },
];

// Shows the address the page navigated to, so a test can read it.
function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{`${pathname}${search}`}</p>;
}

function renderHome(user = null) {
  return render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const linkNames = () => screen.getAllByRole('link').map((a) => a.textContent);
const hasLink = (start) => linkNames().some((n) => n.startsWith(start));

describe('HomePage (CC-120)', () => {
  beforeEach(() => {
    apiFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { faqs: [], clinics: CLINICS } }),
    });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('has one h1, "Welcome to ChronoCare", and no System status box', async () => {
    renderHome();
    await screen.findByText('0812345678');
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Welcome to ChronoCare',
    ]);
    expect(screen.queryByText(/System status/)).toBeNull();
    expect(screen.queryByText(/API:/)).toBeNull();
  });

  it('searching a doctor name opens /doctors?name=... with the name encoded', async () => {
    renderHome();
    fireEvent.change(screen.getByLabelText('Doctor name'), {
      target: { value: '  De Silva & Co ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect((await screen.findByTestId('where')).textContent).toBe('/doctors?name=De+Silva+%26+Co');
  });

  it('an empty search opens the full doctor list', async () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect((await screen.findByTestId('where')).textContent).toBe('/doctors');
  });

  it('a visitor sees Find a doctor, Log in, Register and Help, but not My appointments', async () => {
    renderHome(null);
    await screen.findByText('0812345678');
    for (const name of ['Find a doctor', 'Log in', 'Register', 'Help']) {
      expect(hasLink(name), name).toBe(true);
    }
    expect(hasLink('My appointments')).toBe(false);
  });

  it('a patient sees My appointments (/dashboard), and no Log in or Register', async () => {
    renderHome({ id: 7, role: 'PATIENT', fullName: 'Nimali Perera' });
    await screen.findByText('0812345678');
    const mine = screen
      .getAllByRole('link')
      .find((a) => a.textContent.startsWith('My appointments'));
    expect(mine.getAttribute('href')).toBe('/dashboard');
    expect(hasLink('Log in')).toBe(false);
    expect(hasLink('Register')).toBe(false);
    expect(screen.getByText('Hello, Nimali Perera')).toBeTruthy();
  });

  it.each([
    ['DOCTOR', '/doctor'],
    ['RECEPTIONIST', '/reception'],
    ['ADMIN', '/admin'],
  ])('a %s gets a link to their own dashboard (%s)', async (role, to) => {
    renderHome({ id: 9, role, fullName: 'Staff Testuser' });
    await screen.findByText('0812345678');
    const link = screen
      .getAllByRole('link')
      .find((a) => a.textContent.startsWith('Go to my dashboard'));
    expect(link.getAttribute('href')).toBe(to);
    expect(hasLink('My appointments')).toBe(false);
  });

  it('lists each clinic with a tel: link to its phone number', async () => {
    renderHome();
    const phone = await screen.findByRole('link', { name: '0912345678' });
    expect(phone.getAttribute('href')).toBe('tel:0912345678');
    expect(screen.getByText('Lakeside Clinic')).toBeTruthy();
  });

  it('still shows the search and links when the clinics cannot be loaded', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    renderHome();
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/faqs'));
    expect(screen.queryByText('Call a clinic')).toBeNull();
    expect(screen.getByLabelText('Doctor name')).toBeTruthy();
    expect(hasLink('Find a doctor')).toBe(true);
  });
});
