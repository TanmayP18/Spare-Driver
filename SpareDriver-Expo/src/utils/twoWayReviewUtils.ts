import {
  Booking,
  CustomerCautionTag,
  CustomerPositiveTag,
  CustomerReputationSummary,
  CustomerReview,
  Review,
} from '../types';
import { getTodayIST } from './tripDateGateUtils';

export const MIN_REVIEW_ACTIVE_TRIP_MINUTES = 240; // 4 hours default (configurable 240–360)
export const MAX_CONFIGURABLE_REVIEW_GATE_MINUTES = 360;
export const BLIND_REVEAL_WINDOW_MS = 48 * 60 * 60 * 1000; // 48 hours
export const CAUTION_TAG_MIN_DISTINCT_DRIVERS = 2;
export const MAX_COUNTED_TRIPS_PER_UNIQUE_CUSTOMER = 3;
export const MAX_COUNTED_TRIPS_PER_IST_DAY = 2;

export const UNIQUE_CUSTOMER_TIER_FLOORS = {
  rising: 0,
  trusted: 3,
  pro: 7,
  elite: 15,
} as const;

export const CUSTOMER_POSITIVE_TAGS: CustomerPositiveTag[] = [
  'paid_on_time',
  'respectful',
  'good_car_condition',
  'clear_schedule',
];

export const CUSTOMER_CAUTION_TAGS: CustomerCautionTag[] = [
  'payment_dispute',
  'rude_behavior',
  'excessive_unpaid_wait',
  'unsafe_car',
];

export interface IdentityLike {
  uid?: string;
  id?: string;
  phone?: string;
  email?: string;
}

export function normalizeIndianPhone(raw?: string | null): string {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeEmail(raw?: string | null): string {
  return raw ? String(raw).trim().toLowerCase() : '';
}

function clampGateMinutes(minMinutes?: number): number {
  if (typeof minMinutes !== 'number' || !Number.isFinite(minMinutes)) {
    return MIN_REVIEW_ACTIVE_TRIP_MINUTES;
  }
  return Math.max(
    MIN_REVIEW_ACTIVE_TRIP_MINUTES,
    Math.min(MAX_CONFIGURABLE_REVIEW_GATE_MINUTES, Math.round(minMinutes))
  );
}

/**
 * Returns active trip duration in minutes between `tripStartedAt` (or `startConfirmation.confirmedAt`)
 * and `completedAt` (or `completionConfirmation.confirmedAt`).
 * Returns `null` when timestamps are absent (e.g., legacy seeded demo bookings).
 */
export function getActiveTripDurationMinutes(
  booking: Partial<Booking> | null | undefined
): number | null {
  if (!booking) return null;
  const startIso = booking.tripStartedAt || booking.startConfirmation?.confirmedAt;
  const endIso =
    booking.completedAt ||
    booking.completionConfirmation?.confirmedAt ||
    booking.finalSettlement?.completedAt;
  if (!startIso || !endIso) return null;
  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) return null;
  return Math.floor((endMs - startMs) / 60000);
}

/**
 * Checks whether a completed booking is eligible for two-way review and reputation scoring.
 * - Cancelled, declined, expired, or non-completed trips ALWAYS return false.
 * - Newly completed trips with both start & completion timestamps must meet `>= 4h` (`240–360m`).
 * - Legacy seeded demo bookings missing timestamps stay backward-compatible (`true`).
 */
export function isTripEligibleForReviewAndReputation(
  booking: Partial<Booking> | null | undefined,
  minMinutes: number = MIN_REVIEW_ACTIVE_TRIP_MINUTES
): boolean {
  if (!booking || booking.status !== 'completed') return false;
  const duration = getActiveTripDurationMinutes(booking);
  if (duration === null) return true;
  return duration >= clampGateMinutes(minMinutes);
}

/** Checks UID, normalized 10-digit phone, or normalized email to prevent self-booking inflation. */
export function isSelfBooking(
  booking: Partial<Booking> | null | undefined,
  driverProfile?: IdentityLike | null,
  customerProfile?: IdentityLike | null
): boolean {
  if (!booking) return false;
  if (booking.customerId && booking.driverId && booking.customerId === booking.driverId) {
    return true;
  }
  const dUid = driverProfile?.uid || driverProfile?.id;
  const cUid = customerProfile?.uid || customerProfile?.id;
  if (dUid && cUid && dUid === cUid) return true;

  const dPhone = normalizeIndianPhone(driverProfile?.phone || booking.driverSummary?.phone);
  const cPhone = normalizeIndianPhone(customerProfile?.phone || booking.customerSummary?.phone);
  if (dPhone && cPhone && dPhone.length === 10 && dPhone === cPhone) return true;

  const dEmail = normalizeEmail(driverProfile?.email);
  const cEmail = normalizeEmail(customerProfile?.email);
  if (dEmail && cEmail && dEmail === cEmail) return true;

  return false;
}

