// A doctor's initials in a circle (CC-126). The demo doctors are not real people, so the site
// shows no photos of faces; each doctor gets their own calm colour instead, picked from the name,
// so the same doctor always has the same colour. Every pair passes WCAG AA contrast (4.5:1).
// The circle is decorative (aria-hidden): the doctor's name is always written next to it.
import { initials, toneFor } from './avatar.js';

const SIZES = {
  sm: 'h-9 w-9 text-sm',
  md: 'h-14 w-14 text-lg',
  lg: 'h-20 w-20 text-2xl',
};

export default function DoctorAvatar({ name, size = 'md', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white ${SIZES[size]} ${toneFor(name)} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
