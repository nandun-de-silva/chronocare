
'use strict';

const {
  formatColomboDate,
  formatColomboDateTime,
  getColomboWeekday,
  minutesFromTime,
} = require('./colombo-time');

const MILLISECONDS_PER_MINUTE = 60 * 1000;

function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function validateSessionRules(session, openingHour) {
  const errors = [];

  if (!session || !isValidDate(session.startsAt) || !isValidDate(session.endsAt)) {
    return ['Session start and end must be valid dates.'];
  }

  if (!Number.isInteger(session.slotLength) || session.slotLength <= 0) {
    errors.push('Slot length must be a positive whole number of minutes.');
  }

  if (session.startsAt >= session.endsAt) {
    errors.push('Session start must be before session end.');
    return errors;
  }

  if (formatColomboDate(session.startsAt) !== formatColomboDate(session.endsAt)) {
    errors.push('A consultation session must start and end on the same Colombo calendar date.');
    return errors;
  }

  if (Number.isInteger(session.slotLength) && session.slotLength > 0) {
    const durationMinutes =
      (session.endsAt.getTime() - session.startsAt.getTime()) /
      MILLISECONDS_PER_MINUTE;

    if (durationMinutes % session.slotLength !== 0) {
      errors.push('Session duration must be evenly divisible by the slot length.');
    }
  }

  if (!openingHour) {
    errors.push('Clinic opening hours are not configured for this weekday.');
    return errors;
  }

  const weekday = getColomboWeekday(session.startsAt);

  if (openingHour.weekday !== weekday) {
    errors.push('Clinic opening hours do not match the session weekday.');
  }

  if (openingHour.isClosed) {
    errors.push('The clinic is closed on this weekday.');
    return errors;
  }

  let opensAtMinutes;
  let closesAtMinutes;
  let startsAtMinutes;
  let endsAtMinutes;

  try {
    opensAtMinutes = minutesFromTime(openingHour.opensAt);
    closesAtMinutes = minutesFromTime(openingHour.closesAt);
    startsAtMinutes = minutesFromTime(formatColomboDateTime(session.startsAt).slice(11));
    endsAtMinutes = minutesFromTime(formatColomboDateTime(session.endsAt).slice(11));
  } catch {
    errors.push('Clinic opening hours or session times are invalid.');
    return errors;
  }

  if (opensAtMinutes >= closesAtMinutes) {
    errors.push('Clinic opening hours must have a start time before the closing time.');
  } else if (
    startsAtMinutes < opensAtMinutes ||
    endsAtMinutes > closesAtMinutes
  ) {
    errors.push('Session must fall entirely within clinic opening hours.');
  }

  return errors;
}

function generateTimeSlots(session) {
  if (!session || !isValidDate(session.startsAt) || !isValidDate(session.endsAt)) {
    throw new RangeError('Session start and end must be valid dates.');
  }

  if (session.startsAt >= session.endsAt) {
    throw new RangeError('Session start must be before session end.');
  }

  if (!Number.isInteger(session.slotLength) || session.slotLength <= 0) {
    throw new RangeError('Slot length must be a positive whole number of minutes.');
  }

  const durationMinutes =
    (session.endsAt.getTime() - session.startsAt.getTime()) /
    MILLISECONDS_PER_MINUTE;

  if (durationMinutes % session.slotLength !== 0) {
    throw new RangeError('Session duration must be evenly divisible by the slot length.');
  }

  const slots = [];
  const slotDuration = session.slotLength * MILLISECONDS_PER_MINUTE;

  for (
    let start = session.startsAt.getTime();
    start < session.endsAt.getTime();
    start += slotDuration
  ) {
    slots.push({
      startsAt: new Date(start),
      endsAt: new Date(start + slotDuration),
    });
  }

  return slots;
}

function intervalsOverlap(first, second) {
  if (
    !first ||
    !second ||
    !isValidDate(first.startsAt) ||
    !isValidDate(first.endsAt) ||
    !isValidDate(second.startsAt) ||
    !isValidDate(second.endsAt)
  ) {
    throw new RangeError('Both intervals must contain valid start and end dates.');
  }

  if (first.startsAt >= first.endsAt || second.startsAt >= second.endsAt) {
    throw new RangeError('Each interval must start before it ends.');
  }

  return first.startsAt < second.endsAt && first.endsAt > second.startsAt;
}

function getDatesForWeekday(validFrom, validUntil, weekday) {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    throw new RangeError('Weekday must be an integer from 0 (Sunday) to 6 (Saturday).');
  }

  if (typeof validFrom !== 'string' || typeof validUntil !== 'string') {
    throw new RangeError('Both validity dates must use YYYY-MM-DD format.');
  }

  const from = parseDateOnlyUTC(validFrom);
  const until = parseDateOnlyUTC(validUntil);

  if (from > until) {
    throw new RangeError('Validity start date must not be after the end date.');
  }

  const matchingDates = [];

  for (
    let current = new Date(from);
    current <= until;
    current.setUTCDate(current.getUTCDate() + 1)
  ) {
    if (current.getUTCDay() === weekday) {
      matchingDates.push(formatDateOnlyUTC(current));
    }
  }

  return matchingDates;
}

function parseDateOnlyUTC(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError('Date must use YYYY-MM-DD format.');
  }

  const [year, month, day] = value.split('-').map(Number);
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

function formatDateOnlyUTC(date) {
  return [
    date.getUTCFullYear(),
    '-',
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    '-',
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('');
}

module.exports = {
  validateSessionRules,
  generateTimeSlots,
  intervalsOverlap,
  getDatesForWeekday,
};
