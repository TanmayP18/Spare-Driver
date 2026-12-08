import { DriverSummary, RecommendationReasonDescriptor, VehicleType } from '../types';

export interface RecommendationContext {
  radiusKm?: number;
  maxBudget?: number;
  tripType?: 'local' | 'outstation';
  vehicleType?: VehicleType;
}

export interface EligibilityResult {
  eligible: boolean;
  reason?: 'suspended' | 'out_of_radius' | 'incompatible_vehicle_class';
}

const BAYESIAN_PRIOR_MEAN = 4.0;
const BAYESIAN_PRIOR_WEIGHT = 3;
const RECOMMENDATION_THRESHOLD = 0.65;
const MAX_RECOMMENDED_DRIVERS = 3;

/**
 * Checks whether a driver's declared DL vehicle classes are compatible with the requested class.
 * Preserves full backward compatibility for legacy driver profiles without `dlVehicleClasses`.
 */
export function isVehicleClassCompatible(
  dlVehicleClasses: string[] | undefined,
  requestedVehicleType?: VehicleType
): boolean {
  if (!requestedVehicleType || !Array.isArray(dlVehicleClasses) || dlVehicleClasses.length === 0) {
    return true;
  }

  const normalized = dlVehicleClasses.map((c) => c.trim().toLowerCase()).filter(Boolean);
  if (normalized.length === 0) return true;

  const twoWheelerOnly = normalized.every(
    (c) => c === 'mcwg' || c === 'mcwog' || c === '2w' || c === 'two_wheeler'
  );
  if (twoWheelerOnly) return false;

  const heavyOrBroadTokens = new Set([
    'lmv',
    'lmv-tr',
    'trans',
    'hmv',
    'commercial',
    '4w',
    'car',
    'all',
  ]);
  if (normalized.some((c) => heavyOrBroadTokens.has(c))) {
    return true;
  }

  if (normalized.includes(requestedVehicleType.toLowerCase())) {
    return true;
  }

  if (requestedVehicleType === 'luxury') {
    return normalized.includes('luxury');
  }
  if (requestedVehicleType === 'suv_muv') {
    return normalized.includes('suv_muv') || normalized.includes('suv') || normalized.includes('muv') || normalized.includes('luxury');
  }
  return true;
}

/**
 * Hard eligibility rules:
 * - Active (non-suspended)
 * - Within discovery radius (<= radiusKm when distanceKm is present)
 * - Compatible DL vehicle class when explicitly declared
 */
export function evaluateDriverEligibility(
  driver: DriverSummary,
  context: RecommendationContext = {}
): EligibilityResult {
  if (driver.status === 'suspended' || driver.verificationStatus === 'suspended') {
    return { eligible: false, reason: 'suspended' };
  }

  const radiusKm = context.radiusKm ?? 10;
  if (
    driver.distanceKm !== undefined &&
    isFinite(driver.distanceKm) &&
    driver.distanceKm > radiusKm
  ) {
    return { eligible: false, reason: 'out_of_radius' };
  }

  if (!isVehicleClassCompatible(driver.dlVehicleClasses, context.vehicleType)) {
    return { eligible: false, reason: 'incompatible_vehicle_class' };
  }

  return { eligible: true };
}

/**
 * Bayesian confidence-adjusted rating normalized to [0, 1].
 * R_norm = (((n * avg + m * mu) / (n + m)) - 1) / 4, where mu = 4.0 and m = 3.
 */
export function computeBayesianRatingScore(avgRating: number, reviewCount: number): number {
  const n = Math.max(0, reviewCount || 0);
  const avg = Math.max(1, Math.min(5, avgRating || BAYESIAN_PRIOR_MEAN));
  const bayesian =
    (n * avg + BAYESIAN_PRIOR_WEIGHT * BAYESIAN_PRIOR_MEAN) / (n + BAYESIAN_PRIOR_WEIGHT);
  return Math.max(0, Math.min(1, (bayesian - 1) / 4));
}

/**
 * Completion reliability C in [0, 1]; defaults to neutral 0.8 when a new driver has 0 completed/cancelled trips.
 */
export function computeCompletionScore(driver: DriverSummary): number {
  const completed = Math.max(0, (driver as any).completedTrips || 0);
  const cancelled = Math.max(0, driver.cancelledTrips || 0);
  const total = completed + cancelled;
  if (total > 0) {
    return Math.max(0, Math.min(1, completed / total));
  }
  if (driver.completionRate !== undefined && isFinite(driver.completionRate)) {
    return Math.max(
      0,
      Math.min(1, driver.completionRate > 1 ? driver.completionRate / 100 : driver.completionRate)
    );
  }
  return 0.8;
}

/**
 * Budget fit factor P in [0, 1] when maxBudget > 0 is provided.
 */
export function computeBudgetFitScore(
  driver: DriverSummary,
  maxBudget: number,
  tripType: 'local' | 'outstation' = 'local'
): number {
  const driverWage =
    tripType === 'outstation'
      ? driver.dailyRateOutstation || 1000
      : driver.dailyRateLocal || 800;

  if (driverWage <= maxBudget) return 1.0;
  return Math.max(0, Math.min(1, 1 - (driverWage - maxBudget) / maxBudget));
}

/**
 * Exact Explainable Weighted Scoring Formula:
 * With maxBudget: S = 0.25*D + 0.25*R + 0.20*E + 0.20*P + 0.10*C
 * Without maxBudget: S = 0.3125*D + 0.3125*R + 0.25*E + 0.125*C
 */
