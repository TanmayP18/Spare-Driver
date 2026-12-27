/** Driver earnings and recommendation boost loop (V2.5 Spec 8, #26). Pure helpers. */
import {
  AI_MIN_RATING,
  AI_MIN_SCORE,
  AI_MIN_UNIQUE_CUSTOMERS,
  RecommendableDriver,
  computeDriverRecommendation,
} from './driverRecommendationUtils';
import type { OutstationEligibility } from './outstationGateUtils';

/** Lowest completion rate (%) accepted by the Travel Agency bulk pool. */
export const TRAVEL_POOL_MIN_COMPLETION_RATE = 90;
export const AI_SPOTLIGHT_MIN_RATING = AI_MIN_RATING;

export type SpotlightGap = 'verification' | 'rating' | 'unique_customers' | 'availability' | 'score';

export interface TravelPoolStatus {
  eligible: boolean;
  verifiedMet: boolean;
  outstationMet: boolean;
  reliabilityMet: boolean;
  completionRatePercent: number;
}

export interface DriverBoostStatus {
  outstation: {
    unlocked: boolean;
    summaryTextKey: 'bdOutstationUnlocked' | 'bdOutstationProgress';
    progressFraction: number;
    remainingLocalTrips: number;
    remainingReviews: number;
    needsHigherRating: boolean;
  };
  aiSpotlight: {
    eligible: boolean;
    verifiedMet: boolean;
    ratingMet: boolean;
    uniqueCustomerMet: boolean;
    availabilityMet: boolean;
    /** Overall score high enough for the badge; grows with every completed trip. */
    scoreMet: boolean;
    progressFraction: number;
    gapReasons: SpotlightGap[];
  };
  travelAgencyPool: TravelPoolStatus & { progressFraction: number };
  recentTripsLast30Days: number;
}

export interface DriverBoostInput {
  driver: RecommendableDriver & { isAvailable?: boolean; status?: string };
  outstationEligibility: OutstationEligibility;
  /** Live rating, one vote per customer. */
  ratingSummary: { averageRating?: number | null; uniqueReviewCount?: number | null };
  completionRatePercent: number;
  /** Repeat trips with returning customers included. */
  recentTripsLast30Days: number;
  uniqueCustomerCount: number;
}

const fractionMet = (checks: boolean[]): number => checks.filter(Boolean).length / checks.length;

/** The one eligibility rule for the Travel Company Fleet Partner pool. */
export function evaluateTravelPoolEligibility(input: {
  isVerified: boolean;
  outstationCleared: boolean;
  completionRatePercent?: number | null;
}): TravelPoolStatus {
  const completionRatePercent = Math.min(100, Math.max(0, Number(input.completionRatePercent) || 0));
  const reliabilityMet = completionRatePercent >= TRAVEL_POOL_MIN_COMPLETION_RATE;
  return {
    eligible: input.isVerified && input.outstationCleared && reliabilityMet,
    verifiedMet: input.isVerified,
    outstationMet: input.outstationCleared,
    reliabilityMet,
    completionRatePercent,
  };
}

export function evaluateDriverBoostStatus(input: DriverBoostInput): DriverBoostStatus {
  const { driver, outstationEligibility: gate } = input;
  const recentTripsLast30Days = Math.max(0, Math.floor(input.recentTripsLast30Days || 0));
  const reviewCount = input.ratingSummary.uniqueReviewCount || 0;
  const rating = reviewCount > 0 ? input.ratingSummary.averageRating || 0 : 0;

  const verifiedMet = driver.isVerified === true || driver.verificationStatus === 'verified';
  const ratingMet = rating >= AI_SPOTLIGHT_MIN_RATING;
  const uniqueCustomerMet = input.uniqueCustomerCount >= AI_MIN_UNIQUE_CUSTOMERS;
  const availabilityMet = driver.isAvailable !== false && driver.status !== 'suspended';
  const { aiScore } = computeDriverRecommendation({
    ...driver,
    avgRating: rating,
    rating,
    reviewCount,
    uniqueCustomerCount: input.uniqueCustomerCount,
    recentTripsLast30Days,
  });
  const scoreMet = aiScore >= AI_MIN_SCORE;
  const gaps: [SpotlightGap, boolean][] = [
    ['verification', verifiedMet],
    ['rating', ratingMet],
    ['unique_customers', uniqueCustomerMet],
    ['availability', availabilityMet],
    ['score', scoreMet],
  ];
  const gapReasons = gaps.filter(([, met]) => !met).map(([gap]) => gap);

  const pool = evaluateTravelPoolEligibility({
    isVerified: verifiedMet,
    outstationCleared: gate.unlocked,
    completionRatePercent: input.completionRatePercent,
  });

  return {
    outstation: {
      unlocked: gate.unlocked,
      summaryTextKey: gate.unlocked ? 'bdOutstationUnlocked' : 'bdOutstationProgress',
      progressFraction: gate.progressFraction,
      remainingLocalTrips: gate.remainingLocalTrips,
      remainingReviews: gate.remainingReviews,
      needsHigherRating: gate.needsHigherRating,
    },
    aiSpotlight: {
      eligible: gapReasons.length === 0,
      verifiedMet,
      ratingMet,
      uniqueCustomerMet,
      availabilityMet,
      scoreMet,
      progressFraction: fractionMet(gaps.map(([, met]) => met)),
      gapReasons,
    },
    travelAgencyPool: {
      ...pool,
      progressFraction: fractionMet([pool.verifiedMet, pool.outstationMet, pool.reliabilityMet]),
    },
    recentTripsLast30Days,
  };
}
