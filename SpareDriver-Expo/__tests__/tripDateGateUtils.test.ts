import {
  addDaysToIsoDate,
  canEndTripToday,
  canStartTripToday,
  diffCalendarDaysIso,
  getTodayIST,
  normalizeBookingDateToIso,
} from '../src/utils/tripDateGateUtils';

describe('tripDateGateUtils — IST Calendar Math', () => {
  test('getTodayIST never shifts back a day during 00:00–05:29 IST', () => {
    // 2026-12-23T18:40:00Z === 2026-12-24 00:10 IST
    expect(getTodayIST(new Date('2026-12-23T18:40:00.000Z'))).toBe('2026-12-24');
    // 2026-12-24T18:20:00Z === 2026-12-24 23:50 IST
    expect(getTodayIST(new Date('2026-12-24T18:20:00.000Z'))).toBe('2026-12-24');
    // 2026-12-24T18:30:00Z === 2026-12-25 00:00 IST
    expect(getTodayIST(new Date('2026-12-24T18:30:00.000Z'))).toBe('2026-12-25');
  });

  test('normalizes ISO and legacy formatted dates safely and rejects impossible dates', () => {
    expect(normalizeBookingDateToIso('2026-12-24')).toBe('2026-12-24');
    expect(normalizeBookingDateToIso('24 Dec 2026')).toBe('2026-12-24');
    expect(normalizeBookingDateToIso('Dec 24, 2026')).toBe('2026-12-24');
    expect(normalizeBookingDateToIso('2026-02-31')).toBeNull();
    expect(normalizeBookingDateToIso('')).toBeNull();
    expect(addDaysToIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffCalendarDaysIso('2026-12-24', '2026-12-27')).toBe(3);
  });
});

describe('tripDateGateUtils — Start & End Trip Date Gates', () => {
  const oneDay = { date: '24 Dec 2026', startDate: '2026-12-24', endDate: '2026-12-24' };
  const multiDay = { date: '24 Dec 2026', startDate: '2026-12-24', endDate: '2026-12-26' };

  test('canStartTripToday allows strictly on scheduled startDate (IST)', () => {
    // 2026-12-23 23:55 IST
    const dayBefore = canStartTripToday(oneDay, new Date('2026-12-23T18:25:00.000Z'));
    expect(dayBefore).toMatchObject({ allowed: false, reason: 'before_start_date', startDate: '2026-12-24' });

    // 2026-12-24 00:10 IST
    const startMorning = canStartTripToday(oneDay, new Date('2026-12-23T18:40:00.000Z'));
    expect(startMorning).toMatchObject({ allowed: true, startDate: '2026-12-24', todayIST: '2026-12-24' });

    // 2026-12-25 00:05 IST
    const dayAfter = canStartTripToday(oneDay, new Date('2026-12-24T18:35:00.000Z'));
    expect(dayAfter).toMatchObject({ allowed: false, reason: 'after_start_date', startDate: '2026-12-24' });
  });

  test('1-day trip can end on startDate, startDate + 1 (late-night return), or overdue, never before startDate', () => {
    expect(canEndTripToday(oneDay, new Date('2026-12-23T18:25:00.000Z'))).toMatchObject({
      allowed: false,
      reason: 'before_start_date',
      isMultiDay: false,
    });
    expect(canEndTripToday(oneDay, new Date('2026-12-24T10:00:00.000Z'))).toMatchObject({
      allowed: true,
      isMultiDay: false,
    });
    // Next day 01:30 IST (late-night return)
    expect(canEndTripToday(oneDay, new Date('2026-12-24T20:00:00.000Z'))).toMatchObject({
      allowed: true,
      isMultiDay: false,
      todayIST: '2026-12-25',
    });
    // Overdue trip remains completable
    expect(canEndTripToday(oneDay, new Date('2026-12-28T06:00:00.000Z')).allowed).toBe(true);
  });

  test('multi-day trip strictly blocks completion before effective endDate and allows on/after', () => {
    expect(canEndTripToday(multiDay, new Date('2026-12-24T10:00:00.000Z'))).toMatchObject({
      allowed: false,
      reason: 'before_end_date',
      effectiveEndDate: '2026-12-26',
      isMultiDay: true,
    });
    expect(canEndTripToday(multiDay, new Date('2026-12-25T18:25:00.000Z'))).toMatchObject({
      allowed: false,
      reason: 'before_end_date',
      todayIST: '2026-12-25',
    });
    expect(canEndTripToday(multiDay, new Date('2026-12-25T18:35:00.000Z'))).toMatchObject({
      allowed: true,
      effectiveEndDate: '2026-12-26',
      todayIST: '2026-12-26',
    });
  });

  test('extending a 1-day trip into a 2-day trip immediately locks End-Trip until the new endDate', () => {
    const beforeExt = canEndTripToday(oneDay, new Date('2026-12-24T12:00:00.000Z'));
    expect(beforeExt.allowed).toBe(true);
    expect(beforeExt.isMultiDay).toBe(false);

    const afterExt = { ...oneDay, endDate: '2026-12-25' };
    const gateAfter = canEndTripToday(afterExt, new Date('2026-12-24T12:00:00.000Z'));
    expect(gateAfter).toMatchObject({
      allowed: false,
      reason: 'before_end_date',
      effectiveEndDate: '2026-12-25',
      isMultiDay: true,
    });
  });
});
