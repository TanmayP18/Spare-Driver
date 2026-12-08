import * as fs from 'fs';
import * as path from 'path';
import {
  computeBayesianRatingScore,
  computeWeightedRecommendationScore,
  evaluateDriverEligibility,
  rankAndRecommendDrivers,
} from '../src/utils/recommendationUtils';
import {
  MIN_REVIEWS_FOR_SUMMARY,
  buildDeterministicReviewHighlights,
  getOrRefreshDriverReviewSummary,
  isSummaryCacheFresh,
} from '../src/services/aiSummaryService';
import { DriverSummary, Review } from '../src/types';

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db: any, col: string, id: string) => ({ col, id })),
  updateDoc: jest.fn(async () => {}),
}));

describe('Phase 5: Explainable AI Driver Recommendation, AI Review Summary & Firestore Rules', () => {
  const makeDriver = (overrides: Partial<DriverSummary> = {}): DriverSummary => ({
    id: 'drv_base',
    name: 'Test Driver',
    initials: 'TD',
    verificationStatus: 'verified',
    status: 'active',
    avgRating: 4.8,
    reviewCount: 20,
    experienceYears: 8,
    indicativeRate: 100,
    dailyRateLocal: 800,
    dailyRateOutstation: 1000,
    isRecommended: false,
    about: 'Experienced driver',
    completedTrips: 38,
    cancelledTrips: 2,
    distanceKm: 2,
    ...overrides,
  });

  const makeReview = (idx: number, rating = 5, reviewText = 'Punctual and safe highway driving.'): Review => ({
    id: `rev_${idx}`,
    bookingId: `b_${idx}`,
    reviewerUid: `cust_${idx}`,
    revieweeUid: 'drv_base',
    rating,
    reviewText,
    createdAt: '2026-12-01T10:00:00.000Z',
    isVerifiedTrip: true,
  });

  test('1. Exact weighted formula with budget (0.25D + 0.25R + 0.20E + 0.20P + 0.10C) and rescaled weights without budget (0.3125/0.3125/0.25/0.125)', () => {
    const drv = makeDriver({
      distanceKm: 2, // D = 1 - 2/10 = 0.8
      avgRating: 5.0,
      reviewCount: 17, // Bayesian = (17*5 + 12)/20 = 4.85 -> R = 3.85/4 = 0.9625
      experienceYears: 5, // E = 5/10 = 0.5
      dailyRateLocal: 800,
      completedTrips: 9,
      cancelledTrips: 1, // C = 0.9
    });

    const withBudget = computeWeightedRecommendationScore(drv, {
      radiusKm: 10,
      maxBudget: 800, // P = 1.0
      tripType: 'local',
    });
    const expectedWithBudget = 0.25 * 0.8 + 0.25 * 0.9625 + 0.20 * 0.5 + 0.20 * 1.0 + 0.10 * 0.9;
    expect(withBudget.factors.D).toBeCloseTo(0.8, 5);
    expect(withBudget.factors.R).toBeCloseTo(0.9625, 5);
    expect(withBudget.factors.E).toBeCloseTo(0.5, 5);
    expect(withBudget.factors.P).toBe(1.0);
    expect(withBudget.factors.C).toBeCloseTo(0.9, 5);
    expect(withBudget.score).toBe(Math.round(expectedWithBudget * 1000) / 1000);

    const noBudget = computeWeightedRecommendationScore(drv, { radiusKm: 10 });
    const expectedNoBudget = 0.3125 * 0.8 + 0.3125 * 0.9625 + 0.25 * 0.5 + 0.125 * 0.9;
    expect(noBudget.factors.P).toBeUndefined();
    expect(noBudget.score).toBe(Math.round(expectedNoBudget * 1000) / 1000);
  });

  test('2. Bayesian confidence rating gives fair neutral score for 0 reviews and ranks 20-review 4.8★ above 1-review 5.0★', () => {
    const zeroReviewScore = computeBayesianRatingScore(5.0, 0);
    // mu = 4.0 -> (4.0 - 1) / 4 = 0.75
    expect(zeroReviewScore).toBeCloseTo(0.75, 5);

    const veteranScore = computeBayesianRatingScore(4.8, 20);
    const newbieLuckyScore = computeBayesianRatingScore(5.0, 1);
    expect(veteranScore).toBeGreaterThan(newbieLuckyScore);
  });

  test('3. Hard filters exclude suspended, out-of-radius (>10 km), and incompatible DL class while preserving legacy drivers without dlVehicleClasses', () => {
    const suspended = makeDriver({ id: 'd_susp', status: 'suspended' });
    const farAway = makeDriver({ id: 'd_far', distanceKm: 11.2 });
    const twoWheelerOnly = makeDriver({ id: 'd_2w', dlVehicleClasses: ['MCWG'] });
    const legacyNoDl = makeDriver({ id: 'd_legacy', dlVehicleClasses: undefined });
    const lmvDriver = makeDriver({ id: 'd_lmv', dlVehicleClasses: ['LMV'] });

    expect(evaluateDriverEligibility(suspended, { radiusKm: 10 })).toEqual({ eligible: false, reason: 'suspended' });
    expect(evaluateDriverEligibility(farAway, { radiusKm: 10 })).toEqual({ eligible: false, reason: 'out_of_radius' });
    expect(evaluateDriverEligibility(twoWheelerOnly, { radiusKm: 10, vehicleType: 'sedan' })).toEqual({
      eligible: false,
      reason: 'incompatible_vehicle_class',
    });
    expect(evaluateDriverEligibility(legacyNoDl, { radiusKm: 10, vehicleType: 'luxury' })).toEqual({ eligible: true });
    expect(evaluateDriverEligibility(lmvDriver, { radiusKm: 10, vehicleType: 'suv_muv' })).toEqual({ eligible: true });

    const ranked = rankAndRecommendDrivers([suspended, farAway, twoWheelerOnly, legacyNoDl, lmvDriver], {
      radiusKm: 10,
      vehicleType: 'sedan',
    });
    expect(ranked.map((d) => d.id)).toEqual(['d_legacy', 'd_lmv']);
  });

  test('4. Explainable reasons and top-3 recommended flagging work accurately', () => {
    const d1 = makeDriver({ id: 'top1', distanceKm: 1.5, experienceYears: 9, avgRating: 4.9, reviewCount: 25 });
    const d2 = makeDriver({ id: 'top2', distanceKm: 2.0, experienceYears: 7, avgRating: 4.8, reviewCount: 15 });
    const d3 = makeDriver({ id: 'top3', distanceKm: 3.0, experienceYears: 6, avgRating: 4.7, reviewCount: 10 });
    const d4 = makeDriver({ id: 'fourth', distanceKm: 4.0, experienceYears: 5, avgRating: 4.6, reviewCount: 8 });
    const newDrv = makeDriver({
      id: 'newbie',
      verificationStatus: 'pending',
      distanceKm: 9.0,
      experienceYears: 0,
      reviewCount: 0,
      completedTrips: 0,
      cancelledTrips: 0,
    });

    const ranked = rankAndRecommendDrivers([newDrv, d4, d2, d1, d3], { radiusKm: 10 });
    expect(ranked[0].id).toBe('top1');
    expect(ranked.filter((d) => d.isRecommended)).toHaveLength(3);
    expect(ranked[3].isRecommended).toBe(false);
    expect(ranked[0].recommendationReasons!.length).toBeLessThanOrEqual(3);
    expect(ranked[0].recommendationReasons).toContain('Verified');
    expect(ranked[0].recommendationReasonDescriptors?.map((x) => x.key)).toContain('reasonVerifiedDriver');
    const newbieOut = ranked.find((d) => d.id === 'newbie')!;
    expect(newbieOut.recommendationReasons).toContain('New Driver');
  });

  test('5. AI Review Summary handles < 3 reviews, fresh 7-day cache, Gemini fetch + cache write, and honest extractive fallback', async () => {
    const originalFetch = (global as any).fetch;
    const originalKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    const firestoreMod = require('@react-native-firebase/firestore');
    firestoreMod.updateDoc.mockClear();

    const drv = makeDriver({ id: 'drv_ai_1' });

    // Case A: < 3 reviews returns null
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
    const underThreshold = await getOrRefreshDriverReviewSummary(drv, [makeReview(1), makeReview(2)], 'en');
    expect(underThreshold).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    // Case B: Fresh Gemini cache within 7 days & matching count skips fetch (even with API key set)
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-fake-key-only';
    const freshDriver = makeDriver({
      id: 'drv_cached',
      aiReviewSummary: 'Cached Gemini praise for calm driving.',
      aiReviewSummaryUpdatedAt: new Date().toISOString(),
      aiReviewSummaryReviewCount: 3,
      aiReviewSummarySource: 'gemini',
    });
    expect(isSummaryCacheFresh(freshDriver, 3, true)).toBe(true);
    const cachedRes = await getOrRefreshDriverReviewSummary(
      freshDriver,
      [makeReview(1), makeReview(2), makeReview(3)],
      'en'
    );
    expect(cachedRes).toMatchObject({
      summary: 'Cached Gemini praise for calm driving.',
      source: 'gemini',
      fromCache: true,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Case B2: Fresh < 7 day extractive cache auto-upgrades to Gemini when Gemini key is configured
    const freshExtractiveDriver = makeDriver({
      id: 'drv_extractive_cached',
      aiReviewSummary: 'Across 3 verified customer reviews, this driver holds a 5.0★ average.',
      aiReviewSummaryUpdatedAt: new Date().toISOString(),
      aiReviewSummaryReviewCount: 3,
      aiReviewSummarySource: 'extractive',
    });
    expect(isSummaryCacheFresh(freshExtractiveDriver, 3, false)).toBe(true);
    expect(isSummaryCacheFresh(freshExtractiveDriver, 3, true)).toBe(false);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '  "Upgraded Gemini summary highlighting punctual and safe driving."  ' }] } }],
      }),
    });
    const upgradedRes = await getOrRefreshDriverReviewSummary(
      freshExtractiveDriver,
      [makeReview(1), makeReview(2), makeReview(3)],
      'en'
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(upgradedRes).toMatchObject({
      summary: 'Upgraded Gemini summary highlighting punctual and safe driving.',
      source: 'gemini',
      fromCache: false,
    });
    expect(firestoreMod.updateDoc).toHaveBeenCalledWith(
      { col: 'users', id: 'drv_extractive_cached' },
      expect.objectContaining({
        aiReviewSummarySource: 'gemini',
        aiReviewSummaryReviewCount: 3,
      })
    );
    fetchMock.mockClear();
    firestoreMod.updateDoc.mockClear();

    // Case C: Stale cache (> 7 days) + API key present -> calls Gemini fetch and caches result
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    const staleDriver = makeDriver({
      id: 'drv_stale',
      aiReviewSummary: 'Old summary',
      aiReviewSummaryUpdatedAt: eightDaysAgo,
      aiReviewSummaryReviewCount: 3,
      aiReviewSummarySource: 'gemini',
    });
    expect(isSummaryCacheFresh(staleDriver, 3)).toBe(false);

    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-fake-key-only';
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Customers praise punctual pickups and smooth highway driving.' }] } }],
      }),
    });

    const geminiRes = await getOrRefreshDriverReviewSummary(
      staleDriver,
      [makeReview(1), makeReview(2), makeReview(3)],
      'en'
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(geminiRes).toMatchObject({
      summary: 'Customers praise punctual pickups and smooth highway driving.',
      source: 'gemini',
      fromCache: false,
    });
    expect(firestoreMod.updateDoc).toHaveBeenCalledWith(
      { col: 'users', id: 'drv_stale' },
      expect.objectContaining({
        aiReviewSummarySource: 'gemini',
        aiReviewSummaryReviewCount: 3,
      })
    );

    // Case D: Missing API key OR fetch error falls back honestly to 'extractive'
    delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    const noKeyRes = await getOrRefreshDriverReviewSummary(
      drv,
      [makeReview(1), makeReview(2), makeReview(3)],
      'en'
    );
    expect(noKeyRes?.source).toBe('extractive');
    expect(noKeyRes?.summary).toContain(`${MIN_REVIEWS_FOR_SUMMARY} verified customer reviews`);

    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-fake-key-only';
    fetchMock.mockRejectedValueOnce(new Error('Network timeout'));
    const failedFetchRes = await getOrRefreshDriverReviewSummary(
      drv,
      [makeReview(1), makeReview(2), makeReview(3)],
      'en'
    );
    expect(failedFetchRes?.source).toBe('extractive');
    expect(buildDeterministicReviewHighlights([makeReview(1), makeReview(2), makeReview(3)])).toContain('punctual');

    // Restore globals
    (global as any).fetch = originalFetch;
    if (originalKey === undefined) delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    else process.env.EXPO_PUBLIC_GEMINI_API_KEY = originalKey;
  });

  test('6. firestore.rules supports Path B customer block deletion, Phase 4B report escalation fields, and AI cache writes', () => {
    const rulesPath = path.resolve(__dirname, '../firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');

    expect(rules).toContain("in ['completed', 'cancelled_by_customer', 'cancelled_by_driver', 'rejected']");
    expect(rules).toContain('request.resource.data.safetyEscalation is bool');
    expect(rules).toContain('request.resource.data.penaltyFrozenPendingAdminReview is bool');
    expect(rules).toContain(
      "changed().hasOnly(['aiReviewSummary', 'aiReviewSummaryUpdatedAt', 'aiReviewSummaryReviewCount', 'aiReviewSummarySource'])"
    );
    expect(rules).toContain("request.resource.data.aiReviewSummarySource in ['gemini', 'extractive']");
  });
});
