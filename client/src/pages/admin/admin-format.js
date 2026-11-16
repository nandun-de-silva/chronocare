// Date and time shown on the admin pages (CC-45), always in Sri Lanka time.
const DAY = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

// "Tue 17 Nov 2026, 09:30"
export function formatWhen(iso) {
  const date = new Date(iso);
  return `${DAY.format(date)}, ${TIME.format(date)}`;
}
