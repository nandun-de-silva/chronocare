// The dashboard illustration (CC-120 PR 3): a calendar page with a tick, a heart badge and two
// leaves, drawn as SVG code in the style guide's teal and white. It is decorative only
// (aria-hidden); everything it suggests is also said in text on the page.
export default function DashboardIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 220 160"
      width="220"
      height="160"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <ellipse cx="112" cy="146" rx="86" ry="8" fill="#CDE6EE" />
      <path d="M38 140c-6-26 2-46 20-56-2 22-8 40-20 56z" fill="#0F6E8C" opacity="0.35" />
      <path d="M42 140c10-20 26-30 44-30-12 14-26 24-44 30z" fill="#0F6E8C" opacity="0.55" />
      <rect
        x="66"
        y="24"
        width="104"
        height="112"
        rx="14"
        fill="#FFFFFF"
        stroke="#0F6E8C"
        strokeWidth="3"
      />
      <path d="M66 52h104" stroke="#0F6E8C" strokeWidth="3" />
      <rect x="66" y="24" width="104" height="28" rx="14" fill="#0F6E8C" />
      <rect x="66" y="38" width="104" height="14" fill="#0F6E8C" />
      <path d="M90 16v18M146 16v18" stroke="#083F51" strokeWidth="5" strokeLinecap="round" />
      <g fill="#CDE6EE">
        <rect x="80" y="64" width="16" height="12" rx="3" />
        <rect x="102" y="64" width="16" height="12" rx="3" />
        <rect x="124" y="64" width="16" height="12" rx="3" />
        <rect x="80" y="84" width="16" height="12" rx="3" />
        <rect x="124" y="84" width="16" height="12" rx="3" />
        <rect x="80" y="104" width="16" height="12" rx="3" />
        <rect x="102" y="104" width="16" height="12" rx="3" />
      </g>
      <rect x="100" y="82" width="20" height="16" rx="4" fill="#0F6E8C" />
      <path
        d="m104 90 4 4 8-8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="176" cy="112" r="24" fill="#FFFFFF" stroke="#0F6E8C" strokeWidth="3" />
      <path
        d="M176 124s-11-6.6-11-14.5a6 6 0 0 1 11-3.4 6 6 0 0 1 11 3.4c0 7.9-11 14.5-11 14.5z"
        fill="#0F6E8C"
      />
      <circle cx="186" cy="34" r="5" fill="#CDE6EE" />
      <circle cx="40" cy="52" r="3.5" fill="#CDE6EE" />
      <path d="M196 62h10M201 57v10" stroke="#0F6E8C" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// CC-126: more drawings in the same style (teal line, white fill, mint and light-teal details).
// All are decorative (aria-hidden); the page says everything in text as well.

// A small clinic building with a cross sign, for the home page's "Call a clinic" section.
export function ClinicIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 240 160" aria-hidden="true" focusable="false" className={className}>
      <ellipse cx="120" cy="148" rx="104" ry="8" fill="#CDE6EE" />
      <path d="M34 146c-6-22 0-38 16-46-1 18-6 34-16 46z" fill="#0F6E8C" opacity="0.35" />
      <path d="M38 146c8-16 20-24 36-24-10 12-21 20-36 24z" fill="#0F6E8C" opacity="0.55" />
      <rect
        x="62"
        y="50"
        width="116"
        height="96"
        rx="6"
        fill="#FFFFFF"
        stroke="#0F6E8C"
        strokeWidth="3"
      />
      <rect x="54" y="40" width="132" height="16" rx="6" fill="#0F6E8C" />
      <g fill="#CDE6EE">
        <rect x="74" y="68" width="22" height="18" rx="3" />
        <rect x="109" y="68" width="22" height="18" rx="3" />
        <rect x="144" y="68" width="22" height="18" rx="3" />
        <rect x="74" y="102" width="22" height="18" rx="3" />
        <rect x="144" y="102" width="22" height="18" rx="3" />
      </g>
      <rect x="106" y="100" width="28" height="46" rx="4" fill="#0F6E8C" />
      <path d="M120 104v40" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="120" cy="30" r="16" fill="#FFFFFF" stroke="#0F6E8C" strokeWidth="3" />
      <path d="M120 21v18M111 30h18" stroke="#0F6E8C" strokeWidth="5" strokeLinecap="round" />
      <rect x="198" y="112" width="5" height="34" rx="2" fill="#083F51" />
      <circle cx="201" cy="104" r="17" fill="#0F6E8C" opacity="0.4" />
      <circle cx="195" cy="96" r="10" fill="#0F6E8C" opacity="0.6" />
      <circle cx="30" cy="40" r="4" fill="#CDE6EE" />
      <path d="M212 46h10M217 41v10" stroke="#0F6E8C" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// A phone showing a booked time and a confirm button, with a clock: for Log in and Register.
