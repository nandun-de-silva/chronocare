// CC-132: the legal pages, the privacy link on Register, the About page, the footer's legal links and the picture strip's
// pause button (WCAG 2.2.2).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import LegalPage from './LegalPage';
import AboutPage from './AboutPage';
import HomePage from './HomePage';
import RegisterPage from './RegisterPage';
import Footer from '../components/Footer';
import { AuthContext } from '../auth/auth-context';
import { apiFetch } from '../api/client';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const renderAt = (ui, user = null) =>
  render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthContext.Provider>,
  );

describe('legal pages and footer (CC-132)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('the privacy policy answers PRV-01: what, why, who, how long and your rights', () => {
    renderAt(<LegalPage page="privacy" />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'How we look after your data',
    ]);
    for (const title of [
      '1. What we collect',
      '2. Why we use it',
      '3. Who can see it',
      '5. How long we keep it',
      '6. Your rights',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeTruthy();
    }
    expect(document.body.textContent).toContain('deleted after 30 days');
    expect(document.body.textContent).toContain('7 years after your account is closed');
  });

  it.each([
    ['terms', 'Terms of use'],
    ['accessibility', 'Accessibility'],
  ])('the %s page has its own single h1 and the three legal tabs', (page, title) => {
    renderAt(<LegalPage page={page} />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([title]);
    const tabs = screen.getByRole('navigation', { name: 'Legal pages' });
    expect([...tabs.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/privacy',
      '/terms',
      '/accessibility',
    ]);
  });

  it('the footer links to the three legal pages and About for everyone', () => {
    renderAt(<Footer />, { id: 1, role: 'DOCTOR', fullName: 'Staff Testuser' });
    for (const [name, href] of [
      ['Privacy policy', '/privacy'],
      ['Terms of use', '/terms'],
      ['Accessibility', '/accessibility'],
      ['About ChronoCare', '/about'],
    ]) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
    }
    // Staff do not get the "book your next visit" band.
    expect(screen.queryByText('Your next visit is a few clicks away.')).toBeNull();
  });

  it('a visitor sees the booking band in the footer', () => {
    renderAt(<Footer />);
    expect(screen.getByText('Your next visit is a few clicks away.')).toBeTruthy();
  });

  it('the About page shows the real number of clinics from the API', async () => {
    apiFetch.mockImplementation(async (path) => ({
      ok: true,
      json: async () =>
        path === '/faqs'
          ? { data: { faqs: [], clinics: [{ id: 1 }, { id: 2 }, { id: 3 }] } }
          : { data: [{ id: 1 }, { id: 2 }] },
    }));
    renderAt(<AboutPage />);
    // "clinics" is both the hidden term and the visible label, so there are two.
    expect((await screen.findAllByText('clinics')).length).toBe(2);
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('registration shows the notice and links to the full privacy policy in a new tab', async () => {
    apiFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ version: '1.0', content: 'What we collect: your name.' }),
    });
    renderAt(<RegisterPage />);
    expect(await screen.findByText('What we collect: your name.')).toBeTruthy();
    const link = screen.getByRole('link', { name: /Read the full privacy policy/ });
    expect(link.getAttribute('href')).toBe('/privacy');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('the home page picture strip can be paused and played again (WCAG 2.2.2)', async () => {
    apiFetch.mockResolvedValue({ ok: false, json: async () => ({}) });
    renderAt(<HomePage />);
    const button = screen.getByRole('button', { name: 'Pause pictures' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Play pictures' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(document.querySelector('.cc-marquee').className).toContain('is-paused');
  });
});