/**
 * Deterministic 48-hour blind reveal check (works cleanly on Spark free tier):
 * revealed iff BOTH parties reviewed OR 48h passed since `tripCompletedAt`.
 */
export function isBlindReviewRevealed(params: {
  hasCustomerReview: boolean;
  hasDriverReview: boolean;
  tripCompletedAt?: string | null;
  now?: Date;
}): boolean {
  if (params.hasCustomerReview && params.hasDriverReview) return true;
  if (!params.tripCompletedAt) return true; // legacy seeded review without timestamp
  const completedMs = Date.parse(params.tripCompletedAt);
  if (Number.isNaN(completedMs)) return true;
  const nowMs = (params.now ?? new Date()).getTime();
  return nowMs - completedMs >= BLIND_REVEAL_WINDOW_MS;
}

/**
 * Collapses multiple reviews from the same `reviewerUid` into a single vote (the latest eligible one).
 * Also excludes reviews linked to ineligible (< 4h) bookings when duration metadata is present.
 */
export function collapseReviewsToOnePerCustomer<T extends Pick<Review, 'reviewerUid' | 'createdAt' | 'tripDurationMinutes' | 'bookingId'>>(
  reviews: T[],
  options: { minMinutes?: number; selfBookingIds?: Set<string> } = {}
): T[] {
  if (!Array.isArray(reviews)) return [];
  const gate = clampGateMinutes(options.minMinutes);
  const latestByReviewer = new Map<string, T>();

  for (const r of reviews) {
    if (!r || !r.reviewerUid) continue;
    if (options.selfBookingIds?.has(r.bookingId)) continue;
    if (
      typeof r.tripDurationMinutes === 'number' &&
      Number.isFinite(r.tripDurationMinutes) &&
      r.tripDurationMinutes < gate
    ) {
      continue;
    }
    const existing = latestByReviewer.get(r.reviewerUid);
    if (!existing) {
      latestByReviewer.set(r.reviewerUid, r);
      continue;
    }
    const tNew = Date.parse(r.createdAt || '') || 0;
    const tOld = Date.parse(existing.createdAt || '') || 0;
    if (tNew >= tOld) {
      latestByReviewer.set(r.reviewerUid, r);
    }
  }
  return Array.from(latestByReviewer.values());
}

export interface AntiFraudBookingFilterResult {
  eligibleBookings: Booking[];
  uniqueCustomerCount: number;
  excludedShortTrips: number;
  excludedSelfBookings: number;
  cappedRepeatTrips: number;
  cappedDailyTrips: number;
}

/**
 * Applies Sprint 4 anti-fraud caps on a driver's completed bookings:
 * - Excludes short trips (< 4h active duration) silently.
 * - Excludes self-bookings.
 * - Max 3 counted trips per unique customer.
 * - Max 2 counted trips per IST calendar day.
 */
export function filterAntiFraudCompletedBookings(
  bookings: Booking[],
  options: {
    minMinutes?: number;
    driverProfile?: IdentityLike | null;
    customerProfilesById?: Record<string, IdentityLike>;
  } = {}
): AntiFraudBookingFilterResult {
  const result: AntiFraudBookingFilterResult = {
    eligibleBookings: [],
    uniqueCustomerCount: 0,
    excludedShortTrips: 0,
    excludedSelfBookings: 0,
    cappedRepeatTrips: 0,
    cappedDailyTrips: 0,
  };
  if (!Array.isArray(bookings)) return result;

  const sorted = [...bookings]
    .filter((b) => b && b.status === 'completed')
    .sort((a, b) => {
      const ta = Date.parse(a.completedAt || a.updatedAt || a.createdAt || '') || 0;
      const tb = Date.parse(b.completedAt || b.updatedAt || b.createdAt || '') || 0;
      return ta - tb;
    });

  const perCustomer = new Map<string, number>();
  const perIstDay = new Map<string, number>();
  const uniqueCustomers = new Set<string>();

  for (const b of sorted) {
    const custProfile = options.customerProfilesById?.[b.customerId];
    if (isSelfBooking(b, options.driverProfile, custProfile)) {
      result.excludedSelfBookings += 1;
      continue;
    }
    if (!isTripEligibleForReviewAndReputation(b, options.minMinutes)) {
      result.excludedShortTrips += 1;
      continue;
    }

    const custCount = perCustomer.get(b.customerId) || 0;
    if (custCount >= MAX_COUNTED_TRIPS_PER_UNIQUE_CUSTOMER) {
      result.cappedRepeatTrips += 1;
      continue;
    }

    const completedIso = b.completedAt || b.completionConfirmation?.confirmedAt || b.updatedAt;
    const completedDate = completedIso ? new Date(completedIso) : null;
    const dayKey =
      completedDate && !Number.isNaN(completedDate.getTime())
        ? getTodayIST(completedDate)
        : b.endDate || b.startDate || '';

    if (dayKey) {
      const dayCount = perIstDay.get(dayKey) || 0;
      if (dayCount >= MAX_COUNTED_TRIPS_PER_IST_DAY) {
        result.cappedDailyTrips += 1;
        continue;
      }
      perIstDay.set(dayKey, dayCount + 1);
    }

    perCustomer.set(b.customerId, custCount + 1);
    uniqueCustomers.add(b.customerId);
    result.eligibleBookings.push(b);
  }

  result.uniqueCustomerCount = uniqueCustomers.size;
  return result;
}

