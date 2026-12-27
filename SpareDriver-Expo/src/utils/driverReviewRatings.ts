/**
 * Single source of truth for a driver's review-backed rating.
 *
 * Pipeline (all in memory, so no composite Firestore index is ever needed):
 *   raw `reviews` docs -> normalize -> 48h blind-reveal filter -> one vote per customer -> averages
 *
 * Bayesian smoothing (used for ranking and reputation scoring, never for the displayed star value):
 *
 *   smoothed = (rawSum + m * C) / (n + m)
 *
 *   rawSum = sum of star ratings over unique customers (latest eligible review per customer)
 *   n      = number of unique customers with an eligible, revealed review
 *   C      = prior mean   = 4.0 (rating assumed before any evidence)
 *   m      = prior weight = 3   (the prior counts as three virtual reviews)
 *
 * Worked examples: one 5.0 review gives (5 + 12) / 4 = 4.25, while ten reviews averaging 4.8 give
 * (48 + 12) / 13 = 4.62, so a single perfect review cannot outrank a proven track record.
 */
import type { CustomerEtiquetteFlag, CustomerSkillEndorsementTag, Review } from '../types';
import { formatRating, toText } from './formatters';
import { BLIND_REVEAL_WINDOW_MS, MIN_REVIEW_ACTIVE_TRIP_MINUTES, collapseReviewsToOnePerCustomer, isBlindReviewRevealed } from './twoWayReviewUtils';

export const RATING_PRIOR_MEAN = 4.0;
export const RATING_PRIOR_WEIGHT = 3;

export interface DriverRatingSummary {
  /** Plain mean of the collapsed votes for display; 0 means "New". */
  averageRating: number;
  /** Bayesian value for ranking; equals the prior mean when there are no votes. */
  smoothedRating: number;
  /** Unique customers whose latest eligible review is revealed. */
  uniqueReviewCount: number;
}

export interface StoredDriverRating {
  rating?: number | null;
  reviewCount?: number | null;
  completedTrips?: number | null;
}

/** Bayesian-smoothed rating: (rawSum + 3 * 4.0) / (uniqueReviewCount + 3). */
export function computeSmoothedRating(rawSum: number, uniqueReviewCount: number): number {
  const n = Number.isFinite(uniqueReviewCount) ? Math.max(0, uniqueReviewCount) : 0;
  const sum = n > 0 && Number.isFinite(rawSum) ? rawSum : 0;
  return (sum + RATING_PRIOR_WEIGHT * RATING_PRIOR_MEAN) / (n + RATING_PRIOR_WEIGHT);
}

