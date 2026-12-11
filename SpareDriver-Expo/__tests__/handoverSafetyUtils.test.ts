const mockCache = new Map<string, string>();
let mockShouldThrow = false;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => {
    if (mockShouldThrow) throw new Error('storage down');
    return mockCache.has(k) ? mockCache.get(k)! : null;
  }),
  setItem: jest.fn(async (k: string, v: string) => {
    if (mockShouldThrow) throw new Error('storage down');
    mockCache.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockCache.delete(k);
  }),
}));

import {
  CHECK_IN_SNOOZE_MS,
  evaluateSafetyCheckIn,
  getExpectedStartTripOtp,
  getExpectedTripEndTime,
  isLateNightHour,
  loadLastCheckInTimestamp,
  saveLastCheckInTimestamp,
  shouldShowCustomerStartOtp,
  verifyStartTripOtp,
} from '../src/utils/handoverSafetyUtils';

const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m).getTime();

beforeEach(() => {
  mockCache.clear();
  mockShouldThrow = false;
});

describe('getExpectedStartTripOtp', () => {
  const base = { id: 'b1', customerId: 'c1', driverId: 'd1', startDate: '2026-12-10' };

  it('uses a valid stored 4-digit OTP', () => {
    expect(getExpectedStartTripOtp({ ...base, startOtp: '4821' })).toBe('4821');
  });

  it('ignores an invalid stored OTP and falls back to a derived one', () => {
    const otp = getExpectedStartTripOtp({ ...base, startOtp: '12' });
    expect(otp).toMatch(/^\d{4}$/);
    expect(otp).toBe(getExpectedStartTripOtp(base));
  });

  it('keeps the fallback within 1000-9999', () => {
    for (let i = 0; i < 500; i++) {
      const n = Number(getExpectedStartTripOtp({ ...base, id: `booking-${i}` }));
      expect(n).toBeGreaterThanOrEqual(1000);
      expect(n).toBeLessThanOrEqual(9999);
    }
  });

  it('is deterministic', () => {
    expect(getExpectedStartTripOtp(base)).toBe(getExpectedStartTripOtp({ ...base }));
  });

  it('differs across bookings', () => {
    const otps = new Set(
      Array.from({ length: 50 }, (_, i) => getExpectedStartTripOtp({ ...base, id: `id-${i}` })),
    );
    expect(otps.size).toBeGreaterThan(40);
    expect(getExpectedStartTripOtp(base)).not.toBe(getExpectedStartTripOtp({ ...base, id: 'b2' }));
  });
});

describe('verifyStartTripOtp', () => {
  it('accepts an exact match', () => {
    expect(verifyStartTripOtp('4821', '4821')).toBe(true);
  });
  it('trims whitespace', () => {
    expect(verifyStartTripOtp(' 4821 ', '4821')).toBe(true);
  });
  it('rejects wrong digits', () => {
    expect(verifyStartTripOtp('4822', '4821')).toBe(false);
  });
  it('rejects non-4-digit input', () => {
    expect(verifyStartTripOtp('482', '4821')).toBe(false);
    expect(verifyStartTripOtp('48211', '4821')).toBe(false);
    expect(verifyStartTripOtp('48a1', '48a1')).toBe(false);
    expect(verifyStartTripOtp('', '')).toBe(false);
  });
});

describe('shouldShowCustomerStartOtp', () => {
  it('is true for an accepted booking awaiting start', () => {
    expect(shouldShowCustomerStartOtp({ status: 'accepted', escrowStatus: 'held' })).toBe(true);
    expect(
      shouldShowCustomerStartOtp({ status: 'accepted', startConfirmation: { status: 'pending' } }),
    ).toBe(true);
  });
  it.each([
    'requested',
    'negotiating',
    'awaiting_confirmation_payment',
    'in_progress',
    'completed',
    'rejected',
    'cancelled_by_customer',
    'cancelled_by_driver',
  ])('is false for %s', status => {
    expect(shouldShowCustomerStartOtp({ status })).toBe(false);
  });
  it('is false for a missing booking or an open safety concern', () => {
    expect(shouldShowCustomerStartOtp(null)).toBe(false);
    expect(
      shouldShowCustomerStartOtp({ status: 'accepted', startConfirmation: { status: 'safety_concern' } }),
    ).toBe(false);
  });
});

