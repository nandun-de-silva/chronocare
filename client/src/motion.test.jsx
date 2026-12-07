// CC-125: the calm-motion rules in index.css. Reduced motion must switch every animation and
// transition off, and the loading skeleton must keep its words for screen readers.
// CC-132: the picture strip is the one endless movement; it has a pause class and stops for
// reduced motion together with the other decorative motion.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { LoadingState } from './components/ui/PageStates';

// Read as text from disk (a CSS import is emptied in tests).
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.css'), 'utf8');

// The body of the first block that starts with `head` (matching braces).
function block(source, head) {
  const start = source.indexOf(head);
  if (start < 0) return null;
  let depth = 0;
  for (let i = source.indexOf('{', start); i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  return null;
}

describe('calm motion (CC-125)', () => {
  afterEach(cleanup);

  it('has a prefers-reduced-motion rule that turns every animation and transition off', () => {
    const reduce = block(css, '@media (prefers-reduced-motion: reduce)');
    expect(reduce).not.toBeNull();
    expect(reduce).toMatch(/\*,\s*\*::before,\s*\*::after\s*\{/);
    expect(reduce).toContain('animation-duration: 0.01ms !important');
    expect(reduce).toContain('animation-delay: 0ms !important');
    expect(reduce).toContain('animation-iteration-count: 1 !important');
    expect(reduce).toContain('transition-duration: 0.01ms !important');
    expect(reduce).toContain('transition-delay: 0ms !important');
    expect(reduce).toContain('transform: none !important');
  });

  it('keeps every feedback animation short; only the picture strip loops, and it can be paused (CC-132)', () => {
    const endless = [...css.matchAll(/animation:\s*(cc-[a-z-]+)[^;]*infinite/g)].map((m) => m[1]);
    expect(endless).toEqual(['cc-marquee']);
    expect(css).toContain('.cc-marquee.is-paused');
    const reduce = block(css, '@media (prefers-reduced-motion: reduce)');
    for (const cls of ['.cc-marquee', '.cc-float', '.cc-live-dot', '.cc-ken-burns']) {
      expect(reduce).toContain(cls);
    }
    const durations = [...css.matchAll(/animation:\s*cc-[a-z-]+\s+(\d+)ms/g)].map((m) => +m[1]);
    expect(durations.length).toBeGreaterThan(0);
    durations.forEach((ms) => expect(ms).toBeGreaterThanOrEqual(150));
    durations.forEach((ms) => expect(ms).toBeLessThanOrEqual(250));
  });

  it('starts every fade just above zero opacity, so nothing counts as hidden', () => {
    const froms = [...css.matchAll(/from\s*\{\s*opacity:\s*([\d.]+)/g)].map((m) => +m[1]);
    expect(froms.length).toBe(3);
    froms.forEach((o) => expect(o).toBeGreaterThan(0));
  });

  it('the loading skeleton keeps role="status" and its words; the bars are hidden from screen readers', () => {
    render(<LoadingState message="Loading doctors…" />);
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Loading doctors…');
    const bars = status.querySelector('.cc-skeleton');
    expect(bars.getAttribute('aria-hidden')).toBe('true');
    expect(bars.children).toHaveLength(3);
  });
});
