// Tests for the phone menu in the top bar (CC-61, style guide 4 "Screen sizes" and 7, NFR-RESP-01).
// jsdom has no CSS, so these tests check the button state and the class that hides the menu.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Header from './Header';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({
  apiFetch: vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ unread: 0 }) })),
}));

function renderHeader(user = null, path = '/') {
  return render(
    <AuthContext.Provider value={{ user, logout: vi.fn(async () => {}) }}>
      <MemoryRouter initialEntries={[path]}>
        <Header />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const menu = () => document.getElementById('main-menu');

describe('Header phone menu (CC-61)', () => {
  afterEach(() => cleanup());

  it('starts closed: the button says "Open menu" and the menu is hidden on phones', () => {
    renderHeader();
    const button = screen.getByRole('button', { name: 'Open menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-controls')).toBe('main-menu');
    expect(menu().classList.contains('hidden')).toBe(true);
    // From 768 px the menu is always shown in the bar.
    expect(menu().classList.contains('md:flex')).toBe(true);
  });

  it('opens and closes with the button', () => {
    renderHeader();
    const button = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(menu().classList.contains('flex')).toBe(true);
    expect(menu().classList.contains('hidden')).toBe(false);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menu().classList.contains('hidden')).toBe(true);
  });

  it('Escape closes the menu and puts the focus back on the button', () => {
    renderHeader();
    const button = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole('link', { name: 'Help' }), { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menu().classList.contains('hidden')).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it('opening a page from the menu closes it', () => {
    renderHeader();
    const button = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('link', { name: 'Help' }));
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menu().classList.contains('hidden')).toBe(true);
  });

  it('a logged-in user gets the same menu button, with their links inside the menu', () => {
    renderHeader({ id: 1, role: 'PATIENT', fullName: 'Nimali Perera' });
    expect(screen.getByRole('button', { name: 'Open menu' })).toBeTruthy();
    expect(menu().contains(screen.getByRole('link', { name: 'Profile' }))).toBe(true);
    expect(menu().contains(screen.getByRole('button', { name: 'Log out' }))).toBe(true);
  });

  it('on My availability only that link is shown as the current page, not My appointments too', () => {
    renderHeader({ id: 2, role: 'DOCTOR', fullName: 'Dr. Kamal Silva' }, '/doctor/availability');
    const current = [...menu().querySelectorAll('a[aria-current="page"]')].map(
      (a) => a.textContent,
    );
    expect(current).toEqual(['My availability']);
  });

  it('on phones the menu button and every menu item are at least 44 px tall', () => {
    renderHeader({ id: 2, role: 'DOCTOR', fullName: 'Dr. Kamal Silva' });
    const button = screen.getByRole('button', { name: 'Open menu' });
    expect(button.classList.contains('min-h-11')).toBe(true);
    expect(button.classList.contains('min-w-11')).toBe(true);
    const items = [...menu().querySelectorAll(':scope > a, :scope > button')];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.classList.contains('max-md:min-h-11')).toBe(true);
  });
});

// CC-123: the account button ("Hi, <name>") opens Profile, Change password and Log out.
describe('Header account menu (CC-123)', () => {
  afterEach(() => cleanup());
  const panel = () => document.getElementById('account-menu');

  it('starts closed on wide screens and opens and closes with the account button', () => {
    renderHeader({ id: 1, role: 'PATIENT', fullName: 'Nimali Perera' });
    const button = screen.getByRole('button', { name: /Hi, Nimali Perera/ });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-controls')).toBe('account-menu');
    expect(panel().classList.contains('md:hidden')).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel().classList.contains('md:hidden')).toBe(false);
    for (const name of ['Profile', 'Change password']) {
      expect(panel().contains(screen.getByRole('link', { name }))).toBe(true);
    }
    expect(panel().contains(screen.getByRole('button', { name: 'Log out' }))).toBe(true);
    fireEvent.click(button);
    expect(panel().classList.contains('md:hidden')).toBe(true);
  });

  it('Escape closes the account menu and puts the focus back on its button', () => {
    renderHeader({ id: 3, role: 'ADMIN', fullName: 'Test Administrator' });
    const button = screen.getByRole('button', { name: /Hi, Test Administrator/ });
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole('link', { name: 'Change password' }), { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
    expect(screen.queryByRole('link', { name: 'Profile' })).toBeNull(); // staff have no profile page
  });
});