describe('late-night detection', () => {
  it('flags 22:00 through 04:59', () => {
    [22, 23, 0, 1, 4].forEach(h => expect(isLateNightHour(new Date(at(h)))).toBe(true));
    expect(isLateNightHour(new Date(at(4, 59)))).toBe(true);
  });
  it('does not flag daytime', () => {
    [5, 9, 12, 18, 21].forEach(h => expect(isLateNightHour(new Date(at(h)))).toBe(false));
    expect(isLateNightHour(new Date(at(21, 59)))).toBe(false);
  });
});

describe('evaluateSafetyCheckIn', () => {
  it('prompts late at night during a trip', () => {
    expect(evaluateSafetyCheckIn({ status: 'in_progress', now: at(23) })).toEqual({
      shouldPrompt: true,
      reason: 'late_night',
      recentlyCheckedIn: false,
    });
  });

  it('does not prompt in the daytime within the expected end', () => {
    const r = evaluateSafetyCheckIn({ status: 'in_progress', now: at(14), expectedEndTime: at(15) });
    expect(r.shouldPrompt).toBe(false);
    expect(r.reason).toBeNull();
  });

  it('prompts when more than 60 minutes past the expected end', () => {
    expect(
      evaluateSafetyCheckIn({ status: 'in_progress', now: at(16, 1), expectedEndTime: at(15) }),
    ).toMatchObject({ shouldPrompt: true, reason: 'overtime' });
    expect(
      evaluateSafetyCheckIn({ status: 'in_progress', now: at(15, 59), expectedEndTime: at(15) }).shouldPrompt,
    ).toBe(false);
  });

  it('snoozes for 60 minutes after a check-in', () => {
    const now = at(23, 30);
    const recent = evaluateSafetyCheckIn({ status: 'in_progress', now, lastCheckInAt: now - 10 * 60000 });
    expect(recent).toMatchObject({ shouldPrompt: false, recentlyCheckedIn: true, reason: 'late_night' });
    const stale = evaluateSafetyCheckIn({
      status: 'in_progress',
      now,
      lastCheckInAt: now - CHECK_IN_SNOOZE_MS - 1,
    });
    expect(stale).toMatchObject({ shouldPrompt: true, recentlyCheckedIn: false });
  });

  it.each(['accepted', 'completed', 'cancelled_by_customer', 'requested'])(
    'never prompts for %s',
    status => {
      expect(evaluateSafetyCheckIn({ status, now: at(23), expectedEndTime: at(10) })).toMatchObject({
        shouldPrompt: false,
        reason: null,
      });
    },
  );
});

describe('getExpectedTripEndTime', () => {
  it('prefers the confirmed start time', () => {
    const confirmedAt = new Date(at(9)).toISOString();
    expect(getExpectedTripEndTime({ durationHours: 3, startConfirmation: { confirmedAt } })).toBe(at(12));
  });
  it('falls back to the scheduled local date and time', () => {
    expect(getExpectedTripEndTime({ date: '2026-12-10', startTime: '09:30', durationHours: 2 })).toBe(
      at(11, 30),
    );
    expect(getExpectedTripEndTime({ date: '2026-12-10', startTime: '1:00 PM' })).toBe(at(17));
  });
  it('returns null without a date', () => {
    expect(getExpectedTripEndTime({})).toBeNull();
    expect(getExpectedTripEndTime(null)).toBeNull();
  });
});

describe('check-in persistence', () => {
  it('round-trips a timestamp', async () => {
    await saveLastCheckInTimestamp('b1', 1700000000000);
    expect(await loadLastCheckInTimestamp('b1')).toBe(1700000000000);
    expect(await loadLastCheckInTimestamp('other')).toBeNull();
  });
  it('never throws when storage fails', async () => {
    mockShouldThrow = true;
    await expect(saveLastCheckInTimestamp('b1', 1)).resolves.toBeUndefined();
    await expect(loadLastCheckInTimestamp('b1')).resolves.toBeNull();
  });
});
