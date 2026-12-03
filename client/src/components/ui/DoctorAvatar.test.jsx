// CC-126: the doctor's initials circle.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';

import DoctorAvatar from './DoctorAvatar.jsx';
import { initials, toneFor } from './avatar.js';

describe('DoctorAvatar (CC-126)', () => {
  afterEach(() => cleanup());

  it('shows the initials without the "Dr" title', () => {
    expect(initials('Dr. Kamal Silva')).toBe('KS');
    expect(initials('Nimali Anne Perera')).toBe('NP');
    expect(initials('Fernando')).toBe('F');
    expect(initials('')).toBe('');
  });

  it('gives the same doctor the same colour every time', () => {
    expect(toneFor('Kamal Silva')).toBe(toneFor('Kamal Silva'));
  });

  it('is hidden from screen readers, because the name is written next to it', () => {
    const { container } = render(<DoctorAvatar name="Kamal Silva" />);
    const circle = container.firstChild;
    expect(circle.getAttribute('aria-hidden')).toBe('true');
    expect(circle.textContent).toBe('KS');
  });
});
