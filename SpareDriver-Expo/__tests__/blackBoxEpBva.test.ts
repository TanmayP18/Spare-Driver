/**
 * Formal black-box suite: equivalence partitioning (EP) and boundary value analysis (BVA) against
 * the locked V2.5 rules. Expected values come from the specification, not from the code.
 */
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
}));
jest.mock('../src/utils/localNotificationService', () => ({
  NOTIFICATION_CHANNELS: { tripUpdates: 'trip-updates' },
  configureNotificationHandler: jest.fn(),
  ensureNotificationChannels: async () => undefined,
  ensureNotificationPermissions: async () => false, // the code then comes back as `fallbackCode`
}));
jest.mock('expo-notifications', () => ({ AndroidNotificationPriority: {} }));

import type { Booking, Review } from '../src/types';
import { calculateCancellationRefundBreakdown } from '../src/utils/bookingStateMachine';
import {
  SavedGarageCar,
  evaluateCustomerTrustTiers,
  formatIndianRegistrationNumber,
  isValidIndianRegistrationNumber,
  upsertGarageCar,
  validateGarageCar,
} from '../src/utils/customerTrustUtils';
import {
  compareByWeightedRating,
  computeSmoothedRating,
  filterRevealedDriverReviews,
  getRatingLabel,
  summarizeDriverRating,
} from '../src/utils/driverReviewRatings';
import { countEligibleCompletedLocalTrips, evaluateOutstationEligibility } from '../src/utils/outstationGateUtils';
import { OTP_EXPIRY_MS, resetOtpSessions, sendRegistrationOtp, verifyRegistrationOtp } from '../src/utils/phoneOtpService';
import {
  calculateConfirmationDepositBreakdown,
  isLegacyDepositBooking,
  resolveBookingDepositBreakdown,
} from '../src/utils/pricingUtils';
import { evaluateCustomerLoyalty } from '../src/utils/retentionAndLoyaltyUtils';
import {
  KOLHAPUR_CENTER,
  clearRoadDistanceCache,
  evaluateTripOutstationRule,
  fetchRealRoadDistanceKm,
} from '../src/utils/roadDistanceUtils';
import { isWithinInlinePhotoBudget, shouldHighlightSafeArrivalPrompt } from '../src/utils/safetySuiteUtils';
import {
  evaluateTravelVolumeWaiver,
  getISTMonthKey,
  hasOverlappingFleetVehicleBooking,
} from '../src/utils/travelCompanyUtils';
import { evaluateContactPrivacy } from '../src/utils/trustHandoverUtils';
import { isBlindReviewRevealed } from '../src/utils/twoWayReviewUtils';
import { isValidIndianUpiId } from '../src/utils/upiUtils';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const at = (iso: string, offsetMs = 0) => new Date(Date.parse(iso) + offsetMs);

