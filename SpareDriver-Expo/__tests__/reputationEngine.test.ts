import {
  buildReputationInput,
  computeReputation,
  countRecentCompletedTrips,
  getTierForScore,
  smoothedRating,
} from '../src/utils/reputationEngine';

describe('reputationEngine', () => {
  it('maps tier boundaries', () => {
    expect(getTierForScore(0)).toBe('rising');
    expect(getTierForScore(49)).toBe('rising');
    expect(getTierForScore(50)).toBe('trusted');
    expect(getTierForScore(69)).toBe('trusted');
    expect(getTierForScore(70)).toBe('pro');
    expect(getTierForScore(84)).toBe('pro');
    expect(getTierForScore(85)).toBe('elite');
    expect(getTierForScore(100)).toBe('elite');
  });

  it('handles missing input safely', () => {
    const r = computeReputation();
    expect(Number.isFinite(r.score)).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.tier).toBe('rising');
    expect(r.displayRating).toBeNull();
    expect(r.nextTierGoal.key).toBeTruthy();
    expect(computeReputation({ completedTrips: NaN as any, rating: null, reviewCount: undefined }).score).toBeGreaterThanOrEqual(0);
  });

  it('is never stuck at 0 once a driver is verified or has trips', () => {
    expect(computeReputation({ isVerified: true }).score).toBeGreaterThan(0);
    expect(computeReputation({ completedTrips: 1 }).score).toBeGreaterThan(0);
  });

  it('grows live as trips and rating improve', () => {
    const a = computeReputation({ completedTrips: 2, rating: 4.6, reviewCount: 2, isVerified: true });
    const b = computeReputation({ completedTrips: 20, rating: 4.8, reviewCount: 15, isVerified: true, recentTripsLast30Days: 6 });
    expect(b.score).toBeGreaterThan(a.score);
  });

  it('keeps score within 0..100 and reaches Elite for a strong veteran', () => {
    const r = computeReputation({
      completedTrips: 500, rating: 5, reviewCount: 400, isVerified: true, recentTripsLast30Days: 40, activeStreakDays: 30,
    });
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.tier).toBe('elite');
    expect(r.nextTier).toBeNull();
    expect(r.nextTierGoal.key).toBe('reputationGoalElite');
    expect(r.perks.length).toBeGreaterThan(0);
  });

  it('applies a bounded cancellation penalty', () => {
    const base = { completedTrips: 30, rating: 4.7, reviewCount: 20, isVerified: true, recentTripsLast30Days: 5 };
    const clean = computeReputation(base).score;
    const some = computeReputation({ ...base, cancellationCount: 3 }).score;
    const many = computeReputation({ ...base, cancellationCount: 1000 }).score;
    expect(some).toBeLessThan(clean);
    expect(many).toBeLessThanOrEqual(some);
    expect(clean - many).toBeLessThanOrEqual(15);
    expect(many).toBeGreaterThan(0);
  });

  it('smooths ratings with few reviews toward the prior', () => {
    expect(smoothedRating(5, 1)).toBeLessThan(5);
    expect(smoothedRating(5, 200)).toBeGreaterThan(smoothedRating(5, 1));
    expect(smoothedRating(4.9, 0)).toBe(4);
  });

  it('suggests verification as a goal for unverified drivers when it unlocks the next tier', () => {
    const r = computeReputation({ completedTrips: 20, rating: 4.8, reviewCount: 15, isVerified: false, recentTripsLast30Days: 5 });
    expect(['reputationGoalVerify', 'reputationGoalTrips', 'reputationGoalRating']).toContain(r.nextTierGoal.key);
    expect(r.nextTierGoal.tierLabelKey).toBeTruthy();
  });

  it('builds input from profile + live metrics', () => {
    const input = buildReputationInput(
      { completedTrips: 3, avgRating: 4.5, reviewCount: 2, verificationStatus: 'verified' } as any,
      { completedTrips: 7, cancelledByDriver: 1, recentCompletedLast30Days: 4 } as any
    );
    expect(input.completedTrips).toBe(7);
    expect(input.isVerified).toBe(true);
    expect(input.cancellationCount).toBe(1);
    expect(input.recentTripsLast30Days).toBe(4);
    expect(buildReputationInput(null).completedTrips).toBe(0);
  });

  it('counts completed trips in the last 30 days only', () => {
    const now = Date.parse('2026-06-30T12:00:00Z');
    const n = countRecentCompletedTrips(
      [
        { status: 'completed', date: '2026-06-25' },
        { status: 'completed', date: '2026-05-01' },
        { status: 'cancelled', date: '2026-06-28' },
        { status: 'completed' },
      ],
      now
    );
    expect(n).toBe(1);
  });
});
