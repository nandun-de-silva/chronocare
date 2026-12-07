// CC-132: every page starts at the top, and a link to the page you are already on (the footer's
// "Book an appointment" on Find a doctor) goes back to the top instead of doing nothing. About is
// in the top bar.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import Layout from './Layout';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({
  apiFetch: vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ unread: 0 }) })),
}));

function renderAt(path) {
  return render(
    <AuthContext.Provider value={{ user: null, logout: vi.fn() }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="*" element={<h1>Page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const footerBook = () =>
  within(document.querySelector('footer')).getByRole('link', { name: /Book an appointment/ });

describe('Layout scrolling and menu (CC-132)', () => {
  let scroll;
  beforeEach(() => {
    scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('the top bar links to About', () => {
    renderAt('/');
    const menu = document.getElementById('main-menu');
    expect(
      [...menu.querySelectorAll('a')].find((a) => a.textContent === 'About')?.getAttribute('href'),
    ).toBe('/about');
  });

  it('a footer link to the page you are on scrolls back to the top', () => {
    renderAt('/doctors');
    scroll.mockClear(); // the first render scrolls to the top once
    window.history.replaceState({}, '', '/doctors'); // jsdom's address, which the check reads
    fireEvent.click(footerBook());
    expect(scroll).toHaveBeenCalledWith(0, 0);
  });

  it('a click that opens a new tab does not scroll', () => {
    renderAt('/doctors');
    scroll.mockClear(); // the first render scrolls to the top once
    window.history.replaceState({}, '', '/doctors');
    fireEvent.click(footerBook(), { ctrlKey: true });
    expect(scroll).not.toHaveBeenCalled();
  });
});
