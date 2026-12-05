import {
  parseDateToParts,
  normalizeDateToIso,
  formatIsoToDisplay,
  parseTimeToMinutes,
  formatMinutesToTime,
  createTimeInterval,
  hasIntervalOverlap,
  checkBookingConflict,
  sortBlocksAscending,
  sortBookingsAscending,
  sortBookingsDescending,
  isBookingActive,
  isBookingHistory,
} from '../src/utils/scheduleUtils';
import { ScheduleBlock } from '../src/types';

describe('scheduleUtils - Date & Time Parsing', () => {
  test('parses ISO dates correctly', () => {
    expect(parseDateToParts('2026-10-21')).toEqual({ year: 2026, month: 10, day: 21 });
    expect(normalizeDateToIso('2026-10-21')).toBe('2026-10-21');
  });

  test('parses display dates in DD MMM YYYY format', () => {
    expect(parseDateToParts('21 Oct 2026')).toEqual({ year: 2026, month: 10, day: 21 });
    expect(normalizeDateToIso('21 Oct 2026')).toBe('2026-10-21');
    expect(normalizeDateToIso('5 Jan 2027')).toBe('2027-01-05');
  });

  test('converts ISO to display format', () => {
    expect(formatIsoToDisplay('2026-10-21')).toBe('21 Oct 2026');
    expect(formatIsoToDisplay('2026-01-05')).toBe('5 Jan 2026');
  });

  test('parses 12-hour AM/PM times to minutes from midnight', () => {
    expect(parseTimeToMinutes('12:00 AM')).toBe(0);
    expect(parseTimeToMinutes('12:30 AM')).toBe(30);
    expect(parseTimeToMinutes('09:15 AM')).toBe(555);
    expect(parseTimeToMinutes('12:00 PM')).toBe(720);
    expect(parseTimeToMinutes('03:30 PM')).toBe(930);
    expect(parseTimeToMinutes('11:59 PM')).toBe(1439);
  });

  test('parses 24-hour times to minutes from midnight', () => {
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('09:15')).toBe(555);
    expect(parseTimeToMinutes('12:00')).toBe(720);
    expect(parseTimeToMinutes('15:30')).toBe(930);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
  });

  test('formats minutes back to 12-hour and 24-hour times', () => {
    expect(formatMinutesToTime(0)).toBe('12:00 AM');
    expect(formatMinutesToTime(720)).toBe('12:00 PM');
    expect(formatMinutesToTime(930)).toBe('3:30 PM');
    expect(formatMinutesToTime(930, true)).toBe('15:30');
  });
});

describe('scheduleUtils - Conflict Detection', () => {
  test('detects overlapping bookings on the same day', () => {
    // 10:00 to 14:00 (4 hours)
    const intA = createTimeInterval({
      date: '2026-10-21',
      startTime: '10:00 AM',
      durationHours: 4,
    });

    // 12:00 to 16:00 (4 hours) -> overlaps 12:00 to 14:00
    const intB = createTimeInterval({
      date: '2026-10-21',
      startTime: '12:00 PM',
      durationHours: 4,
    });

    expect(hasIntervalOverlap(intA, intB)).toBe(true);
    expect(hasIntervalOverlap(intB, intA)).toBe(true);
  });

  test('identifies non-overlapping bookings (before and after)', () => {
    // 08:00 to 10:00
    const intA = createTimeInterval({
      date: '2026-10-21',
      startTime: '08:00 AM',
      durationHours: 2,
    });

    // 12:00 to 14:00
    const intB = createTimeInterval({
      date: '2026-10-21',
      startTime: '12:00 PM',
      durationHours: 2,
    });

    expect(hasIntervalOverlap(intA, intB)).toBe(false);
    expect(hasIntervalOverlap(intB, intA)).toBe(false);
  });

  test('does NOT flag adjacent / abutting time slots as overlapping', () => {
    // 10:00 to 12:00
    const intA = createTimeInterval({
      date: '2026-10-21',
      startTime: '10:00 AM',
      durationHours: 2,
    });

    // 12:00 to 14:00 (starts exactly when intA ends)
    const intB = createTimeInterval({
      date: '2026-10-21',
      startTime: '12:00 PM',
      durationHours: 2,
    });

    expect(hasIntervalOverlap(intA, intB)).toBe(false);
  });

  test('detects overnight bookings crossing midnight', () => {
    // Oct 21, 10:00 PM to Oct 22, 04:00 AM (6 hours)
    const overnight = createTimeInterval({
      date: '2026-10-21',
      startTime: '10:00 PM',
      durationHours: 6,
    });

    // Oct 22, 02:00 AM to 05:00 AM -> overlaps from 02:00 to 04:00 AM!
    const nextMorningConflict = createTimeInterval({
      date: '2026-10-22',
      startTime: '02:00 AM',
      durationHours: 3,
    });

    expect(hasIntervalOverlap(overnight, nextMorningConflict)).toBe(true);

    // Oct 22, 05:00 AM to 08:00 AM -> starts after overnight ends at 04:00 AM
    const nextMorningSafe = createTimeInterval({
      date: '2026-10-22',
      startTime: '05:00 AM',
      durationHours: 3,
    });

    expect(hasIntervalOverlap(overnight, nextMorningSafe)).toBe(false);
  });

  test('detects multi-day booking overlaps', () => {
    // Multi-day booking from Oct 21, 09:00 AM to Oct 24, 06:00 PM
    const multiDay = createTimeInterval({
      startDate: '2026-10-21',
      endDate: '2026-10-24',
      startTime: '09:00 AM',
      endTime: '06:00 PM',
    });

    // A single-day booking right in the middle: Oct 22, 02:00 PM to 04:00 PM
    const middleDay = createTimeInterval({
      date: '2026-10-22',
      startTime: '02:00 PM',
      durationHours: 2,
    });

    expect(hasIntervalOverlap(multiDay, middleDay)).toBe(true);

    // A booking before the multi-day trip: Oct 20
    const beforeTrip = createTimeInterval({
      date: '2026-10-20',
      startTime: '10:00 AM',
      durationHours: 4,
    });

    expect(hasIntervalOverlap(multiDay, beforeTrip)).toBe(false);

    // A booking after the multi-day trip: Oct 25
    const afterTrip = createTimeInterval({
      date: '2026-10-25',
      startTime: '10:00 AM',
      durationHours: 4,
    });

    expect(hasIntervalOverlap(multiDay, afterTrip)).toBe(false);
  });

  test('supports legacy single-day format seamlessly', () => {
    // Legacy booking has display date "21 Oct 2026", startTime "02:00 PM", durationHours 4
    const legacyBooking = {
      date: '21 Oct 2026',
      startTime: '02:00 PM',
      durationHours: 4,
    };

    const conflictingBlock: ScheduleBlock = {
      id: 'block-1',
      driverId: 'drv-1',
      type: 'BOOKED',
      date: '2026-10-21',
      startTime: '15:00', // 24-hr format (03:00 PM)
      endTime: '18:00',   // 06:00 PM
    };

    const safeBlock: ScheduleBlock = {
      id: 'block-2',
      driverId: 'drv-1',
      type: 'BOOKED',
      date: '2026-10-21',
      startTime: '08:00',
      endTime: '11:00',
    };

    expect(checkBookingConflict(legacyBooking, [conflictingBlock])).toBe(true);
    expect(checkBookingConflict(legacyBooking, [safeBlock])).toBe(false);
  });
});

