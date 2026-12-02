// The ChronoCare logo (CC-120, style guide 2.1): a clock face for appointments with a medical
// cross badge. Drawn as SVG code, so it stays sharp at any size and needs no image file.
// The mark is decorative (aria-hidden): the word "ChronoCare" next to it is the accessible name.
// tone="light" draws it in white for the brand-coloured header; tone="brand" in brand teal.
export function LogoMark({ size = 32, tone = 'brand', className = '' }) {
  const ink = tone === 'light' ? '#FFFFFF' : '#0F6E8C';
  const badgeCross = tone === 'light' ? '#0F6E8C' : '#FFFFFF';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="21" cy="21" r="14" fill="none" stroke={ink} strokeWidth="3.5" />
      <path
        d="M21 12v9l6 3.5"
        fill="none"
        stroke={ink}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="36" r="10" fill={ink} />
      <path
        d="M36 30.5v11M30.5 36h11"
        stroke={badgeCross}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Mark and word together, for the header, the footer and the home page.
export default function Logo({ size = 32, tone = 'brand', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold ${className}`}>
      <LogoMark size={size} tone={tone} />
      <span>ChronoCare</span>
    </span>
  );
}
