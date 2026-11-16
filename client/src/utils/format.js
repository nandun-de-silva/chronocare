// Wording rules from the style guide (section 6).

// Fees look like "LKR 2,500.00". The API sends money as text ("2500.00"), so both work.
export function formatFee(amount) {
  return `LKR ${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Dates look like "12/11/2026". Takes the API's date text, "2026-11-12".
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

// A time slot looks like "Tue 10/11/2026, 9:30 am", always in Sri Lanka time
// (the API sends UTC, and the clinics work in Asia/Colombo).
export function formatSlot(isoDateTime) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(new Date(isoDateTime));
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('weekday')} ${get('day')}/${get('month')}/${get('year')}, ${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
}
