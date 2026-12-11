import {
  parseBookingCalendarDate,
  getBookingEffectiveEndDate,
  isBookingDatePassed,
  isBookingExpired,
  isBookingOverdueInProgress,
  isActiveBooking,
  isPastBooking,
} from '../src/utils/bookingLifecycleUtils';

// Fixed "now": 15 Jun 2026, mid-afternoon local time.
const NOW = new Date(2026, 5, 15, 15, 30, 0);
const ymd = (offsetDays: number): string => {
  const d = new Date(2026, 5, 15 + offsetDays);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};
const YESTERDAY = ymd(-1);
const TODAY = ymd(0);
const TOMORROW = ymd(1);

describe('parseBookingCalendarDate', () => {
  it('parses YYYY-MM-DD as local midnight of that exact day', () => {
    const d = parseBookingCalendarDate('2026-06-14')!;
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 5, 14, 0]);
  });

  it('keeps the written calendar day of an ISO timestamp (no UTC off-by-one)', () => {
    for (const iso of ['2026-06-14T00:00:00.000Z', '2026-06-14T23:59:59Z', '2026-06-14T05:30:00+05:30']) {
      const d = parseBookingCalendarDate(iso)!;
      expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 5, 14]);
    }
  });

  it('returns null for empty or invalid input', () => {
    expect(parseBookingCalendarDate(undefined)).toBeNull();
    expect(parseBookingCalendarDate('')).toBeNull();
    expect(parseBookingCalendarDate('not a date')).toBeNull();
    expect(parseBookingCalendarDate('2026-02-31')).toBeNull();
  });
});

describe('getBookingEffectiveEndDate', () => {
  it('prefers endDate for multi-day bookings and falls back to the start date', () => {
    expect(getBookingEffectiveEndDate({ startDate: YESTERDAY, endDate: TOMORROW })!.getDate()).toBe(16);
    expect(getBookingEffectiveEndDate({ date: YESTERDAY })!.getDate()).toBe(14);
  });
});

describe('pre-trip bookings dated yesterday', () => {
  it.each(['pending', 'requested', 'accepted', 'awaiting_payment', 'awaiting_confirmation_payment', 'negotiating'])(
    '%s is expired, not active, and past',
    (status) => {
      const b = { status, date: YESTERDAY };
      expect(isBookingDatePassed(b, NOW)).toBe(true);
      expect(isBookingExpired(b, NOW)).toBe(true);
      expect(isActiveBooking(b, NOW)).toBe(false);
      expect(isPastBooking(b, NOW)).toBe(true);
    }
  );
});

describe('date windows', () => {
  it('a booking for today is NOT passed and stays active', () => {
    const b = { status: 'accepted', date: TODAY };
    expect(isBookingDatePassed(b, NOW)).toBe(false);
    expect(isBookingExpired(b, NOW)).toBe(false);
    expect(isActiveBooking(b, NOW)).toBe(true);
    expect(isPastBooking(b, NOW)).toBe(false);
  });

  it('a multi-day booking spanning yesterday to tomorrow is active', () => {
    const b = { status: 'accepted', startDate: YESTERDAY, endDate: TOMORROW };
    expect(isBookingExpired(b, NOW)).toBe(false);
    expect(isActiveBooking(b, NOW)).toBe(true);
  });

  it('a multi-day booking from 3 days ago to yesterday is expired', () => {
    const b = { status: 'accepted', startDate: ymd(-3), endDate: YESTERDAY };
    expect(isBookingExpired(b, NOW)).toBe(true);
    expect(isActiveBooking(b, NOW)).toBe(false);
    expect(isPastBooking(b, NOW)).toBe(true);
  });

  it('a booking with no parseable date is never expired', () => {
    const b = { status: 'requested' };
    expect(isBookingExpired(b, NOW)).toBe(false);
    expect(isActiveBooking(b, NOW)).toBe(true);
  });
});

describe('in_progress overdue', () => {
  it('yesterday in_progress is overdue but remains active (not expired)', () => {
    const b = { status: 'in_progress', date: YESTERDAY };
    expect(isBookingOverdueInProgress(b, NOW)).toBe(true);
    expect(isBookingExpired(b, NOW)).toBe(false);
    expect(isActiveBooking(b, NOW)).toBe(true);
    expect(isPastBooking(b, NOW)).toBe(false);
  });

  it('today in_progress is not overdue', () => {
    expect(isBookingOverdueInProgress({ status: 'in_progress', date: TODAY }, NOW)).toBe(false);
  });
});

describe('terminal bookings', () => {
  it.each(['completed', 'cancelled', 'cancelled_by_customer', 'cancelled_by_driver', 'rejected'])(
    '%s is not expired but is past, regardless of date',
    (status) => {
      for (const date of [YESTERDAY, TODAY, TOMORROW]) {
        const b = { status, date };
        expect(isBookingExpired(b, NOW)).toBe(false);
        expect(isActiveBooking(b, NOW)).toBe(false);
        expect(isPastBooking(b, NOW)).toBe(true);
      }
    }
  );
});
