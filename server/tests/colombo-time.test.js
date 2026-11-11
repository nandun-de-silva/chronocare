
'use strict';

const {
  parseDateOnly,
  parseTime,
  parseColomboDateTime,
  formatColomboDateTime,
  formatColomboDate,
  getColomboWeekday,
  minutesFromTime,
  formatTimeFromMinutes,
} = require('../src/utils/colombo-time');

describe('Colombo time utilities', () => {
  describe('parseDateOnly', () => {
    it('parses a valid date without relying on the local timezone', () => {
      const result = parseDateOnly('2026-11-11');

      expect(result.toISOString()).toBe('2026-11-11T00:00:00.000Z');
    });

    it('rejects an incorrectly formatted date', () => {
      expect(() => parseDateOnly('11-11-2026')).toThrow(RangeError);
    });

    it('rejects an impossible calendar date', () => {
      expect(() => parseDateOnly('2026-02-30')).toThrow(RangeError);
    });
  });

  describe('parseTime', () => {
    it('parses a valid 24-hour time', () => {
      expect(parseTime('09:30')).toEqual({
        hours: 9,
        minutes: 30,
      });
    });

    it('rejects invalid clock times', () => {
      expect(() => parseTime('24:00')).toThrow(RangeError);
      expect(() => parseTime('12:60')).toThrow(RangeError);
      expect(() => parseTime('9:30')).toThrow(RangeError);
    });
  });

  describe('parseColomboDateTime', () => {
    it('converts Colombo time to UTC correctly', () => {
      const result = parseColomboDateTime('2026-11-11', '09:00');

      expect(result.toISOString()).toBe('2026-11-11T03:30:00.000Z');
    });

    it('handles midnight in Colombo correctly', () => {
      const result = parseColomboDateTime('2026-11-11', '00:00');

      expect(result.toISOString()).toBe('2026-11-10T18:30:00.000Z');
    });

    it('handles the end of a Colombo calendar day correctly', () => {
      const result = parseColomboDateTime('2026-11-11', '23:59');

      expect(result.toISOString()).toBe('2026-11-11T18:29:00.000Z');
    });
  });

  describe('formatColomboDateTime', () => {
    it('converts a UTC date back to Colombo time', () => {
      const utcDate = new Date('2026-11-11T03:30:00.000Z');

      expect(formatColomboDateTime(utcDate)).toBe('2026-11-11T09:00');
    });

    it('handles a UTC date that belongs to the next Colombo calendar day', () => {
      const utcDate = new Date('2026-11-10T20:00:00.000Z');

      expect(formatColomboDateTime(utcDate)).toBe('2026-11-11T01:30');
    });

    it('rejects invalid Date values', () => {
      expect(() => formatColomboDateTime(new Date('invalid'))).toThrow(RangeError);
    });
  });

  describe('formatColomboDate', () => {
    it('returns the Colombo calendar date', () => {
      const utcDate = new Date('2026-11-10T20:00:00.000Z');

      expect(formatColomboDate(utcDate)).toBe('2026-11-11');
    });
  });

  describe('getColomboWeekday', () => {
    it('returns Wednesday for 11 November 2026 in Colombo', () => {
      const utcDate = new Date('2026-11-11T03:30:00.000Z');

      expect(getColomboWeekday(utcDate)).toBe(3);
    });

    it('uses the Colombo weekday when UTC and Colombo dates differ', () => {
      const utcDate = new Date('2026-11-10T20:00:00.000Z');

      expect(utcDate.getUTCDay()).toBe(2);
      expect(getColomboWeekday(utcDate)).toBe(3);
    });

    it('rejects invalid Date values', () => {
      expect(() => getColomboWeekday(new Date('invalid'))).toThrow(RangeError);
    });
  });

  describe('minutesFromTime', () => {
    it('converts a clock time into minutes after midnight', () => {
      expect(minutesFromTime('09:30')).toBe(570);
      expect(minutesFromTime('13:00')).toBe(780);
    });
  });

  describe('formatTimeFromMinutes', () => {
    it('converts minutes after midnight into a clock time', () => {
      expect(formatTimeFromMinutes(0)).toBe('00:00');
      expect(formatTimeFromMinutes(570)).toBe('09:30');
      expect(formatTimeFromMinutes(1439)).toBe('23:59');
    });

    it('rejects values outside the valid daily range', () => {
      expect(() => formatTimeFromMinutes(-1)).toThrow(RangeError);
      expect(() => formatTimeFromMinutes(1440)).toThrow(RangeError);
      expect(() => formatTimeFromMinutes(10.5)).toThrow(RangeError);
    });
  });
});
