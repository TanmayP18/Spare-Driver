import { evaluateDriverBoostStatus, evaluateTravelPoolEligibility } from '../src/utils/driverBoostUtils';
import { computeDriverRecommendation } from '../src/utils/driverRecommendationUtils';
import { summarizeDriverRating } from '../src/utils/driverReviewRatings';
import { evaluateOutstationEligibility } from '../src/utils/outstationGateUtils';
import { applyUniqueCustomerTierFloor, computeReputation, summarizeDriverTripActivity } from '../src/utils/reputationEngine';

const boost = (o: { trips: number; rating: number; reviews: number; verified?: boolean; available?: boolean; rate?: number; unique?: number }) =>
  evaluateDriverBoostStatus({
    driver: { completedTrips: o.trips, verificationStatus: o.verified === false ? 'pending' : 'verified', isAvailable: o.available ?? true },
    outstationEligibility: evaluateOutstationEligibility({ completedLocalTrips: o.trips, averageRating: o.rating, reviewCount: o.reviews }),
    ratingSummary: { averageRating: o.rating, uniqueReviewCount: o.reviews },
    completionRatePercent: o.rate ?? 100,
    recentTripsLast30Days: o.trips,
    uniqueCustomerCount: o.unique ?? o.reviews,
  });

describe('evaluateDriverBoostStatus', () => {
  it('new driver: everything locked, with every gap named', () => {
    const s = boost({ trips: 0, rating: 0, reviews: 0, verified: false, available: false });
    expect(s.outstation).toMatchObject({ unlocked: false, summaryTextKey: 'bdOutstationProgress', progressFraction: 0, remainingLocalTrips: 5, remainingReviews: 3, needsHigherRating: false });
    expect(s.aiSpotlight.eligible).toBe(false);
    expect(s.aiSpotlight.gapReasons).toEqual(['verification', 'rating', 'unique_customers', 'availability', 'score']);
    expect(s.travelAgencyPool).toMatchObject({ eligible: false, verifiedMet: false, outstationMet: false, reliabilityMet: true });
  });

  it('partial progress: only the real gaps remain', () => {
    const s = boost({ trips: 4, rating: 3.8, reviews: 2, rate: 80 });
    expect(s.outstation).toMatchObject({ unlocked: false, remainingLocalTrips: 1, remainingReviews: 1, needsHigherRating: true });
    expect(s.aiSpotlight).toMatchObject({ eligible: false, verifiedMet: true, ratingMet: false, uniqueCustomerMet: true });
    expect(s.travelAgencyPool).toMatchObject({ eligible: false, verifiedMet: true, outstationMet: false, reliabilityMet: false, completionRatePercent: 80 });
  });

  it('established driver: all three goals reached', () => {
    const s = boost({ trips: 12, rating: 4.7, reviews: 6, rate: 95 });
    expect(s.outstation).toMatchObject({ unlocked: true, summaryTextKey: 'bdOutstationUnlocked', progressFraction: 1 });
    expect(s.aiSpotlight).toMatchObject({ eligible: true, gapReasons: [], progressFraction: 1 });
    expect(s.travelAgencyPool.eligible).toBe(true);
    expect(s.recentTripsLast30Days).toBe(12);
  });

  it('says eligible exactly when the ranking would grant the badge', () => {
    for (const trips of [1, 2, 3, 5, 10]) {
      for (const rating of [3.9, 4.0, 4.6]) {
        const driver = { completedTrips: trips, verificationStatus: 'verified', avgRating: rating, reviewCount: 1, uniqueCustomerCount: 1, recentTripsLast30Days: trips };
        expect(boost({ trips, rating, reviews: 1 }).aiSpotlight.eligible).toBe(computeDriverRecommendation(driver).isAiRecommended);
      }
    }
  });

  it('travel pool needs verification, clearance and a 90% completion rate', () => {
    const ok = { isVerified: true, outstationCleared: true, completionRatePercent: 90 };
    expect(evaluateTravelPoolEligibility(ok).eligible).toBe(true);
    expect(evaluateTravelPoolEligibility({ ...ok, completionRatePercent: 89 }).eligible).toBe(false);
    expect(evaluateTravelPoolEligibility({ ...ok, outstationCleared: false }).eligible).toBe(false);
    expect(evaluateTravelPoolEligibility({ ...ok, isVerified: false }).eligible).toBe(false);
  });
});

describe('repeat-trip credit', () => {
  const now = Date.parse('2026-12-27T00:00:00Z');
  const trip = (customerId: string, daysAgo: number, status = 'completed') => ({
    status, customerId, driverId: 'd1', completedAt: new Date(now - daysAgo * 86400000).toISOString(),
  });
  const once = [trip('c1', 2), trip('c9', 3, 'cancelled_by_driver')];
  const repeated = [...once, trip('c1', 5), trip('c1', 9), trip('c1', 14), trip('c1', 60)];

  it('counts every repeat trip for activity and reliability but the customer only once', () => {
    expect(summarizeDriverTripActivity(once, now)).toMatchObject({ recentTripsLast30Days: 1, completionRatePercent: 50, uniqueCustomerCount: 1 });
    expect(summarizeDriverTripActivity(repeated, now)).toEqual({
      completedTrips: 5, cancelledByDriver: 1, completionRatePercent: 83, recentTripsLast30Days: 4, uniqueCustomerCount: 1,
    });
  });

  it('ignores self-bookings and trips edited long after they ended', () => {
    expect(summarizeDriverTripActivity([trip('d1', 1)], now).completedTrips).toBe(0);
    const old = { ...trip('c1', 90), updatedAt: new Date(now - 86400000).toISOString() };
    expect(summarizeDriverTripActivity([old], now).recentTripsLast30Days).toBe(0);
  });

  it('raises the score and AI rank without lifting the unique-customer tier floor', () => {
    const base = { rating: 5, reviewCount: 1, isVerified: true, uniqueCustomerCount: 1 };
    const a = computeReputation({ ...base, completedTrips: 1, recentTripsLast30Days: 1 });
    const b = computeReputation({ ...base, completedTrips: 30, recentTripsLast30Days: 5 });
    expect(b.score).toBeGreaterThan(a.score);
    expect(b.breakdown.recent).toBeGreaterThan(a.breakdown.recent);
    expect(b.breakdown.rating).toBe(a.breakdown.rating);
    expect(b.tier).toBe('rising');
    expect(applyUniqueCustomerTierFloor('elite', 1)).toBe('rising');
    const driver = { completedTrips: 5, verificationStatus: 'verified', avgRating: 5, reviewCount: 1 };
    expect(computeDriverRecommendation({ ...driver, recentTripsLast30Days: 5 }).aiScore).toBeGreaterThan(computeDriverRecommendation(driver).aiScore);
  });

  it('repeat reviews from one customer stay a single vote', () => {
    const review = (id: string, reviewerUid: string, rating: number) =>
      ({ id, bookingId: id, reviewerUid, revieweeUid: 'd1', rating, createdAt: `2026-12-0${id}T00:00:00Z` }) as any;
    const summary = summarizeDriverRating([review('1', 'c1', 5), review('2', 'c1', 5), review('3', 'c1', 5), review('4', 'c2', 3)]);
    expect(summary.uniqueReviewCount).toBe(2);
    expect(summary.averageRating).toBe(4);
  });
});
