/**
 * Reputation Engine — single pure source of truth for a driver's live reputation.
 *
 * Why computed client-side: `users/{uid}.reputationScore` is a privileged field in
 * firestore.rules (seeded at 100 on signup, never writable by the driver), so the
 * stored value is frozen and was showing stale / hard-coded numbers. The live score is
 * therefore derived from real activity (bookings + reviews) every time a screen loads.
 *
 * Score budget (0–100):
 *   trips        30  logarithmic, saturates at ~50 completed trips
 *   rating       30  Bayesian-smoothed (prior 4.0, weight 3); neutral when unrated
 *   recent       15  completed trips in the last 30 days (+ optional streak)
 *   reliability  15  smoothed completion ratio; cancellations cost at most 15 points
 *                    and are diluted by every later completion (never a permanent trap)
 *   verified     10
 */

import { RATING_PRIOR_MEAN, computeSmoothedRating } from './driverReviewRatings';

export type ReputationTier = 'rising' | 'trusted' | 'pro' | 'elite';

export interface ReputationInput {
  completedTrips?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
  cancellationCount?: number | null;
  isVerified?: boolean | null;
  recentTripsLast30Days?: number | null;
  activeStreakDays?: number | null;
  /** V2 Sprint 4 anti-fraud floor: unique distinct customers completed. */
  uniqueCustomerCount?: number | null;
}

export interface ReputationGoal {
  key: string;
  params?: Record<string, string | number>;
  /** Translation key of the tier named in the goal, for the UI to resolve into `{tier}`. */
  tierLabelKey?: string;
}

export interface ReputationBreakdown {
  trips: number;
  rating: number;
  recent: number;
  reliability: number;
  verified: number;
}

export interface ReputationResult {
  score: number;
  tier: ReputationTier;
  tierLabelKey: string;
  nextTier: ReputationTier | null;
  nextTierLabelKey: string | null;
  /** 0–1 progress through the current tier band towards the next tier (1 at Elite). */
  progressToNextTier: number;
  nextTierGoal: ReputationGoal;
  perks: string[];
  breakdown: ReputationBreakdown;
  completedTrips: number;
  /** Rating shown to users; null when the driver has no reviews yet. */
  displayRating: number | null;
  reviewCount: number;
}

export const REPUTATION_TIERS: { tier: ReputationTier; min: number; labelKey: string; perks: string[] }[] = [
  { tier: 'rising', min: 0, labelKey: 'tierRising', perks: ['perkRisingListed'] },
  { tier: 'trusted', min: 50, labelKey: 'tierTrusted', perks: ['perkRisingListed', 'perkTrustedBadge'] },
  { tier: 'pro', min: 70, labelKey: 'tierPro', perks: ['perkTrustedBadge', 'perkProAiEligible'] },
  { tier: 'elite', min: 85, labelKey: 'tierElite', perks: ['perkProAiEligible', 'perkElitePriority'] },
];

export const REPUTATION_WEIGHTS = { trips: 30, rating: 30, recent: 15, reliability: 15, verified: 10 };
const TRIPS_SATURATION = 50;
const RECENT_SATURATION = 5;
const RELIABILITY_PRIOR = 2; // phantom completions so one early cancel isn't catastrophic
const MAX_TRIP_GOAL = 50;
const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/** Bayesian-smoothed rating: few reviews pull towards the 4.0 prior. */
export function smoothedRating(rating?: number | null, reviewCount?: number | null): number {
  const count = Math.floor(num(reviewCount));
  const r = num(rating);
  if (count === 0 || r === 0) return RATING_PRIOR_MEAN;
  const bounded = Math.min(5, r);
  return computeSmoothedRating(bounded * count, count);
}

export function getTierForScore(score: number): ReputationTier {
  let found: ReputationTier = 'rising';
  for (const t of REPUTATION_TIERS) {
    if (score >= t.min) found = t.tier;
  }
  return found;
}

export function getTierLabelKey(tier: ReputationTier): string {
  return REPUTATION_TIERS.find((t) => t.tier === tier)?.labelKey || 'tierRising';
}