export function BookingPhoneIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true" focusable="false" className={className}>
      <ellipse cx="124" cy="168" rx="92" ry="8" fill="#CDE6EE" />
      <path d="M44 166c-7-26 1-44 19-54-1 21-8 39-19 54z" fill="#0F6E8C" opacity="0.35" />
      <path d="M48 166c10-19 25-28 42-28-12 14-25 23-42 28z" fill="#0F6E8C" opacity="0.55" />
      <rect
        x="82"
        y="14"
        width="86"
        height="150"
        rx="16"
        fill="#FFFFFF"
        stroke="#0F6E8C"
        strokeWidth="3"
      />
      <path d="M113 26h24" stroke="#CDE6EE" strokeWidth="4" strokeLinecap="round" />
      <rect x="93" y="38" width="64" height="22" rx="6" fill="#0F6E8C" />
      <rect x="99" y="46" width="30" height="6" rx="3" fill="#9FE3C7" />
      <rect x="93" y="70" width="64" height="10" rx="5" fill="#CDE6EE" />
      <rect x="93" y="86" width="44" height="10" rx="5" fill="#CDE6EE" />
      <rect x="93" y="106" width="30" height="14" rx="7" fill="#0F6E8C" />
      <rect
        x="127"
        y="106"
        width="30"
        height="14"
        rx="7"
        fill="#FFFFFF"
        stroke="#0F6E8C"
        strokeWidth="2"
      />
      <rect x="93" y="132" width="64" height="20" rx="10" fill="#9FE3C7" />
      <path
        d="m116 142 5 5 10-10"
        fill="none"
        stroke="#083F51"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="194" cy="58" r="24" fill="#FFFFFF" stroke="#0F6E8C" strokeWidth="3" />
      <path d="M194 58V44M194 58l10 6" stroke="#083F51" strokeWidth="3" strokeLinecap="round" />
      <circle cx="194" cy="58" r="3" fill="#083F51" />
      <circle cx="56" cy="40" r="4" fill="#CDE6EE" />
      <path d="M206 110h10M211 105v10" stroke="#0F6E8C" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// An empty clipboard with a leaf, for the "nothing here yet" boxes.
export function EmptyIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 120 96" aria-hidden="true" focusable="false" className={className}>
      <ellipse cx="60" cy="88" rx="42" ry="5" fill="#CDE6EE" />
      <rect
        x="34"
        y="12"
        width="52"
        height="70"
        rx="8"
        fill="#FFFFFF"
        stroke="#0F6E8C"
        strokeWidth="3"
      />
      <rect x="48" y="6" width="24" height="12" rx="4" fill="#0F6E8C" />
      <rect x="44" y="32" width="32" height="5" rx="2.5" fill="#CDE6EE" />
      <rect x="44" y="44" width="24" height="5" rx="2.5" fill="#CDE6EE" />
      <rect x="44" y="56" width="28" height="5" rx="2.5" fill="#CDE6EE" />
      <path d="M90 84c-2-16 4-26 14-30-1 13-6 23-14 30z" fill="#0F6E8C" opacity="0.45" />
      <path d="M20 30h8M24 26v8" stroke="#0F6E8C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
