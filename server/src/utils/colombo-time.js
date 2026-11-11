
'use strict';

// ChronoCare stores DateTime values in UTC but accepts and displays
// appointment times in Sri Lanka time (Asia/Colombo, UTC+05:30).
//
// Do not use the computer/server's local timezone for these conversions.
// Sri Lanka currently uses a fixed UTC+05:30 offset.

const COLOMBO_OFFSET_MINUTES = 330;
const MILLISECONDS_PER_MINUTE = 60 * 1000;

function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError('Date must use YYYY-MM-DD format.');
  }

  const [year, month, day] = value.split('-').map(Number);

  if (year < 1000 || year > 9999) {
    throw new RangeError('Date year is outside the supported range.');
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError('Date is not a valid calendar date.');
  }

  return date;
}

function parseTime(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new RangeError('Time must use 24-hour HH:mm format.');
  }

  const [hours, minutes] = value.split(':').map(Number);

  return { hours, minutes };
}

/**
 * Converts a Colombo-local date and clock time into a UTC Date.
 * Example: 2026-11-11 09:00 Colombo -> 2026-11-11T03:30:00.000Z
 */
function parseColomboDateTime(dateValue, timeValue) {
  const date = parseDateOnly(dateValue);
  const { hours, minutes } = parseTime(timeValue);

  const utcMilliseconds =
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes
    ) -
    COLOMBO_OFFSET_MINUTES * MILLISECONDS_PER_MINUTE;

  return new Date(utcMilliseconds);
}

/**
 * Formats a UTC Date as a Colombo-local date and time.
 * Returns YYYY-MM-DDTHH:mm.
 */
function formatColomboDateTime(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new RangeError('A valid Date is required.');
  }

  const colomboDate = new Date(
    value.getTime() + COLOMBO_OFFSET_MINUTES * MILLISECONDS_PER_MINUTE
  );

  return [
    colomboDate.getUTCFullYear(),
    '-',
    String(colomboDate.getUTCMonth() + 1).padStart(2, '0'),
    '-',
    String(colomboDate.getUTCDate()).padStart(2, '0'),
    'T',
    String(colomboDate.getUTCHours()).padStart(2, '0'),
    ':',
    String(colomboDate.getUTCMinutes()).padStart(2, '0'),
  ].join('');
}

/**
 * Formats a UTC Date as a Colombo-local calendar date.
 * Returns YYYY-MM-DD.
 */
function formatColomboDate(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new RangeError('A valid Date is required.');
  }

  const colomboDate = new Date(
    value.getTime() + COLOMBO_OFFSET_MINUTES * MILLISECONDS_PER_MINUTE
  );

  return [
    colomboDate.getUTCFullYear(),
    '-',
    String(colomboDate.getUTCMonth() + 1).padStart(2, '0'),
    '-',
    String(colomboDate.getUTCDate()).padStart(2, '0'),
  ].join('');
}

/**
 * Returns the weekday of a UTC instant in Colombo time:
 * Sunday = 0, Monday = 1, ..., Saturday = 6.
 */
function getColomboWeekday(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new RangeError('A valid Date is required.');
  }

  const colomboDate = new Date(
    value.getTime() + COLOMBO_OFFSET_MINUTES * MILLISECONDS_PER_MINUTE
  );

  return colomboDate.getUTCDay();
}

/**
 * Converts an HH:mm clock time into minutes after midnight.
 */
function minutesFromTime(value) {
  const { hours, minutes } = parseTime(value);
  return hours * 60 + minutes;
}

/**
 * Converts minutes after midnight into HH:mm.
 */
function formatTimeFromMinutes(value) {
  if (!Number.isInteger(value) || value < 0 || value > 1439) {
    throw new RangeError('Minutes must be an integer from 0 to 1439.');
  }

  const hours = Math.floor(value / 60);
  const minutes = value % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

module.exports = {
  COLOMBO_OFFSET_MINUTES,
  parseDateOnly,
  parseTime,
  parseColomboDateTime,
  formatColomboDateTime,
  formatColomboDate,
  getColomboWeekday,
  minutesFromTime,
  formatTimeFromMinutes,
};