function rawScore(input: ReputationInput): { score: number; breakdown: ReputationBreakdown } {
  const trips = Math.floor(num(input.completedTrips));
  const cancels = Math.floor(num(input.cancellationCount));
  const recent = Math.min(Math.floor(num(input.recentTripsLast30Days)), trips || Infinity);
  const streak = Math.floor(num(input.activeStreakDays));

  const tripsPts = REPUTATION_WEIGHTS.trips * clamp01(Math.log1p(trips) / Math.log1p(TRIPS_SATURATION));
  const ratingPts = REPUTATION_WEIGHTS.rating * clamp01((smoothedRating(input.rating, input.reviewCount) - 3) / 2);
  const recentPts = REPUTATION_WEIGHTS.recent * clamp01((recent + Math.min(streak, 7) / 7) / RECENT_SATURATION);
  const reliabilityPts =
    REPUTATION_WEIGHTS.reliability * clamp01((trips + RELIABILITY_PRIOR) / (trips + cancels + RELIABILITY_PRIOR));
  const verifiedPts = input.isVerified ? REPUTATION_WEIGHTS.verified : 0;

  const breakdown: ReputationBreakdown = {
    trips: round1(tripsPts),
    rating: round1(ratingPts),
    recent: round1(recentPts),
    reliability: round1(reliabilityPts),
    verified: verifiedPts,
  };
  const total = tripsPts + ratingPts + recentPts + reliabilityPts + verifiedPts;
  return { score: Math.max(0, Math.min(100, Math.round(total))), breakdown };
}

function buildGoal(input: ReputationInput, score: number, tier: ReputationTier): ReputationGoal {
  const idx = REPUTATION_TIERS.findIndex((t) => t.tier === tier);
  const next = REPUTATION_TIERS[idx + 1];
  if (!next) return { key: 'reputationGoalElite' };

  if (!input.isVerified && score + REPUTATION_WEIGHTS.verified >= next.min) {
    return { key: 'reputationGoalVerify', tierLabelKey: next.labelKey };
  }

  const trips = Math.floor(num(input.completedTrips));
  const recent = Math.floor(num(input.recentTripsLast30Days));
  for (let n = 1; n <= MAX_TRIP_GOAL; n += 1) {
    const projected = rawScore({
      ...input,
      completedTrips: trips + n,
      recentTripsLast30Days: recent + n,
    }).score;
    if (projected >= next.min) {
      return { key: 'reputationGoalTrips', params: { count: n }, tierLabelKey: next.labelKey };
    }
  }

  if (!input.isVerified) return { key: 'reputationGoalVerify', tierLabelKey: next.labelKey };
  return { key: 'reputationGoalRating', tierLabelKey: next.labelKey };
}

export const UNIQUE_CUSTOMER_TIER_FLOORS: Record<ReputationTier, number> = {
  rising: 0,
  trusted: 3,
  pro: 7,
  elite: 15,
};

export function applyUniqueCustomerTierFloor(
  scoreTier: ReputationTier,
  uniqueCustomerCount?: number | null
): ReputationTier {
  if (uniqueCustomerCount === undefined || uniqueCustomerCount === null) {
    return scoreTier;
  }
  const u = Math.max(0, Math.floor(uniqueCustomerCount));
  const order: ReputationTier[] = ['rising', 'trusted', 'pro', 'elite'];
  let idx = order.indexOf(scoreTier);
  while (idx > 0 && u < UNIQUE_CUSTOMER_TIER_FLOORS[order[idx]]) {
    idx -= 1;
  }
  return order[idx];
}

