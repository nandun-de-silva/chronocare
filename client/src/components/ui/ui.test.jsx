// Tests for the shared look (CC-120): the logo keeps the link name "ChronoCare", the footer links to
// Help, and the empty, loading and error states are announced to screen readers.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';

import Footer from '../Footer';
import Logo from './Logo';
import { EmptyState, ErrorState, LoadingState, PageHeader } from './PageStates';

describe('shared look (CC-120)', () => {
  afterEach(() => cleanup());

  it('the logo mark is hidden from screen readers, so a logo link is named "ChronoCare"', () => {
    render(
      <MemoryRouter>
        <Link to="/">
          <Logo />
        </Link>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'ChronoCare' })).toBeTruthy();
    expect(document.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it('the footer links to Help and shows the copyright line', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('link', { name: 'Help and clinic contacts' }).getAttribute('href'),
    ).toBe('/help');
    expect(screen.getByText(/© \d{4} ChronoCare/)).toBeTruthy();
  });

  it('the page title area gives the page its one h1', () => {
    render(<PageHeader title="My appointments" subtitle="Your bookings" />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'My appointments',
    ]);
  });

  it('loading is a status, an error is an alert, and an empty state shows its line', () => {
    render(
      <>
        <LoadingState message="Loading appointments…" />
        <ErrorState message="The appointments could not be loaded." />
        <EmptyState message="You have no appointments yet." />
      </>,
    );
    expect(screen.getByRole('status').textContent).toContain('Loading appointments…');
    expect(screen.getByRole('alert').textContent).toContain('could not be loaded');
    expect(screen.getByText('You have no appointments yet.')).toBeTruthy();
  });
});