describe('1. Distance and the 30 km auto-lock', () => {
  const pickupCoords = { ...KOLHAPUR_CENTER };
  const inside = { lat: 16.72, lng: 74.26 };
  /** One degree of latitude is 111.19 km, so these sit just inside and just outside 30 km. */
  const northBy = (km: number) => ({ lat: KOLHAPUR_CENTER.lat + km / 111.195, lng: KOLHAPUR_CENTER.lng });

  it.each([
    [0, false],
    [29.9, false],
    [30.0, false],
    [30.1, true],
    [250, true],
  ])('road distance %s km locks Outstation: %s', (roadDistanceKm, locked) => {
    const result = evaluateTripOutstationRule({ pickupCoords, destinationCoords: inside, roadDistanceKm });
    expect(result.mustBeOutstation).toBe(locked);
    expect(result.effectiveKm).toBe(roadDistanceKm);
  });

  it.each([
    [29.9, false],
    [30.1, true],
  ])('a destination %s km from Kolhapur centre is outside the zone: %s', (km, locked) => {
    const result = evaluateTripOutstationRule({ destinationCoords: northBy(km), roadDistanceKm: null });
    expect(result.mustBeOutstation).toBe(locked);
    // The straight-line number that decided the lock is never exposed for display.
    expect(result.effectiveKm).toBeNull();
  });

  it('gives no distance at all when the road service fails', async () => {
    const originalFetch = globalThis.fetch;
    try {
      const answers = [
        async () => ({ ok: false }),
        async () => ({ ok: true, json: async () => ({ code: 'NoRoute' }) }),
        async () => Promise.reject(new Error('offline')),
      ];
      for (const answer of answers) {
        clearRoadDistanceCache();
        globalThis.fetch = answer as any;
        expect(await fetchRealRoadDistanceKm(pickupCoords, inside)).toBeNull();
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('unlocks Local when the destination moves back under 30 km', () => {
    const evaluate = (roadDistanceKm: number, destinationCoords: { lat: number; lng: number }) =>
      evaluateTripOutstationRule({ pickupCoords, destinationCoords, roadDistanceKm }).mustBeOutstation;
    expect(evaluate(45, northBy(40))).toBe(true);
    expect(evaluate(12, inside)).toBe(false);
  });
});

describe('2a. Zero-commission deposit', () => {
  const fares = [0, 1, 199, 200, 201, 800, 1000, 99999];
  it.each(fares.flatMap((fare) => [[fare, false], [fare, true]] as [number, boolean][]))(
    'fare %s with fee waived %s balances to the rupee',
    (fare, platformFeeWaived) => {
      const d = calculateConfirmationDepositBreakdown(fare, { platformFeeWaived });
      expect(d.platformFee).toBe(platformFeeWaived ? 0 : 10);
      expect(d.driverSettlementAdvance).toBe(Math.min(200, fare));
      expect(d.driverSettlementAdvance + d.platformFee).toBe(d.totalDeposit);
      expect(d.driverSettlementAdvance + d.balanceToDriver).toBe(fare);
      expect(d.customerTotalOutlay).toBe(fare + d.platformFee);
    },
  );

  it('keeps a legacy 190 + 10 booking exactly as it was sold', () => {
    const legacy = { confirmationDepositAmount: 200, platformFeeAmount: 10, driverSettlementAmount: 190, agreedPrice: 1000 };
    const before = JSON.stringify(legacy);
    expect(resolveBookingDepositBreakdown(legacy)).toEqual({ totalDeposit: 200, driverSettlementAdvance: 190, platformFee: 10 });
    expect(isLegacyDepositBooking(legacy)).toBe(true);
    expect(JSON.stringify(legacy)).toBe(before);
  });
});

describe('2b. Cancellation refund matrix (IST)', () => {
  /** 30 Dec 2026, 09:00 IST. */
  const START = '2026-12-30T03:30:00.000Z';
  const booking = (extra: Partial<Booking> = {}): Partial<Booking> => ({
    status: 'accepted',
    startDate: '2026-12-30',
    startTime: '09:00 AM',
    agreedPrice: 1000,
    escrowStatus: 'held',
    confirmationDepositAmount: 210,
    platformFeeAmount: 10,
    driverSettlementAmount: 200,
    paidAt: '2026-12-27T00:00:00.000Z',
    ...extra,
  });
  const split = (b: Partial<Booking>, by: 'customer' | 'driver', now: Date) => {
    const r = calculateCancellationRefundBreakdown(b, by, now);
    return [r.customerRefundAmount, r.driverPayoutAmount, r.retainedPlatformFee];
  };

  it.each([
    ['8h00m01s before', -(8 * HOUR + SECOND), [200, 0, 10]],
    ['8h00m00s before', -8 * HOUR, [200, 0, 10]],
    ['7h59m59s before', -(8 * HOUR - SECOND), [0, 200, 10]],
    ['at the start time', 0, [0, 200, 10]],
  ])('customer cancels %s', (_label, offset, expected) => {
    expect(split(booking(), 'customer', at(START, offset))).toEqual(expected);
  });

  it.each([
    ['14m59s', 15 * MINUTE - SECOND, [200, 0, 10]],
    ['15m00s', 15 * MINUTE, [200, 0, 10]],
    ['15m01s', 15 * MINUTE + SECOND, [0, 200, 10]],
  ])('customer cancels a same-day booking %s after paying', (_label, sincePaid, expected) => {
    const paidAt = at(START, -2 * HOUR).toISOString();
    expect(split(booking({ paidAt }), 'customer', at(paidAt, sincePaid))).toEqual(expected);
  });

  it.each([
    ['1h before', -HOUR],
    ['at the start', 0],
    ['24h after', 24 * HOUR],
  ])('driver cancels %s: the customer gets all 210 back', (_label, offset) => {
    expect(split(booking(), 'driver', at(START, offset))).toEqual([210, 0, 0]);
  });

  it('refunds a legacy 190 + 10 booking in full when the customer cancels in time', () => {
    const legacy = booking({ confirmationDepositAmount: 200, driverSettlementAmount: 190 });
    expect(split(legacy, 'customer', at(START, -9 * HOUR))).toEqual([200, 0, 0]);
  });

  it.each([
    ['2026-02-30', 'a day that does not exist'],
    ['garbage', 'an unreadable date'],
  ])('never treats %s (%s) as a free cancellation', (startDate) => {
    expect(split(booking({ startDate, date: startDate }), 'customer', at(START, -99 * HOUR))).toEqual([0, 200, 10]);
  });
});

describe('3. Outstation gate', () => {
  it.each([
    [4, 5.0, 10, false, false],
    [5, 4.29, 3, false, false],
    [5, 4.3, 2, false, false],
    [5, 4.3, 3, false, true],
    [0, 0, 0, true, true],
    [0, 0, 0, false, false],
  ])('trips %s, rating %s, reviews %s, fast-track %s: unlocked %s', (trips, rating, reviews, fastTrack, unlocked) => {
    expect(
      evaluateOutstationEligibility({
        completedLocalTrips: trips,
        averageRating: rating,
        reviewCount: reviews,
        outstationFastTrackApproved: fastTrack,
      }).unlocked,
    ).toBe(unlocked);
  });

  const trip = (minutes: number, extra: Partial<Booking> = {}): Partial<Booking> => ({
    id: `b${minutes}`,
    driverId: 'd1',
    customerId: 'c1',
    status: 'completed',
    tripType: 'local',
    tripStartedAt: '2026-12-01T04:00:00.000Z',
    completedAt: at('2026-12-01T04:00:00.000Z', minutes * MINUTE).toISOString(),
    ...extra,
  });

  it('counts a 4h00m trip but not a 3h59m trip', () => {
    expect(countEligibleCompletedLocalTrips([trip(239)], 'd1')).toBe(0);
    expect(countEligibleCompletedLocalTrips([trip(240)], 'd1')).toBe(1);
  });

  it('does not count Outstation, self-booked or other drivers\' trips', () => {
    const trips = [
      trip(300),
      trip(301, { tripType: 'outstation' }),
      trip(302, { customerId: 'd1' }),
      trip(303, { driverId: 'd2' }),
    ];
    expect(countEligibleCompletedLocalTrips(trips, 'd1')).toBe(1);
  });
});

describe('4. Bayesian rating and the 48h blind review', () => {
  const COMPLETED = '2026-12-20T10:00:00.000Z';
  const reveal = (elapsed: number, both = false, tripCompletedAt: string | undefined = COMPLETED) =>
    isBlindReviewRevealed({ hasCustomerReview: true, hasDriverReview: both, tripCompletedAt, now: at(COMPLETED, elapsed) });

  it.each([
    ['47h59m, one side', 48 * HOUR - MINUTE, false, false],
    ['48h00m, one side', 48 * HOUR, false, true],
    ['1m, both sides', MINUTE, true, true],
  ])('%s: revealed %s', (_label, elapsed, both, expected) => {
    expect(reveal(elapsed, both)).toBe(expected);
  });

  const review = (reviewerUid: string, rating: number, extra: Partial<Review> = {}): Review =>
    ({ id: `${reviewerUid}${rating}`, bookingId: `b_${reviewerUid}`, reviewerUid, revieweeUid: 'd1', rating, reviewText: '', createdAt: COMPLETED, ...extra }) as Review;

  it('always shows a legacy review without tripCompletedAt', () => {
    expect(filterRevealedDriverReviews([review('c1', 5)], new Set(), at(COMPLETED))).toHaveLength(1);
  });

  it('gives a customer who reviewed five times one vote', () => {
    const summary = summarizeDriverRating(Array.from({ length: 5 }, () => review('c1', 5)));
    expect(summary.uniqueReviewCount).toBe(1);
    expect(summary.smoothedRating).toBe(4.25);
  });

  it('ranks one 5.0 review below ten reviews at 4.8', () => {
    expect(computeSmoothedRating(5, 1)).toBeCloseTo(4.25, 5);
    expect(computeSmoothedRating(48, 10)).toBeCloseTo(4.615, 3);
    const newcomer = { avgRating: 5, reviewCount: 1 } as any;
    const proven = { avgRating: 4.8, reviewCount: 10 } as any;
    expect([newcomer, proven].sort(compareByWeightedRating)).toEqual([proven, newcomer]);
  });

  it('shows "New" for a driver with no eligible review', () => {
    expect(summarizeDriverRating([]).averageRating).toBe(0);
    expect(getRatingLabel({ avgRating: 0, reviewCount: 0 } as any, 'New')).toBe('New');
  });
});

describe('5. Loyalty, trust tiers and garage', () => {
  it.each([
    [0, false, false],
    [3, false, false],
    [4, true, false],
    [5, false, true],
    [8, false, true],
    [9, true, true],
  ])('%s completed trips: next fee waived %s, loyal %s', (completed, waived, loyal) => {
    const l = evaluateCustomerLoyalty(completed);
    expect([l.isNextTripFeeWaived, l.isLoyalRider]).toEqual([waived, loyal]);
    expect(calculateConfirmationDepositBreakdown(1000, { platformFeeWaived: waived }).totalDeposit).toBe(waived ? 200 : 210);
  });

  it.each([
    [1, 5.0, false],
    [2, 3.99, false],
    [2, 4.0, true],
  ])('%s trips at %s: Trusted Regular %s', (completedTripsCount, averageRating, expected) => {
    expect(evaluateCustomerTrustTiers({ completedTripsCount, averageRating }).isTrustedRegular).toBe(expected);
  });

  const car = (n: number): SavedGarageCar => ({
    id: `car${n}`, carModel: 'Swift', registrationNumber: `MH 09 AB ${1000 + n}`, fuelType: 'petrol', transmission: 'manual', vehicleType: 'hatchback',
  });

  it('allows ten cars and refuses the eleventh, but still edits a full garage', () => {
    let cars: SavedGarageCar[] = [];
    for (let n = 1; n <= 10; n += 1) {
      const result = upsertGarageCar(cars, car(n));
      expect(result.ok).toBe(true);
      if (result.ok) cars = result.cars;
    }
    expect(cars).toHaveLength(10);
    expect(upsertGarageCar(cars, car(11))).toEqual({ ok: false, errorKey: 'garageErrFull' });
    expect(upsertGarageCar(cars, { ...car(3), carModel: 'Baleno' }).ok).toBe(true);
  });

  it.each([
    ['mh09ab1234', 'MH 09 AB 1234', true],
    [' MH-09-ab-1234 ', 'MH 09 AB 1234', true],
    ['22bh1234aa', '22 BH 1234 AA', true],
    ['MH09ABCD1234', 'MH09ABCD1234', false],
    ['MH09', 'MH09', false],
    ['', '', false],
    ['सुनील', '', false],
  ])('plate %p is stored as %p, valid %s', (input, formatted, valid) => {
    expect(formatIndianRegistrationNumber(input)).toBe(formatted);
    expect(isValidIndianRegistrationNumber(input)).toBe(valid);
    expect(validateGarageCar({ ...car(1), registrationNumber: input }).ok).toBe(valid);
  });
});

describe('6. Travel company volume waiver and car conflicts', () => {
  const done = (n: number, completedAt = '2026-12-10T06:00:00.000Z'): Partial<Booking>[] =>
    Array.from({ length: n }, (_, i) => ({ id: `b${i}`, status: 'completed', customerId: 'tc1', completedAt }));

  it.each([
    [9, false, 210],
    [10, true, 200],
    [11, true, 200],
  ])('%s completed trips this month: waived %s, deposit %s', (count, waived, totalDeposit) => {
    const { feeWaived } = evaluateTravelVolumeWaiver(done(count), 'tc1', at('2026-12-20T06:00:00.000Z'));
    expect(feeWaived).toBe(waived);
    const d = calculateConfirmationDepositBreakdown(1000, { platformFeeWaived: feeWaived });
    expect([d.totalDeposit, d.driverSettlementAdvance]).toEqual([totalDeposit, 200]);
  });

  it('starts a new month at midnight IST, not UTC', () => {
    const lastSecond = at('2026-12-31T18:29:59.000Z');
    const midnight = at('2026-12-31T18:30:00.000Z');
    expect([getISTMonthKey(lastSecond), getISTMonthKey(midnight)]).toEqual(['2026-12', '2027-01']);
    expect(evaluateTravelVolumeWaiver(done(10), 'tc1', lastSecond).feeWaived).toBe(true);
    expect(evaluateTravelVolumeWaiver(done(10), 'tc1', midnight).feeWaived).toBe(false);
    expect(evaluateTravelVolumeWaiver(done(10, midnight.toISOString()), 'tc1', midnight).completedThisMonth).toBe(10);
  });

  it.each([
    ['same car, same dates', 'car1', '2026-12-10', '2026-12-12', true],
    ['same car, last day shared', 'car1', '2026-12-12', '2026-12-14', true],
    ['same car, next day', 'car1', '2026-12-13', '2026-12-14', false],
    ['same car, day before', 'car1', '2026-12-08', '2026-12-09', false],
    ['another car, same dates', 'car2', '2026-12-10', '2026-12-12', false],
    ['same car, end typed before the start', 'car1', '2026-12-11', '2026-12-01', true],
  ])('%s: blocked %s', (_label, vehicle, start, end, blocked) => {
    const active = [{ fleetVehicleId: 'car1', status: 'accepted', startDate: '2026-12-10', endDate: '2026-12-12' }] as Partial<Booking>[];
    expect(hasOverlappingFleetVehicleBooking(active, vehicle, start, end)).toBe(blocked);
  });
});

describe('7. Safety, handover, OTP and contact privacy', () => {
  it.each([
    ['20:59', '2026-12-10T15:29:00.000Z', false],
    ['21:00', '2026-12-10T15:30:00.000Z', true],
    ['05:59', '2026-12-11T00:29:00.000Z', true],
    ['06:00', '2026-12-11T00:30:00.000Z', false],
  ])('at %s IST the safe-arrival prompt is highlighted: %s', (_ist, now, expected) => {
    expect(shouldHighlightSafeArrivalPrompt({ status: 'in_progress', tripType: 'local' } as any, at(now))).toBe(expected);
  });

  it.each([
    ['23h59m', 24 * HOUR - MINUTE, true],
    ['24h00m', 24 * HOUR, false],
    ['24h01m', 24 * HOUR + MINUTE, false],
  ])('%s after completion the phone number is visible: %s', (_label, elapsed, visible) => {
    const completedAt = '2026-12-10T10:00:00.000Z';
    expect(evaluateContactPrivacy({ status: 'completed', completedAt }, Date.parse(completedAt) + elapsed).canShowDirectPhone).toBe(visible);
  });

  it('accepts exactly 650 KB of photos and flags one byte more', () => {
    const photo = (bytes: number) => 'data:image/jpeg;base64,'.padEnd(bytes, 'A');
    expect(isWithinInlinePhotoBudget([photo(325 * 1024), photo(325 * 1024)])).toBe(true);
    expect(isWithinInlinePhotoBudget([photo(325 * 1024), photo(325 * 1024 + 1)])).toBe(false);
  });

  describe('mobile OTP', () => {
    const PHONE = '9876543210';
    let code = '';
    let clock: jest.SpyInstance;
    const wrong = () => (code === '111111' ? '222222' : '111111');
    beforeEach(async () => {
      resetOtpSessions();
      clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
      const sent = await sendRegistrationOtp(PHONE, (key) => key);
      code = (sent.ok && sent.fallbackCode) || '';
      expect(code).toMatch(/^\d{6}$/);
    });
    afterEach(() => clock.mockRestore());

    it('still accepts the right code after four wrong ones', () => {
      for (let left = 4; left >= 1; left -= 1) {
        expect(verifyRegistrationOtp(PHONE, wrong())).toEqual({ ok: false, errorKey: 'otpErrorWrongCode', attemptsLeft: left });
      }
      expect(verifyRegistrationOtp(PHONE, code).ok).toBe(true);
    });

    it('locks on the fifth wrong code, even for the right one afterwards', () => {
      for (let i = 0; i < 4; i += 1) verifyRegistrationOtp(PHONE, wrong());
      expect(verifyRegistrationOtp(PHONE, wrong())).toMatchObject({ errorKey: 'otpErrorLocked' });
      expect(verifyRegistrationOtp(PHONE, code)).toMatchObject({ errorKey: 'otpErrorLocked' });
    });

    it.each([
      [OTP_EXPIRY_MS, true],
      [OTP_EXPIRY_MS + 1, false],
    ])('%s ms after sending the code works: %s', (elapsed, ok) => {
      clock.mockReturnValue(1_000_000 + elapsed);
      expect(verifyRegistrationOtp(PHONE, code).ok).toBe(ok);
    });
  });

  it.each([
    ['valid@okicici', true],
    [' Ramesh.P@OkAxis ', true],
    ['missingat.okicici', false],
    ['two words@okicici', false],
    ['a@@okicici', false],
    ['a@okicici', false],
    ['<script>alert(1)</script>@okicici', false],
    ['', false],
  ])('UPI ID %p is valid: %s', (upi, expected) => {
    expect(isValidIndianUpiId(upi)).toBe(expected);
  });
});
