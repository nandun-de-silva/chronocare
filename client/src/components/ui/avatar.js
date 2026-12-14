// Helpers for DoctorAvatar (CC-126), kept apart so the component file only exports components.
export const TONES = [
  'bg-brand-50 text-brand-700', // teal
  'bg-mint-100 text-[#1f6b4f]', // green
  'bg-[#f6efe3] text-[#7a5418]', // sand
  'bg-[#efecf7] text-[#4b3f86]', // lilac
  'bg-[#f8eaec] text-[#8a2e3f]', // rose
  'bg-[#e6f0fb] text-[#1f4f86]', // sky
];

// "Dr. Kamal Silva" -> "KS"; one word gives one letter.
export function initials(name = '') {
  const parts = name
    .replace(/^Dr\.?\s+/i, '')
    .split(' ')
    .filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// The same name always gives the same colour.
export function toneFor(name = '') {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}
