// One-series bar chart for the reports (CC-56, FR-RPT-11).
// Accessible: the SVG has a title and a summary for screen readers, every bar can be
// focused with the keyboard and shows its value on hover or focus, and the page always
// shows the same figures in a table below. One colour only (the brand colour), so no
// one needs to tell colours apart. Bars are at most 24px wide, grow from one baseline and
// have a rounded top; gridlines are thin and grey.
import { useId, useState } from 'react';

const H = 220; // plot height
const LEFT = 40; // room for the value axis
const BOTTOM = 36; // room for the labels
const TOP = 12;

// A "nice" top for the value axis and its 4 steps.
function niceMax(max) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => s * 4 >= max);
  return nice * 4;
}

export default function TrendChart({ title, points }) {
  const id = useId();
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const band = Math.max(18, Math.min(48, 640 / Math.max(points.length, 1)));
  const barW = Math.min(24, band - 4);
  const width = LEFT + band * points.length + 8;
  const y = (v) => TOP + H - (v / max) * H;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  // Label every bar when there is room, otherwise about 8 labels.
  const every = Math.max(1, Math.ceil(points.length / 8));
  const highest = points.reduce((best, p) => (p.value > (best?.value ?? -1) ? p : best), null);

  return (
    <figure className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
      <figcaption id={`${id}-title`} className="font-semibold">
        {title}
      </figcaption>
      <p id={`${id}-desc`} className="sr-only">
        {points.length} bars. Highest: {highest?.label}, {highest?.value}. The table below lists
        every value.
      </p>
      <div className="relative overflow-x-auto">
        <svg
          role="img"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-desc`}
          width={width}
          height={TOP + H + BOTTOM}
          className="mt-2 block"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={LEFT} x2={width} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth="1" />
              <text x={LEFT - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b">
                {Math.round(t * 10) / 10}
              </text>
            </g>
          ))}
          {points.map((p, i) => {
            const x = LEFT + band * i + (band - barW) / 2;
            const h = Math.max(0, y(0) - y(p.value));
            const r = Math.min(4, h); // rounded top, square at the baseline
            const top = y(p.value);
            const d =
              h === 0
                ? ''
                : `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${y(0)} Z`;
            return (
              <g
                key={p.label}
                tabIndex={0}
                role="graphics-symbol"
                aria-label={`${p.label}: ${p.value}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="outline-none"
              >
                {/* hit area bigger than the bar */}
                <rect x={LEFT + band * i} y={TOP} width={band} height={H} fill="transparent" />
                {d && <path d={d} fill={hover === i ? '#0b5770' : '#0f6e8c'} />}
                {/* A dark ring just outside the bar, with a white gap, shows which bar has the
                    keyboard focus (CC-61, WCAG 2.4.7). A bar of 0 gets a ring on the baseline. */}
                {hover === i && (
                  <rect
                    x={x - 2.5}
                    y={(h === 0 ? y(0) : top) - 2.5}
                    width={barW + 5}
                    height={Math.max(h, 0) + 5}
                    rx="4"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                )}
                {i % every === 0 && (
                  <text
                    x={x + barW / 2}
                    y={TOP + H + 16}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748b"
                  >
                    {p.label.length > 10 ? `${p.label.slice(0, 9)}…` : p.label}
                  </text>
                )}
              </g>
            );
          })}
          <line x1={LEFT} x2={width} y1={y(0)} y2={y(0)} stroke="#94a3b8" strokeWidth="1" />
        </svg>
        {hover !== null && (
          <div
            role="status"
            className="pointer-events-none absolute rounded bg-slate-900 px-2 py-1 text-xs text-white"
            style={{
              left: LEFT + band * hover + band / 2,
              top: Math.max(0, y(points[hover].value) - 8),
              transform: 'translate(-50%, -100%)',
            }}
          >
            {points[hover].label}: <strong>{points[hover].value}</strong>
          </div>
        )}
      </div>
    </figure>
  );
}
