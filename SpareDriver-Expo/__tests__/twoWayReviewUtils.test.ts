import { Booking, CustomerReview, Review } from '../src/types';
import {
  BLIND_REVEAL_WINDOW_MS,
  collapseReviewsToOnePerCustomer,
  computeCustomerReputationSummary,
  filterAntiFraudCompletedBookings,
  getActiveTripDurationMinutes,
  isBlindReviewRevealed,
  isSelfBooking,
  isTripEligibleForReviewAndReputation,
} from '../src/utils/twoWayReviewUtils';
import { computeReputation } from '../src/utils/reputationEngine';
import { isEligibleForAiBadge } from '../src/utils/driverRecommendationUtils';

const makeCompleted = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'b1',
  customerId: 'cust_1',
  driverId: 'drv_1',
  date: '20 Dec 2026',
  startDate: '2026-12-20',
  endDate: '2026-12-20',
  startTime: '09:00 AM',
  durationHours: 8,
  pickupLocation: 'Tarabai Park',
  serviceType: 'local_daily',
  estimatedRate: 1300,
  status: 'completed',
  tripStartedAt: '2026-12-20T03:30:00.000Z',
  completedAt: '2026-12-20T07:30:00.000Z', // 240 mins (exact 4h)
  ...overrides,
});

describe('twoWayReviewUtils (Feature 1)', () => {
  test('4-hour active duration gate excludes 239m, accepts 240m, preserves legacy missing timestamps, excludes cancelled', () => {
    const start = '2026-12-20T03:30:00.000Z';
    const short = makeCompleted({
      tripStartedAt: start,
      completedAt: new Date(Date.parse(start) + 239 * 60000).toISOString(),
    });
    expect(getActiveTripDurationMinutes(short)).toBe(239);
    expect(isTripEligibleForReviewAndReputation(short)).toBe(false);

    const exact = makeCompleted({
      tripStartedAt: start,
      completedAt: new Date(Date.parse(start) + 240 * 60000).toISOString(),
    });
    expect(isTripEligibleForReviewAndReputation(exact)).toBe(true);

    // Configurable gate (e.g., 300m / 5h)
    expect(isTripEligibleForReviewAndReputation(exact, 300)).toBe(false);

    // Legacy seeded booking without timestamps stays compatible
    const legacy = makeCompleted({ tripStartedAt: undefined, completedAt: undefined });
    expect(getActiveTripDurationMinutes(legacy)).toBeNull();
    expect(isTripEligibleForReviewAndReputation(legacy)).toBe(true);

    // Cancelled / expired never eligible
    expect(isTripEligibleForReviewAndReputation(makeCompleted({ status: 'cancelled_by_customer' }))).toBe(false);
  });

  test('48-hour deterministic blind reveal', () => {
    const completedAt = '2026-12-20T08:00:00.000Z';
    const completedMs = Date.parse(completedAt);

    expect(
      isBlindReviewRevealed({
        hasCustomerReview: true,
        hasDriverReview: false,
        tripCompletedAt: completedAt,
        now: new Date(completedMs + 47 * 3600000),
      })
    ).toBe(false);

    expect(
      isBlindReviewRevealed({
        hasCustomerReview: true,
        hasDriverReview: true,
        tripCompletedAt: completedAt,
        now: new Date(completedMs + 5 * 60000),
      })
    ).toBe(true);

    expect(
      isBlindReviewRevealed({
        hasCustomerReview: false,
        hasDriverReview: true,
        tripCompletedAt: completedAt,
        now: new Date(completedMs + BLIND_REVEAL_WINDOW_MS),
      })
    ).toBe(true);
  });

  test('caution tags require 2+ distinct drivers; 0 revealed ratings returns null (New Customer)', () => {
    const completedAt = '2026-12-15T08:00:00.000Z';
    const empty = computeCustomerReputationSummary('cust_1', [], [], new Date('2026-12-20T08:00:00.000Z'));
    expect(empty.averageRating).toBeNull();
    expect(empty.ratedTripsCount).toBe(0);

    const reviews: CustomerReview[] = [
      {
        id: 'b1',
        bookingId: 'b1',
        customerId: 'cust_1',
        driverId: 'drv_1',
        rating: 2,
        positiveTags: [],
        cautionTags: ['payment_dispute', 'rude_behavior'],
        tripCompletedAt: completedAt,
        tripDurationMinutes: 300,
        createdAt: '2026-12-15T09:00:00.000Z',
      },
      // Same driver flagging again must NOT cross the 2-driver threshold
      {
        id: 'b2',
        bookingId: 'b2',
        customerId: 'cust_1',
        driverId: 'drv_1',
        rating: 3,
        positiveTags: ['paid_on_time'],
        cautionTags: ['payment_dispute'],
        tripCompletedAt: completedAt,
        tripDurationMinutes: 300,
        createdAt: '2026-12-16T09:00:00.000Z',
      },
      {
        id: 'b3',
        bookingId: 'b3',
        customerId: 'cust_1',
        driverId: 'drv_2',
        rating: 2,
        positiveTags: [],
        cautionTags: ['payment_dispute'],
        tripCompletedAt: completedAt,
        tripDurationMinutes: 300,
        createdAt: '2026-12-16T10:00:00.000Z',
      },
    ];

    const summary = computeCustomerReputationSummary('cust_1', reviews, [], new Date('2026-12-20T08:00:00.000Z'));
    expect(summary.ratedTripsCount).toBe(2); // 1 latest vote per distinct driver
    expect(summary.averageRating).toBe(2.5); // (3 + 2) / 2
    expect(summary.visibleCautionTags).toEqual([{ tag: 'payment_dispute', count: 2 }]);
    // rude_behavior only flagged by 1 driver -> hidden!
    expect(summary.visibleCautionTags.find((t) => t.tag === 'rude_behavior')).toBeUndefined();
  });

  test('self-booking guard catches matching UID, normalized phone, and email', () => {
    expect(isSelfBooking(makeCompleted({ customerId: 'u1', driverId: 'u1' }))).toBe(true);
    expect(
      isSelfBooking(
        makeCompleted({ customerId: 'c1', driverId: 'd1' }),
        { phone: '+91 9822000101' },
        { phone: '09822000101' }
      )
    ).toBe(true);
    expect(
      isSelfBooking(
        makeCompleted({ customerId: 'c1', driverId: 'd1' }),
        { email: 'Same@Example.com' },
        { email: 'same@example.com' }
      )
    ).toBe(true);
    expect(
      isSelfBooking(
        makeCompleted({ customerId: 'c1', driverId: 'd1' }),
        { phone: '9822000101', email: 'drv@example.com' },
        { phone: '9822000999', email: 'cust@example.com' }
      )
    ).toBe(false);
  });

  test('anti-fraud engine: 1 vote/customer, max 3 trips/customer, max 2 trips/IST day, unique-customer tier floors', () => {
    const reviews: Review[] = [
      { id: 'r1', bookingId: 'b1', reviewerUid: 'c1', revieweeUid: 'd1', rating: 5, reviewText: '', createdAt: '2026-12-10T10:00:00.000Z', tripDurationMinutes: 300 },
      { id: 'r2', bookingId: 'b2', reviewerUid: 'c1', revieweeUid: 'd1', rating: 4, reviewText: '', createdAt: '2026-12-11T10:00:00.000Z', tripDurationMinutes: 300 },
      { id: 'r3', bookingId: 'b3', reviewerUid: 'c2', revieweeUid: 'd1', rating: 5, reviewText: '', createdAt: '2026-12-12T10:00:00.000Z', tripDurationMinutes: 120 }, // short trip excluded
    ];
    const collapsed = collapseReviewsToOnePerCustomer(reviews);
    expect(collapsed.length).toBe(1);
    expect(collapsed[0].rating).toBe(4); // latest from c1

    const bookings: Booking[] = [
      makeCompleted({ id: 'b1', customerId: 'c1', tripStartedAt: '2026-12-10T01:00:00.000Z', completedAt: '2026-12-10T06:00:00.000Z' }),
      makeCompleted({ id: 'b2', customerId: 'c1', tripStartedAt: '2026-12-11T01:00:00.000Z', completedAt: '2026-12-11T06:00:00.000Z' }),
      makeCompleted({ id: 'b3', customerId: 'c1', tripStartedAt: '2026-12-12T01:00:00.000Z', completedAt: '2026-12-12T06:00:00.000Z' }),
      makeCompleted({ id: 'b4', customerId: 'c1', tripStartedAt: '2026-12-13T01:00:00.000Z', completedAt: '2026-12-13T06:00:00.000Z' }), // repeat cap (4th from c1)
      makeCompleted({ id: 'b5', customerId: 'c2', tripStartedAt: '2026-12-14T00:00:00.000Z', completedAt: '2026-12-14T04:30:00.000Z' }), // IST day 1
      makeCompleted({ id: 'b6', customerId: 'c3', tripStartedAt: '2026-12-14T05:00:00.000Z', completedAt: '2026-12-14T09:30:00.000Z' }), // IST day 2
      makeCompleted({ id: 'b7', customerId: 'c4', tripStartedAt: '2026-12-14T10:00:00.000Z', completedAt: '2026-12-14T14:30:00.000Z' }), // daily cap (3rd on Dec 14 IST)
      makeCompleted({ id: 'b8', customerId: 'c5', tripStartedAt: '2026-12-15T01:00:00.000Z', completedAt: '2026-12-15T03:00:00.000Z' }), // short trip (< 4h)
    ];

    const filtered = filterAntiFraudCompletedBookings(bookings);
    expect(filtered.cappedRepeatTrips).toBe(1);
    expect(filtered.cappedDailyTrips).toBe(1);
    expect(filtered.excludedShortTrips).toBe(1);
    expect(filtered.uniqueCustomerCount).toBe(3); // c1, c2, c3
    expect(filtered.eligibleBookings.length).toBe(5);

    // Unique-customer tier floors
    const repCapped = computeReputation({
      completedTrips: 40,
      rating: 4.9,
      reviewCount: 20,
      isVerified: true,
      recentTripsLast30Days: 10,
      uniqueCustomerCount: 2, // below Trusted (3)
    });
    expect(repCapped.tier).toBe('rising');

    const repProCapped = computeReputation({
      completedTrips: 40,
      rating: 4.9,
      reviewCount: 20,
      isVerified: true,
      recentTripsLast30Days: 10,
      uniqueCustomerCount: 6, // Trusted (>=3), below Pro (7)
    });
    expect(repProCapped.tier).toBe('trusted');

    const repElite = computeReputation({
      completedTrips: 40,
      rating: 4.9,
      reviewCount: 20,
      isVerified: true,
      recentTripsLast30Days: 10,
      uniqueCustomerCount: 15,
    });
    expect(repElite.tier).toBe('elite');

    // AI recommended requires >= 1 unique customer when provided
    expect(
      isEligibleForAiBadge({
        verificationStatus: 'verified',
        completedTrips: 5,
        avgRating: 4.8,
        reviewCount: 3,
        uniqueCustomerCount: 0,
      })
    ).toBe(false);
  });
});
