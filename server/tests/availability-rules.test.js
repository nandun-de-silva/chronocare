
'use strict';

const { parseColomboDateTime } = require('../src/utils/colombo-time');

const {
  validateSessionRules,
  generateTimeSlots,
  intervalsOverlap,
  getDatesForWeekday,
} = require('../src/utils/availability-rules');

describe('Availability business rules', () => {
  const openingHour = {
    weekday: 3,
    opensAt: '08:00',
    closesAt: '17:00',
    isClosed: false,
  };

  const validSession = {
    startsAt: parseColomboDateTime('2026-11-11', '09:00'),
    endsAt: parseColomboDateTime('2026-11-11', '10:00'),
    slotLength: 30,
  };

  describe('validateSessionRules', () => {
    it('accepts a valid session within clinic opening hours', () => {
      expect(validateSessionRules(validSession, openingHour)).toEqual([]);
    });

    it('rejects a session outside clinic opening hours', () => {
      const session = {
        ...validSession,
        startsAt: parseColomboDateTime('2026-11-11', '07:00'),
      };

      expect(validateSessionRules(session, openingHour)).toContain(
        'Session must fall entirely within clinic opening hours.'
      );
    });

    it('rejects a session on a closed clinic day', () => {
      expect(
        validateSessionRules(validSession, { ...openingHour, isClosed: true })
      ).toContain('The clinic is closed on this weekday.');
    });

    it('rejects missing opening hours', () => {
      expect(validateSessionRules(validSession, null)).toContain(
        'Clinic opening hours are not configured for this weekday.'
      );
    });

    it('rejects a session with the wrong weekday opening-hour record', () => {
      expect(
        validateSessionRules(validSession, { ...openingHour, weekday: 2 })
      ).toContain('Clinic opening hours do not match the session weekday.');
    });

    it('rejects a session whose start is after its end', () => {
      const session = {
        ...validSession,
        startsAt: parseColomboDateTime('2026-11-11', '11:00'),
      };

      expect(validateSessionRules(session, openingHour)).toContain(
        'Session start must be before session end.'
      );
    });

    it('rejects a session crossing Colombo midnight', () => {
      const session = {
        startsAt: parseColomboDateTime('2026-11-11', '23:30'),
        endsAt: parseColomboDateTime('2026-11-12', '00:30'),
        slotLength: 30,
      };

      expect(validateSessionRules(session, openingHour)).toContain(
        'A consultation session must start and end on the same Colombo calendar date.'
      );
    });

    it('rejects a duration that cannot be divided into equal slots', () => {
      const session = {
        ...validSession,
        endsAt: parseColomboDateTime('2026-11-11', '10:50'),
      };

      expect(validateSessionRules(session, openingHour)).toContain(
        'Session duration must be evenly divisible by the slot length.'
      );
    });

    it('rejects a non-positive slot length', () => {
      expect(
        validateSessionRules({ ...validSession, slotLength: 0 }, openingHour)
      ).toContain('Slot length must be a positive whole number of minutes.');
    });
  });

  describe('generateTimeSlots', () => {
    it('generates consecutive slots covering the complete session', () => {
      const slots = generateTimeSlots({
        startsAt: parseColomboDateTime('2026-11-11', '09:00'),
        endsAt: parseColomboDateTime('2026-11-11', '10:30'),
        slotLength: 30,
      });

      expect(slots).toHaveLength(3);
      expect(slots[0].startsAt.toISOString()).toBe('2026-11-11T03:30:00.000Z');
      expect(slots[0].endsAt.toISOString()).toBe('2026-11-11T04:00:00.000Z');
      expect(slots[2].endsAt.toISOString()).toBe('2026-11-11T05:00:00.000Z');
    });

    it('rejects a session that cannot be divided evenly', () => {
      expect(() =>
        generateTimeSlots({
          ...validSession,
          endsAt: parseColomboDateTime('2026-11-11', '10:40'),
        })
      ).toThrow(RangeError);
    });

    it('rejects a zero slot length', () => {
      expect(() =>
        generateTimeSlots({ ...validSession, slotLength: 0 })
      ).toThrow(RangeError);
    });
  });

  describe('intervalsOverlap', () => {
    it('detects partially overlapping intervals', () => {
      const first = {
        startsAt: parseColomboDateTime('2026-11-11', '09:00'),
        endsAt: parseColomboDateTime('2026-11-11', '10:00'),
      };

      const second = {
        startsAt: parseColomboDateTime('2026-11-11', '09:30'),
        endsAt: parseColomboDateTime('2026-11-11', '10:30'),
      };

      expect(intervalsOverlap(first, second)).toBe(true);
    });

    it('does not treat adjacent intervals as overlapping', () => {
      const first = {
        startsAt: parseColomboDateTime('2026-11-11', '09:00'),
        endsAt: parseColomboDateTime('2026-11-11', '10:00'),
      };

      const second = {
        startsAt: parseColomboDateTime('2026-11-11', '10:00'),
        endsAt: parseColomboDateTime('2026-11-11', '11:00'),
      };

      expect(intervalsOverlap(first, second)).toBe(false);
    });

    it('detects an interval fully contained inside another', () => {
      const first = {
        startsAt: parseColomboDateTime('2026-11-11', '09:00'),
        endsAt: parseColomboDateTime('2026-11-11', '12:00'),
      };

      const second = {
        startsAt: parseColomboDateTime('2026-11-11', '10:00'),
        endsAt: parseColomboDateTime('2026-11-11', '11:00'),
      };

      expect(intervalsOverlap(first, second)).toBe(true);
    });

    it('rejects invalid intervals', () => {
      expect(() =>
        intervalsOverlap(
          { startsAt: new Date('invalid'), endsAt: new Date() },
          { startsAt: new Date(), endsAt: new Date() }
        )
      ).toThrow(RangeError);
    });
  });

  describe('getDatesForWeekday', () => {
    it('returns all matching Wednesdays within an inclusive date range', () => {
      expect(
        getDatesForWeekday('2026-11-11', '2026-11-25', 3)
      ).toEqual([
        '2026-11-11',
        '2026-11-18',
        '2026-11-25',
      ]);
    });

    it('returns an empty array when no matching weekday exists', () => {
      expect(
        getDatesForWeekday('2026-11-11', '2026-11-11', 4)
      ).toEqual([]);
    });

    it('rejects an invalid weekday', () => {
      expect(() =>
        getDatesForWeekday('2026-11-11', '2026-11-25', 7)
      ).toThrow(RangeError);
    });

    it('rejects a reversed date range', () => {
      expect(() =>
        getDatesForWeekday('2026-11-25', '2026-11-11', 3)
      ).toThrow(RangeError);
    });

    it('rejects invalid calendar dates', () => {
      expect(() =>
        getDatesForWeekday('2026-02-30', '2026-03-31', 3)
      ).toThrow(RangeError);
    });
  });
});
