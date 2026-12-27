/**
 * AI-Recommended driver ranking.
 *
 * aiScore (0–100) weights:
 *   completed trips   35  logarithmic, saturates at 100 trips (strongest signal)
 *   rating            25  Bayesian-smoothed (prior 4.0, weight 3) so 1 review can't beat 60
 *   reputation        20  live reputation score from reputationEngine
 *   verified          12
 *   proximity          8  modest tiebreaker inside the discovery radius
 *
 * The "AI Recommended" badge is reserved for verified drivers with at least 1 trip and
 * a real (reviewed) rating >= 4.0, and is capped at the top 2 drivers of any list.
 */
import { computeReputation, buildReputationInput, smoothedRating } from './reputationEngine';

export interface AiRecommendationContext {
  radiusKm?: number;
  maxRecommended?: number;
}

export interface AiRecommendation {
  aiScore: number;
  isAiRecommended: boolean;
  reasonKey: string;
  reasonParams?: Record<string, string | number>;
}

export interface RecommendableDriver {
  id?: string;
  completedTrips?: number;
  avgRating?: number;
  rating?: number;
  reviewCount?: number;
  cancelledTrips?: number;
  verificationStatus?: string;
  isVerified?: boolean;
  distanceKm?: number;
  /** V2 Sprint 4 anti-fraud: distinct eligible unique customers completed. */
  uniqueCustomerCount?: number | null;
  /** All completed trips in the last 30 days, repeat trips with returning customers included. */
  recentTripsLast30Days?: number | null;
}

export const AI_WEIGHTS = { trips: 35, rating: 25, reputation: 20, verified: 12, proximity: 8 };
export const AI_MAX_RECOMMENDED = 2;
export const AI_MIN_SCORE = 45;
export const AI_MIN_RATING = 4.0;
export const AI_MIN_UNIQUE_CUSTOMERS = 1;
const TRIPS_SATURATION = 100;
const DEFAULT_RADIUS_KM = 10;

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function isVerified(driver: RecommendableDriver): boolean {
  return driver.isVerified === true || driver.verificationStatus === 'verified';
}

/** Real rating only counts once the driver has at least one review. */
function realRating(driver: RecommendableDriver): number {
  if (num(driver.reviewCount) === 0) return 0;
  return Math.min(5, num(driver.avgRating) || num(driver.rating));
}

export function isEligibleForAiBadge(driver: RecommendableDriver): boolean {
  if (!driver) return false;
  if (
    driver.uniqueCustomerCount !== undefined &&
    driver.uniqueCustomerCount !== null &&
    num(driver.uniqueCustomerCount) < AI_MIN_UNIQUE_CUSTOMERS
  ) {
    return false;
  }
  return isVerified(driver) && num(driver.completedTrips) >= 1 && realRating(driver) >= AI_MIN_RATING;
}

function buildReason(driver: RecommendableDriver): { reasonKey: string; reasonParams?: Record<string, string | number> } {
  const trips = Math.floor(num(driver.completedTrips));
  const reviews = Math.floor(num(driver.reviewCount));
  const rating = realRating(driver);
  if (trips === 0) return { reasonKey: 'aiReasonNew' };
  if (rating >= 4.5 && reviews >= 3) return { reasonKey: 'aiReasonTopRated', reasonParams: { trips } };
  if (rating > 0) return { reasonKey: 'aiReasonTripsRating', reasonParams: { trips, rating: rating.toFixed(1) } };
  return { reasonKey: 'aiReasonTrips', reasonParams: { trips } };
}

export function computeDriverRecommendation(
  driver: RecommendableDriver,
  context: AiRecommendationContext = {}
): AiRecommendation {
  const d = driver || {};
  const trips = num(d.completedTrips);
  const radius = num(context.radiusKm) || DEFAULT_RADIUS_KM;

  const tripsPts = AI_WEIGHTS.trips * clamp01(Math.log1p(trips) / Math.log1p(TRIPS_SATURATION));
  const ratingPts = AI_WEIGHTS.rating * clamp01((smoothedRating(realRating(d), d.reviewCount) - 3) / 2);
  const reputation = computeReputation(
    buildReputationInput(d, { recentCompletedLast30Days: num(d.recentTripsLast30Days) })
  ).score;
  const reputationPts = AI_WEIGHTS.reputation * (reputation / 100);
  const verifiedPts = isVerified(d) ? AI_WEIGHTS.verified : 0;
  const hasDistance = typeof d.distanceKm === 'number' && Number.isFinite(d.distanceKm);
  const proximityPts = hasDistance
    ? AI_WEIGHTS.proximity * (1 - clamp01((d.distanceKm as number) / radius))
    : AI_WEIGHTS.proximity / 2;

  const aiScore = Math.round((tripsPts + ratingPts + reputationPts + verifiedPts + proximityPts) * 10) / 10;
  const isAiRecommended = isEligibleForAiBadge(d) && aiScore >= AI_MIN_SCORE;
  return { aiScore, isAiRecommended, ...buildReason(d) };
}

function compareRanked<T extends RecommendableDriver & { aiScore?: number }>(a: T, b: T): number {
  const byScore = (b.aiScore || 0) - (a.aiScore || 0);
  if (byScore !== 0) return byScore;
  const byTrips = num(b.completedTrips) - num(a.completedTrips);
  if (byTrips !== 0) return byTrips;
  const byRating = smoothedRating(realRating(b), b.reviewCount) - smoothedRating(realRating(a), a.reviewCount);
  if (byRating !== 0) return byRating;
  const da = typeof a.distanceKm === 'number' ? a.distanceKm : Number.POSITIVE_INFINITY;
  const db = typeof b.distanceKm === 'number' ? b.distanceKm : Number.POSITIVE_INFINITY;
  if (da === db) return 0;
  return da < db ? -1 : 1;
}

/**
 * Returns a new array sorted by aiScore (desc) with ties broken by completed trips,
 * rating and distance. Annotates each driver with aiScore / isAiRecommended / reason,
 * granting the badge to at most `maxRecommended` (default 2) top eligible drivers.
 */
export function rankDriversWithAiRecommendation<T extends RecommendableDriver>(
  drivers: T[],
  context: AiRecommendationContext = {}
): (T & { aiScore: number; isAiRecommended: boolean; aiReasonKey: string; aiReasonParams?: Record<string, string | number> })[] {
  if (!Array.isArray(drivers)) return [];
  const cap = Math.max(0, Math.min(AI_MAX_RECOMMENDED, context.maxRecommended ?? AI_MAX_RECOMMENDED));
  const scored = drivers.map((driver) => {
    const rec = computeDriverRecommendation(driver, context);
    return {
      ...driver,
      aiScore: rec.aiScore,
      isAiRecommended: rec.isAiRecommended,
      aiReasonKey: rec.reasonKey,
      aiReasonParams: rec.reasonParams,
    };
  });
  scored.sort(compareRanked);
  let granted = 0;
  return scored.map((driver) => {
    if (driver.isAiRecommended && granted < cap) {
      granted += 1;
      return driver;
    }
    return driver.isAiRecommended ? { ...driver, isAiRecommended: false } : driver;
  });
}
