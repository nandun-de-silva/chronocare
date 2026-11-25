// Day names and opening-hours text for the clinic and schedule pages (CC-55).
// Weekdays are stored with Sunday = 0, as in the database and the API.
export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// Shown Monday first, as people read a week.
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

// "08:00-17:00" or "Closed" for one day of a clinic's opening hours.
export function hoursText(openingHours, weekday) {
  const h = openingHours.find((x) => x.weekday === weekday);
  if (!h) return 'No opening hours set';
  return h.isClosed ? 'Closed' : `${h.opensAt}-${h.closesAt}`;
}
