// CC-58 (CC-9 SEC-IN-03): text that came from users is shown as text, never run as HTML.
// React escapes text by default and ESLint blocks dangerouslySetInnerHTML (react/no-danger);
// this test proves it on a real component with a script in the data.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import DoctorCard from './DoctorCard';

afterEach(cleanup);

const XSS = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';

describe('XSS in data from the API', () => {
  it('shows a script in a doctor name and clinic as plain text', () => {
    const { container } = render(
      <DoctorCard
        doctor={{
          id: 1,
          name: XSS,
          specialisation: 'Cardiology',
          clinics: [XSS],
          consultationTypes: ['In-person'],
          fee: 3500,
          nextAvailable: null,
        }}
        onViewProfile={vi.fn()}
      />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getAllByText(XSS, { exact: false }).length).toBeGreaterThan(0);
    expect(window.__xss).toBeUndefined();
  });
});