describe('scheduleUtils - Chronological Sorting & Active/History Classification', () => {
  const blockA: ScheduleBlock = {
    id: 'b1',
    driverId: 'drv-1',
    type: 'BOOKED',
    date: '2026-10-25',
    startTime: '10:00 AM',
    endTime: '02:00 PM',
  };

  const blockB: ScheduleBlock = {
    id: 'b2',
    driverId: 'drv-1',
    type: 'BOOKED',
    date: '2026-10-23',
    startTime: '08:00 AM',
    endTime: '12:00 PM',
  };

  const blockC: ScheduleBlock = {
    id: 'b3',
    driverId: 'drv-1',
    type: 'UNAVAILABLE',
    date: '2026-10-23',
    startTime: '02:00 PM',
    endTime: '06:00 PM',
  };

  test('sortBlocksAscending places earliest upcoming trip first', () => {
    const sorted = sortBlocksAscending([blockA, blockB, blockC]);
    expect(sorted.map(b => b.id)).toEqual(['b2', 'b3', 'b1']);
  });

  test('sortBookingsAscending places earliest booking first', () => {
    const booking1: any = { id: 'bk-late', date: '2026-10-26', startTime: '09:00 AM' };
    const booking2: any = { id: 'bk-early', date: '2026-10-22', startTime: '09:00 AM' };
    const sorted = sortBookingsAscending([booking1, booking2]);
    expect(sorted[0].id).toBe('bk-early');
    expect(sorted[1].id).toBe('bk-late');
  });

  test('sortBookingsDescending places most recent booking first for history', () => {
    const booking1: any = { id: 'bk-past-old', date: '2026-10-01', startTime: '09:00 AM' };
    const booking2: any = { id: 'bk-past-recent', date: '2026-10-20', startTime: '09:00 AM' };
    const sorted = sortBookingsDescending([booking1, booking2]);
    expect(sorted[0].id).toBe('bk-past-recent');
    expect(sorted[1].id).toBe('bk-past-old');
  });

  test('isBookingActive returns true only for active lifecycle statuses', () => {
    expect(isBookingActive('accepted')).toBe(true);
    expect(isBookingActive('in_progress')).toBe(true);
    expect(isBookingActive('negotiating')).toBe(true);
    expect(isBookingActive('completed')).toBe(false);
    expect(isBookingActive('cancelled_by_driver')).toBe(false);
    expect(isBookingActive('cancelled_by_customer')).toBe(false);
    expect(isBookingActive('rejected')).toBe(false);
  });

  test('isBookingHistory returns true only for terminal history statuses', () => {
    expect(isBookingHistory('completed')).toBe(true);
    expect(isBookingHistory('cancelled_by_driver')).toBe(true);
    expect(isBookingHistory('cancelled_by_customer')).toBe(true);
    expect(isBookingHistory('rejected')).toBe(true);
    expect(isBookingHistory('accepted')).toBe(false);
    expect(isBookingHistory('in_progress')).toBe(false);
    expect(isBookingHistory('negotiating')).toBe(false);
  });
});
