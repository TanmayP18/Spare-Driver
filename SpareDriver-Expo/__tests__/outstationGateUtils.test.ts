jest.mock('@react-native-firebase/firestore', () => ({}));

import { selectCreditsToPublish } from '../src/services/tripCreditService';
import { Booking } from '../src/types';
import {
  countEligibleCompletedLocalTrips,
  evaluateOutstationEligibility,
  isOutstationBookingType,
} from '../src/utils/outstationGateUtils';
import { bookingSubmitErrorKey } from '../src/utils/bookingRequest';

const DRIVER = 'driver_1';
const START = '2026-12-01T04:00:00.000Z';
const hoursAfterStart = (h: number) => new Date(Date.parse(START) + h * 3600000).toISOString();

let nextId = 0;
const trip = (over: Partial<Booking> = {}): Booking =>
  ({
    id: `b${++nextId}`,
    driverId: DRIVER,
    customerId: 'customer_1',
    status: 'completed',
    tripType: 'local',
    tripStartedAt: START,
    completedAt: hoursAfterStart(8),
    ...over,
  } as Booking);
const trips = (n: number, over?: Partial<Booking>) => Array.from({ length: n }, () => trip(over));

const evaluate = (completedLocalTrips: number, averageRating: number, reviewCount: number, fastTrack = false) =>
  evaluateOutstationEligibility({
    completedLocalTrips,
    averageRating,
    reviewCount,
    outstationFastTrackApproved: fastTrack,
  });

describe('evaluateOutstationEligibility', () => {
  test.each([
    [4, 4.8, 4, false],
    [5, 4.2, 3, false],
    [5, 4.29, 3, false],
    [5, 4.3, 2, false],
    [5, 4.3, 3, true],
    [0, 0, 0, false],
  ])('%i trips, %f stars, %i reviews: unlocked = %s', (localTrips, rating, reviews, unlocked) => {
    expect(evaluate(localTrips, rating, reviews)).toMatchObject({ unlocked, unlockedByFastTrack: false });
  });

  test('Admin fast-track unlocks a driver with no history', () => {
    expect(evaluate(0, 0, 0, true)).toMatchObject({ unlocked: true, unlockedByFastTrack: true, progressFraction: 1 });
  });

  test('a driver who also earned it is not reported as fast-tracked', () => {
    expect(evaluate(5, 4.3, 3, true)).toMatchObject({ unlocked: true, unlockedByFastTrack: false });
  });

  test('reports the exact remaining gap', () => {
    const gate = evaluate(3, 4.6, 2);
    expect(gate).toMatchObject({ remainingLocalTrips: 2, remainingReviews: 1, ratingMet: true, needsHigherRating: false });
    expect(gate.progressFraction).toBeCloseTo((3 / 5 + 2 / 3 + 1) / 3);
    expect(evaluate(5, 4.0, 3).needsHigherRating).toBe(true);
  });

  test('missing or broken values stay locked', () => {
    expect(evaluateOutstationEligibility({}).unlocked).toBe(false);
    expect(evaluate(NaN, NaN, -3)).toMatchObject({ unlocked: false, localTripsCount: 0, rating: 0, reviewCount: 0 });
  });
});

describe('countEligibleCompletedLocalTrips', () => {
  test('leaves out trips under 4 hours', () => {
    const short = trip({ completedAt: hoursAfterStart(3.9) });
    expect(countEligibleCompletedLocalTrips([...trips(4), short], DRIVER)).toBe(4);
    expect(countEligibleCompletedLocalTrips([trip({ completedAt: hoursAfterStart(4) })], DRIVER)).toBe(1);
  });

  test('leaves out Outstation trips, self-bookings, unfinished trips and other drivers', () => {
    const mixed = [
      trip({ tripType: 'outstation' }),
      trip({ customerId: DRIVER }),
      trip({ status: 'in_progress' }),
      trip({ driverId: 'driver_2' }),
      trip(),
    ];
    expect(countEligibleCompletedLocalTrips(mixed, DRIVER)).toBe(1);
  });

  test('legacy bookings without timestamps still count', () => {
    expect(countEligibleCompletedLocalTrips(trips(5, { tripStartedAt: undefined, completedAt: undefined }), DRIVER)).toBe(5);
  });

  test('seeded trips apply only until a completed booking exists', () => {
    expect(countEligibleCompletedLocalTrips([], DRIVER, 42)).toBe(42);
    expect(countEligibleCompletedLocalTrips([trip({ status: 'requested' })], DRIVER, 42)).toBe(42);
    expect(countEligibleCompletedLocalTrips([trip()], DRIVER, 42)).toBe(1);
  });
});

test('Outstation by choice or by the 30 km auto-lock', () => {
  expect(isOutstationBookingType('outstation')).toBe(true);
  expect(isOutstationBookingType('local', true)).toBe(true);
  expect(isOutstationBookingType('local')).toBe(false);
  expect(isOutstationBookingType(undefined)).toBe(false);
});

test('the customer sees why a locked driver cannot be booked', () => {
  expect(bookingSubmitErrorKey({ code: 'outstation_unlock_required' })).toBe('ogDriverLocked');
});

describe('selectCreditsToPublish', () => {
  test('publishes only as many local credits as the gate needs', () => {
    expect(selectCreditsToPublish(DRIVER, 'driver', trips(9), [])).toHaveLength(5);
    const existing = trips(4).map((b) => ({ bookingId: b.id, countsAsLocal: true }));
    expect(selectCreditsToPublish(DRIVER, 'driver', trips(9), existing)).toHaveLength(1);
  });

  test('never repeats a credit or credits a self-booking', () => {
    const done = trip();
    expect(
      selectCreditsToPublish(DRIVER, 'driver', [done, trip({ customerId: DRIVER })], [{ bookingId: done.id, countsAsLocal: true }])
    ).toEqual([]);
  });

  test('a driver with only Outstation trips publishes one non-local marker', () => {
    expect(selectCreditsToPublish(DRIVER, 'driver', trips(3, { tripType: 'outstation' }), [])).toEqual([
      { bookingId: expect.any(String), countsAsLocal: false },
    ]);
  });

  test('a customer needs at most two', () => {
    expect(selectCreditsToPublish('customer_1', 'customer', trips(6), [])).toHaveLength(5);
  });
});
