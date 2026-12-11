/**
 * Pure booking-request helpers (src/utils/bookingRequest.ts) and the submit guard
 * (src/utils/submitGuard.ts) used by BookingReview.
 */
import {
  bookingSubmitErrorKey,
  NewBookingInput,
  priceForRequest,
  stripUndefined,
  validateBookingRequestInput,
} from '../src/utils/bookingRequest';
import { createSingleFlight } from '../src/utils/submitGuard';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';
import { translations } from '../src/i18n/translations';

const CUSTOMER = 'cust-1';

const input = (over: Partial<NewBookingInput> = {}): NewBookingInput => ({
  customerId: CUSTOMER,
  driverId: 'drv-1',
  date: '25 Oct 2026',
  startTime: '9:00 AM',
  durationHours: 8,
  pickupLocation: 'Kolhapur',
  serviceType: 'local_daily',
  estimatedRate: 800,
  ...over,
});

const codeOf = (fn: () => void): string | undefined => {
  try {
    fn();
  } catch (e: any) {
    return e.code;
  }
  return undefined;
};

describe('stripUndefined', () => {
  test('removes undefined fields from the booking form, including nested maps and arrays', () => {
    const cleaned = stripUndefined({
      customerId: 'c',
      estimatedReturnTime: undefined,
      distanceKm: undefined,
      rateCardSnapshot: { dailyRateLocal: 800, termsAndConditions: undefined },
      negotiationHistory: [{ id: 'o1', note: undefined }, undefined],
    });
    expect(cleaned).toEqual({
      customerId: 'c',
      rateCardSnapshot: { dailyRateLocal: 800 },
      negotiationHistory: [{ id: 'o1' }],
    });
    expect(Object.keys(cleaned)).not.toContain('estimatedReturnTime');
  });

  test('keeps null, 0, false, empty strings and non-plain objects', () => {
    const when = new Date('2026-10-25T09:00:00.000Z');
    const cleaned = stripUndefined({ a: null, b: 0, c: false, d: '', e: when, f: [] as string[] });
    expect(cleaned).toEqual({ a: null, b: 0, c: false, d: '', e: when, f: [] });
    expect(cleaned.e).toBe(when);
  });
});

describe('validateBookingRequestInput', () => {
  test('accepts a complete request from the signed-in customer', () => {
    expect(() => validateBookingRequestInput(input(), CUSTOMER)).not.toThrow();
  });

  test('requires a signed-in user who is the booking customer (no "unknown" fallback)', () => {
    expect(codeOf(() => validateBookingRequestInput(input(), null))).toBe('unauthenticated');
    expect(codeOf(() => validateBookingRequestInput(input({ customerId: 'unknown' }), CUSTOMER))).toBe('customer_mismatch');
    expect(codeOf(() => validateBookingRequestInput(input({ customerId: 'someone-else' }), CUSTOMER))).toBe('customer_mismatch');
  });

  test('requires a driver other than the customer, a date and a pickup location', () => {
    expect(codeOf(() => validateBookingRequestInput(input({ driverId: '' }), CUSTOMER))).toBe('missing_driver');
    expect(codeOf(() => validateBookingRequestInput(input({ driverId: CUSTOMER }), CUSTOMER))).toBe('invalid_driver');
    expect(codeOf(() => validateBookingRequestInput(input({ date: '', startDate: undefined }), CUSTOMER))).toBe('missing_date');
    expect(codeOf(() => validateBookingRequestInput(input({ pickupLocation: '   ' }), CUSTOMER))).toBe('missing_pickup');
  });
});

describe('priceForRequest', () => {
  test('uses the given rate card: local day, outstation day, multi-day rate, night allowance and food arrangement', () => {
    const card = { ...DEFAULT_STANDARD_RATE_CARD, dailyRateLocal: 1000, dailyRateOutstation: 1500, multiDayDiscountDailyRate: 1200, foodAllowancePerDay: 500 };
    expect(priceForRequest(input({ tripType: 'local', daysCount: 1 }), card)).toBe(1000 + 500);
    expect(priceForRequest(input({ tripType: 'local', daysCount: 1, foodArrangement: 'provided_by_customer' }), card)).toBe(1000);
    expect(priceForRequest(input({ tripType: 'outstation', daysCount: 1 }), card)).toBe(1500 + 500);
    // Night allowance is no longer charged, whatever the rate card says.
    const withLegacyNight = { ...card, nightAllowance: 300 };
    expect(priceForRequest(input({ tripType: 'outstation', daysCount: 3 }), withLegacyNight)).toBe((3 * 1200) + (3 * 500));
    expect(priceForRequest(input({ daysCount: 2 }), withLegacyNight)).toBe((2 * 1200) + (2 * 500));
  });
});

describe('bookingSubmitErrorKey', () => {
  const cases: Array<[unknown, string]> = [
    [{ code: 'rate_card_changed' }, 'rateCardChangedMessage'],
    [{ code: 'rate_card_unavailable' }, 'rateCardUnavailableMessage'],
    [{ code: 'schedule_conflict' }, 'scheduleConflictMessage'],
    [{ code: 'unauthenticated' }, 'authRequiredMessage'],
    [{ code: 'customer_mismatch' }, 'authRequiredMessage'],
    [{ code: 'missing_pickup' }, 'bookingDetailsIncomplete'],
    [{ code: 'firestore/permission-denied' }, 'bookingPermissionDenied'],
    [{ code: 'firestore/unavailable' }, 'bookingFailedMessage'],
    [new Error('boom'), 'bookingFailedMessage'],
    [undefined, 'bookingFailedMessage'],
  ];
  test.each(cases)('%j -> %s', (error, key) => {
    expect(bookingSubmitErrorKey(error)).toBe(key);
  });

  test('every message key and the alert titles exist in en, mr and hi', () => {
    const keys = [...new Set(cases.map(([, key]) => key)), 'authRequiredTitle', 'bookingFailedTitle'];
    for (const key of keys) {
      const entry = (translations as Record<string, Record<string, string>>)[key];
      expect(entry).toBeDefined();
      for (const lang of ['en', 'mr', 'hi']) {
        expect(entry[lang]).toEqual(expect.any(String));
        expect(entry[lang].length).toBeGreaterThan(0);
      }
    }
  });
});

describe('createSingleFlight (Send Request double-tap guard)', () => {
  test('a second tap while the first submission is in flight is dropped', async () => {
    const guard = createSingleFlight();
    let calls = 0;
    let release!: () => void;
    const task = () => {
      calls++;
      return new Promise<string>((resolve) => { release = () => resolve('done'); });
    };

    const first = guard.run(task);
    const second = guard.run(task);
    expect(guard.isRunning()).toBe(true);
    await expect(second).resolves.toEqual({ started: false });

    release();
    await expect(first).resolves.toEqual({ started: true, value: 'done' });
    expect(calls).toBe(1);
    expect(guard.isRunning()).toBe(false);
  });

  test('a failed submission releases the guard and propagates the error, so the user can retry', async () => {
    const guard = createSingleFlight();
    await expect(guard.run(() => Promise.reject(new Error('network down')))).rejects.toThrow('network down');
    expect(guard.isRunning()).toBe(false);
    await expect(guard.run(async () => 'retried')).resolves.toEqual({ started: true, value: 'retried' });
  });
});