/** Converts ISO strings, epoch millis and Firestore Timestamps to ISO; '' when unusable. */
export function toIsoDate(value: unknown): string {
  let ms = NaN;
  if (typeof value === 'string') ms = Date.parse(value);
  else if (typeof value === 'number') ms = value;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === 'object') {
    const ts = value as { toMillis?: () => number; seconds?: number; _seconds?: number };
    if (typeof ts.toMillis === 'function') ms = ts.toMillis();
    else ms = Number(ts.seconds ?? ts._seconds) * 1000;
  }
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function firstText(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

/** Maps a raw (possibly legacy) review doc to `Review`; null when it carries no usable rating. */
export function normalizeReview(raw: any, docId = ''): Review | null {
  if (!raw || typeof raw !== 'object') return null;
  const rating = Number(raw.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return null;
  const id = firstText(raw.id, docId);
  const tripCompletedAt = toIsoDate(raw.tripCompletedAt);
  const { tripCompletedAt: _dropped, ...rest } = raw;
  return {
    ...rest,
    id,
    bookingId: firstText(raw.bookingId),
    // Without a reviewer id, the doc id keeps unrelated legacy reviews from merging into one vote.
    reviewerUid: firstText(raw.reviewerUid, raw.customerId, id),
    reviewerName: firstText(raw.reviewerName, raw.customerName) || undefined,
    revieweeUid: firstText(raw.revieweeUid, raw.driverId),
    rating,
    reviewText: firstText(raw.reviewText, raw.comment, raw.feedback),
    createdAt: toIsoDate(raw.createdAt) || tripCompletedAt,
    ...(tripCompletedAt ? { tripCompletedAt } : {}),
    skillTags: Array.isArray(raw.skillTags) ? (raw.skillTags as CustomerSkillEndorsementTag[]) : undefined,
    etiquetteFlags: Array.isArray(raw.etiquetteFlags) ? (raw.etiquetteFlags as CustomerEtiquetteFlag[]) : undefined,
  };
}

/** Newest first; undated legacy reviews go last. */
export function sortReviewsNewestFirst<T extends Pick<Review, 'createdAt'>>(reviews: T[]): T[] {
  const time = (r: T) => Date.parse(r.createdAt || '') || 0;
  return [...reviews].sort((a, b) => time(b) - time(a));
}

/** True when a review is still inside its 48h window, so the counterpart review decides visibility. */
export function needsCounterpartCheck(review: Review, now: Date = new Date()): boolean {
  const completed = Date.parse(review.tripCompletedAt || '');
  return !Number.isNaN(completed) && now.getTime() - completed < BLIND_REVEAL_WINDOW_MS;
}

/**
 * Customer-to-driver reviews that may be shown: legacy reviews without `tripCompletedAt` always,
 * others once the driver has also reviewed the customer or 48 hours have passed.
 * Trips known to be under 4h and self-reviews are silently left out.
 */
export function filterRevealedDriverReviews(
  reviews: Review[],
  driverReviewedBookingIds: Set<string> = new Set(),
  now: Date = new Date()
): Review[] {
  return reviews.filter(
    (r) =>
      r.reviewerUid !== r.revieweeUid &&
      !(typeof r.tripDurationMinutes === 'number' && r.tripDurationMinutes < MIN_REVIEW_ACTIVE_TRIP_MINUTES) &&
      isBlindReviewRevealed({
        hasCustomerReview: true,
        hasDriverReview: driverReviewedBookingIds.has(r.bookingId),
        tripCompletedAt: r.tripCompletedAt,
        now,
      })
  );
}

/** Rating summary over already-revealed reviews, counting each customer once. */
export function summarizeDriverRating(revealedReviews: Review[]): DriverRatingSummary {
  const votes = collapseReviewsToOnePerCustomer(revealedReviews);
  const rawSum = votes.reduce((sum, r) => sum + r.rating, 0);
  const n = votes.length;
  return {
    averageRating: n > 0 ? rawSum / n : 0,
    smoothedRating: computeSmoothedRating(rawSum, n),
    uniqueReviewCount: n,
  };
}

/**
 * Picks the rating to show for a driver. Live reviews always win. The aggregate stored on the user
 * doc is used only for legacy demo drivers with completed trips and no `reviews` records at all.
 */
export function resolveDriverRating(params: {
  /** Number of review docs found for the driver, including ones not revealed yet. */
  recordCount: number;
  revealedReviews: Review[];
  stored?: StoredDriverRating | null;
}): DriverRatingSummary {
  if (params.recordCount > 0) return summarizeDriverRating(params.revealedReviews);
  const rating = Number(params.stored?.rating) || 0;
  const count = Math.floor(Number(params.stored?.reviewCount) || 0);
  const trips = Number(params.stored?.completedTrips) || 0;
  if (rating <= 0 || count <= 0 || trips <= 0) return summarizeDriverRating([]);
  const average = Math.min(5, rating);
  return {
    averageRating: average,
    smoothedRating: computeSmoothedRating(average * count, count),
    uniqueReviewCount: count,
  };
}

interface RatedDriver {
  avgRating?: number | null;
  reviewCount?: number | null;
}

/** Sort comparator: highest Bayesian rating first, drivers without reviews last. */
export function compareByWeightedRating(a: RatedDriver, b: RatedDriver): number {
  const weighted = (d: RatedDriver) => {
    const n = Number(d.reviewCount) || 0;
    const avg = Number(d.avgRating) || 0;
    return n > 0 && avg > 0 ? computeSmoothedRating(avg * n, n) : 0;
  };
  return weighted(b) - weighted(a);
}

/** Star value for display, or `newLabel` when the driver has no eligible revealed review. */
export function getRatingLabel(driver: RatedDriver, newLabel: string): string {
  const avg = Number(driver.avgRating) || 0;
  return (Number(driver.reviewCount) || 0) > 0 && avg > 0 ? formatRating(avg) : newLabel;
}

/** First name only, so other customers' full names are not exposed on public profiles. */
export function getReviewerFirstName(name: string | null | undefined, fallback: string): string {
  return toText(name).split(/\s+/)[0] || fallback;
}
