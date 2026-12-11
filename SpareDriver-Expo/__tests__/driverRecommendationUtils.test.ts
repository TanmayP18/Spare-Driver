import {
  AI_MAX_RECOMMENDED,
  computeDriverRecommendation,
  isEligibleForAiBadge,
  rankDriversWithAiRecommendation,
} from '../src/utils/driverRecommendationUtils';

const veteran = { id: 'vet', completedTrips: 120, avgRating: 4.7, reviewCount: 90, verificationStatus: 'verified', distanceKm: 4 };
const oneTrip = { id: 'new', completedTrips: 1, avgRating: 5, reviewCount: 1, verificationStatus: 'verified', distanceKm: 1 };

describe('driverRecommendationUtils', () => {
  it('Bayesian smoothing stops a 1-trip 5.0 driver from outranking a veteran', () => {
    const ranked = rankDriversWithAiRecommendation([oneTrip, veteran]);
    expect(ranked[0].id).toBe('vet');
    expect(computeDriverRecommendation(veteran).aiScore).toBeGreaterThan(computeDriverRecommendation(oneTrip).aiScore);
  });

  it('never badges unverified drivers', () => {
    const unverified = { ...veteran, id: 'unv', verificationStatus: 'pending' };
    expect(isEligibleForAiBadge(unverified)).toBe(false);
    expect(computeDriverRecommendation(unverified).isAiRecommended).toBe(false);
    const ranked = rankDriversWithAiRecommendation([unverified]);
    expect(ranked[0].isAiRecommended).toBe(false);
  });

  it('never badges drivers with 0 trips', () => {
    const zero = { id: 'zero', completedTrips: 0, avgRating: 5, reviewCount: 0, verificationStatus: 'verified' };
    expect(isEligibleForAiBadge(zero)).toBe(false);
    expect(rankDriversWithAiRecommendation([zero])[0].isAiRecommended).toBe(false);
  });

  it('never badges drivers rated below 4.0', () => {
    const low = { ...veteran, id: 'low', avgRating: 3.6 };
    expect(isEligibleForAiBadge(low)).toBe(false);
  });

  it('caps badges at 1-2 per list', () => {
    const drivers = Array.from({ length: 10 }, (_, i) => ({
      ...veteran,
      id: `d${i}`,
      completedTrips: 80 + i * 10,
      avgRating: 4.6 + (i % 4) * 0.1,
    }));
    const ranked = rankDriversWithAiRecommendation(drivers);
    const badged = ranked.filter((d) => d.isAiRecommended);
    expect(AI_MAX_RECOMMENDED).toBeLessThanOrEqual(2);
    expect(badged.length).toBeGreaterThanOrEqual(1);
    expect(badged.length).toBeLessThanOrEqual(2);
    // badges go to the top of the AI order
    expect(ranked.slice(0, badged.length).every((d) => d.isAiRecommended)).toBe(true);
  });

  it('attaches a localized reason key with params to badged drivers', () => {
    const [top] = rankDriversWithAiRecommendation([veteran]);
    expect(top.isAiRecommended).toBe(true);
    expect(top.aiReasonKey).toMatch(/^aiReason/);
    expect(top.aiReasonParams?.trips).toBe(120);
  });

  it('handles empty and sparse input', () => {
    expect(rankDriversWithAiRecommendation([])).toEqual([]);
    const [d] = rankDriversWithAiRecommendation([{ id: 'x' }]);
    expect(Number.isFinite(d.aiScore)).toBe(true);
    expect(d.isAiRecommended).toBe(false);
  });

  it('does not mutate the input array', () => {
    const input = [oneTrip, veteran];
    rankDriversWithAiRecommendation(input);
    expect(input[0].id).toBe('new');
  });
});
