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