/**
 * Computes informational Driver-to-Customer reputation summary:
 * - Excludes unrevealed blind reviews (unless both reviewed OR >= 48h).
 * - Excludes short trips (< 4h) and self-bookings.
 * - Consolidates to 1 latest vote per distinct `driverId`.
 * - Caution tags are ONLY visible when flagged by `>= 2` distinct `driverId`s.
 * - Returns `averageRating: null` when 0 revealed ratings exist (shows "New Customer", never fake 5.0).
 */
export function computeCustomerReputationSummary(
  customerId: string,
  customerReviews: CustomerReview[],
  completedBookings: Partial<Booking>[] = [],
  now: Date = new Date(),
  options: {
    customerReviewedBookingIds?: Set<string>;
    minMinutes?: number;
  } = {}
): CustomerReputationSummary {
  const gate = clampGateMinutes(options.minMinutes);
  const completedCount = (completedBookings || []).filter(
    (b) => b && b.customerId === customerId && b.status === 'completed'
  ).length;

  const latestByDriver = new Map<string, CustomerReview>();
  for (const r of customerReviews || []) {
    if (!r || r.customerId !== customerId || !r.driverId) continue;
    if (r.driverId === r.customerId) continue; // self-booking guard
    if (!Number.isFinite(r.rating)) continue; // a malformed rating would turn the average into NaN
    if (
      typeof r.tripDurationMinutes === 'number' &&
      Number.isFinite(r.tripDurationMinutes) &&
      r.tripDurationMinutes < gate
    ) {
      continue;
    }
    const revealed = isBlindReviewRevealed({
      hasCustomerReview: Boolean(options.customerReviewedBookingIds?.has(r.bookingId)),
      hasDriverReview: true,
      tripCompletedAt: r.tripCompletedAt,
      now,
    });
    if (!revealed) continue;

    const prev = latestByDriver.get(r.driverId);
    if (!prev || (Date.parse(r.createdAt) || 0) >= (Date.parse(prev.createdAt) || 0)) {
      latestByDriver.set(r.driverId, r);
    }
  }

  const uniqueVotes = Array.from(latestByDriver.values());
  const ratedTripsCount = uniqueVotes.length;
  const averageRating =
    ratedTripsCount > 0
      ? Math.round((uniqueVotes.reduce((sum, v) => sum + Math.max(1, Math.min(5, v.rating)), 0) / ratedTripsCount) * 10) / 10
      : null;

  const positiveMap = new Map<CustomerPositiveTag, Set<string>>();
  const cautionMap = new Map<CustomerCautionTag, Set<string>>();

  for (const vote of uniqueVotes) {
    for (const tag of vote.positiveTags || []) {
      if (!positiveMap.has(tag)) positiveMap.set(tag, new Set());
      positiveMap.get(tag)!.add(vote.driverId);
    }
    for (const tag of vote.cautionTags || []) {
      if (!cautionMap.has(tag)) cautionMap.set(tag, new Set());
      cautionMap.get(tag)!.add(vote.driverId);
    }
  }

  const positiveTags = Array.from(positiveMap.entries())
    .map(([tag, drivers]) => ({ tag, count: drivers.size }))
    .sort((a, b) => b.count - a.count);

  const visibleCautionTags = Array.from(cautionMap.entries())
    .filter(([, drivers]) => drivers.size >= CAUTION_TAG_MIN_DISTINCT_DRIVERS)
    .map(([tag, drivers]) => ({ tag, count: drivers.size }))
    .sort((a, b) => b.count - a.count);

  return {
    averageRating,
    ratedTripsCount,
    completedTripsCount: completedCount,
    positiveTags,
    visibleCautionTags,
  };
}