export function computeReputation(input: ReputationInput = {}): ReputationResult {
  const safe = input || {};
  const { score, breakdown } = rawScore(safe);
  const rawTier = getTierForScore(score);
  const tier = applyUniqueCustomerTierFloor(rawTier, safe.uniqueCustomerCount);
  const idx = REPUTATION_TIERS.findIndex((t) => t.tier === tier);
  const current = REPUTATION_TIERS[idx];
  const next = REPUTATION_TIERS[idx + 1] || null;
  const progress = next ? clamp01((score - current.min) / (next.min - current.min)) : 1;
  const reviewCount = Math.floor(num(safe.reviewCount));
  const rating = num(safe.rating);

  return {
    score,
    tier,
    tierLabelKey: current.labelKey,
    nextTier: next ? next.tier : null,
    nextTierLabelKey: next ? next.labelKey : null,
    progressToNextTier: progress,
    nextTierGoal: buildGoal(safe, score, tier),
    perks: current.perks,
    breakdown,
    completedTrips: Math.floor(num(safe.completedTrips)),
    displayRating: reviewCount > 0 && rating > 0 ? Math.round(Math.min(5, rating) * 10) / 10 : null,
    reviewCount,
  };
}

interface ProfileLike {
  completedTrips?: number;
  avgRating?: number;
  rating?: number;
  reviewCount?: number;
  cancelledTrips?: number;
  verificationStatus?: string;
  isVerified?: boolean;
}

interface MetricsLike {
  completedTrips?: number;
  cancelledByDriver?: number;
  recentCompletedLast30Days?: number;
}

/**
 * Merges the (rules-frozen) profile counters with live booking metrics, always taking
 * the freshest / largest truthful value so the score is never stuck at 0 or stale.
 */
export function buildReputationInput(
  profile?: ProfileLike | null,
  metrics?: MetricsLike | null,
  activeStreakDays?: number
): ReputationInput {
  const p = profile || {};
  const m = metrics || {};
  return {
    completedTrips: Math.max(num(p.completedTrips), num(m.completedTrips)),
    rating: num(p.avgRating) || num(p.rating),
    reviewCount: num(p.reviewCount),
    cancellationCount: Math.max(num(p.cancelledTrips), num(m.cancelledByDriver)),
    isVerified: p.isVerified === true || p.verificationStatus === 'verified',
    recentTripsLast30Days: num(m.recentCompletedLast30Days),
    activeStreakDays,
  };
}

interface BookingLike {
  status?: string;
  customerId?: string;
  driverId?: string;
  completedAt?: string;
  date?: string;
  endDate?: string;
  updatedAt?: string;
}

/**
 * Counts completed bookings whose trip ended within the last 30 days. Repeat trips with the same
 * customer all count: only star ratings and tier floors are limited per unique customer.
 */
export function countRecentCompletedTrips(bookings: BookingLike[] = [], now: number = Date.now()): number {
  if (!Array.isArray(bookings)) return 0;
  return bookings.filter((b) => {
    if (!b || b.status !== 'completed') return false;
    const stamp = b.completedAt || b.updatedAt || b.endDate || b.date;
    if (!stamp) return false;
    const t = new Date(stamp).getTime();
    return Number.isFinite(t) && t <= now + 24 * 60 * 60 * 1000 && now - t <= RECENT_WINDOW_MS;
  }).length;
}

export interface DriverTripActivity {
  completedTrips: number;
  cancelledByDriver: number;
  /** Completed share of trips the driver took on, 0-100. 100 when there are none yet. */
  completionRatePercent: number;
  recentTripsLast30Days: number;
  uniqueCustomerCount: number;
}

/**
 * Activity and reliability from a driver's bookings. Every completed trip earns credit, including
 * repeat trips; `uniqueCustomerCount` counts each customer once. Self-bookings never count.
 */
export function summarizeDriverTripActivity(
  bookings: BookingLike[] = [],
  now: number = Date.now()
): DriverTripActivity {
  const real = (bookings || []).filter((b) => b && !(b.customerId && b.customerId === b.driverId));
  const completed = real.filter((b) => b.status === 'completed');
  const cancelledByDriver = real.filter((b) => b.status === 'cancelled_by_driver').length;
  const handled = completed.length + cancelledByDriver;
  return {
    completedTrips: completed.length,
    cancelledByDriver,
    completionRatePercent: handled > 0 ? Math.round((completed.length / handled) * 100) : 100,
    recentTripsLast30Days: countRecentCompletedTrips(completed, now),
    uniqueCustomerCount: new Set(completed.map((b) => b.customerId).filter(Boolean)).size,
  };
}