export function computeWeightedRecommendationScore(
  driver: DriverSummary,
  context: RecommendationContext = {}
): {
  score: number;
  factors: { D: number; R: number; E: number; P?: number; C: number };
} {
  const radiusKm = context.radiusKm ?? 10;
  const D =
    driver.distanceKm !== undefined && isFinite(driver.distanceKm)
      ? Math.max(0, Math.min(1, 1 - driver.distanceKm / radiusKm))
      : 0.5;
  const R = computeBayesianRatingScore(driver.avgRating, driver.reviewCount);
  const E = Math.min(1, Math.max(0, driver.experienceYears || 0) / 10);
  const C = computeCompletionScore(driver);

  const hasBudget = context.maxBudget !== undefined && isFinite(context.maxBudget) && context.maxBudget > 0;
  let rawScore: number;
  let P: number | undefined;

  if (hasBudget) {
    P = computeBudgetFitScore(driver, context.maxBudget!, context.tripType || 'local');
    rawScore = 0.25 * D + 0.25 * R + 0.20 * E + 0.20 * P + 0.10 * C;
  } else {
    rawScore = 0.3125 * D + 0.3125 * R + 0.25 * E + 0.125 * C;
  }

  return {
    score: Math.round(Math.max(0, Math.min(1, rawScore)) * 1000) / 1000,
    factors: { D, R, E, ...(P !== undefined ? { P } : {}), C },
  };
}

/**
 * Builds up to 3 concise, honest explanation tags (both plain English and i18n descriptors).
 */
export function buildRecommendationReasons(
  driver: DriverSummary,
  completionScore: number,
  context: RecommendationContext = {}
): {
  reasons: string[];
  descriptors: RecommendationReasonDescriptor[];
} {
  const reasons: string[] = [];
  const descriptors: RecommendationReasonDescriptor[] = [];

  if (driver.verificationStatus === 'verified') {
    reasons.push('Verified');
    descriptors.push({ key: 'reasonVerifiedDriver' });
  }

  if (driver.distanceKm !== undefined && isFinite(driver.distanceKm)) {
    reasons.push(`${driver.distanceKm} km away`);
    descriptors.push({ key: 'reasonDistanceAway', params: { km: driver.distanceKm } });
  }

  if ((driver.reviewCount || 0) >= 1 && reasons.length < 3) {
    const ratingStr = (driver.avgRating || 0).toFixed(1);
    reasons.push(`${ratingStr}★ (${driver.reviewCount} reviews)`);
    descriptors.push({
      key: 'reasonRatingSummary',
      params: { rating: ratingStr, count: driver.reviewCount },
    });
  } else if ((driver.reviewCount || 0) === 0 && (driver.completedTrips || 0) === 0 && reasons.length < 3) {
    reasons.push('New Driver');
    descriptors.push({ key: 'reasonNewDriver' });
  }

  if (reasons.length < 3 && (driver.experienceYears || 0) >= 3) {
    reasons.push(`${driver.experienceYears} yrs exp`);
    descriptors.push({ key: 'reasonExpYears', params: { years: driver.experienceYears } });
  }

  const pct = Math.round(completionScore * 100);
  if (reasons.length < 3 && ((driver.completedTrips || 0) > 0 || driver.completionRate !== undefined)) {
    reasons.push(`${pct}% completion`);
    descriptors.push({ key: 'reasonCompletionRate', params: { pct } });
  }

  if (
    reasons.length < 3 &&
    context.maxBudget &&
    context.maxBudget > 0 &&
    computeBudgetFitScore(driver, context.maxBudget, context.tripType || 'local') === 1
  ) {
    reasons.push('Within Budget');
    descriptors.push({ key: 'reasonWithinBudget' });
  }

  return {
    reasons: reasons.slice(0, 3),
    descriptors: descriptors.slice(0, 3),
  };
}

/**
 * Evaluates hard eligibility, computes explainable scores and reasons, sorts descending,
 * and marks up to the top 3 eligible drivers with `recommendationScore >= 0.65` as `isRecommended: true`.
 */
export function rankAndRecommendDrivers(
  drivers: DriverSummary[],
  context: RecommendationContext = {}
): DriverSummary[] {
  const eligibleScored = (drivers || [])
    .filter((driver) => evaluateDriverEligibility(driver, context).eligible)
    .map((driver) => {
      const { score, factors } = computeWeightedRecommendationScore(driver, context);
      const { reasons, descriptors } = buildRecommendationReasons(driver, factors.C, context);
      return {
        ...driver,
        completionRate: driver.completionRate ?? Math.round(factors.C * 100),
        recommendationScore: score,
        recommendationReasons: reasons,
        recommendationReasonDescriptors: descriptors,
        isRecommended: false,
      } as DriverSummary;
    });

  // Sort verified drivers first only within tight ties; otherwise sort by recommendationScore descending
  eligibleScored.sort((a, b) => {
    const scoreDiff = (b.recommendationScore ?? 0) - (a.recommendationScore ?? 0);
    if (Math.abs(scoreDiff) > 0.02) return scoreDiff;
    const aVer = a.verificationStatus === 'verified' ? 1 : 0;
    const bVer = b.verificationStatus === 'verified' ? 1 : 0;
    if (bVer !== aVer) return bVer - aVer;
    return scoreDiff;
  });

  let recommendedAssigned = 0;
  return eligibleScored.map((driver) => {
    const qualifies =
      recommendedAssigned < MAX_RECOMMENDED_DRIVERS &&
      (driver.recommendationScore ?? 0) >= RECOMMENDATION_THRESHOLD;
    if (qualifies) {
      recommendedAssigned += 1;
    }
    return {
      ...driver,
      isRecommended: qualifies,
    };
  });
}
