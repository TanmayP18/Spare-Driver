/**
 * Outstation Unlock Gate (V2.5 Spec 5, #25).
 *
 * A driver may take Outstation trips only after building a local track record on the platform:
 *
 *   unlocked = fastTrack OR (localTrips >= 5 AND rating >= 4.3 AND reviews >= 3)
 *
 * - localTrips: completed local trips, leaving out trips known to be under 4h and self-bookings.
 * - rating / reviews: the live, revealed, one-vote-per-customer summary of `driverReviewRatings`.
 * - fastTrack: Admin override for seasoned highway drivers (Admin-only in firestore.rules).
 *
 * Demo drivers: a seeded driver with no completed booking docs is judged on the seeded
 * `completedTrips` value. As soon as one completed booking exists, only real bookings count.
 */
import type { Booking } from '../types';
import { isSelfBooking, isTripEligibleForReviewAndReputation } from './twoWayReviewUtils';

/** Completed local trips needed before Outstation unlocks. */
export const OUTSTATION_MIN_LOCAL_TRIPS = 5;
/** Lowest live average rating that unlocks Outstation. Compared unrounded, so 4.29 stays locked. */
export const OUTSTATION_MIN_RATING = 4.3;
/** Reviews from distinct customers needed, so the rating cannot rest on one or two people. */
export const OUTSTATION_MIN_REVIEWS = 3;

export interface OutstationEligibilityInput {
  completedLocalTrips?: number | null;
  averageRating?: number | null;
  reviewCount?: number | null;
  outstationFastTrackApproved?: boolean | null;
}

export interface OutstationEligibility {
  unlocked: boolean;
  /** True when only the Admin override unlocks the driver. */
  unlockedByFastTrack: boolean;
  localTripsCount: number;
  localTripsRequired: number;
  localTripsMet: boolean;
  rating: number;
  ratingRequired: number;
  ratingMet: boolean;
  reviewCount: number;
  reviewsRequired: number;
  reviewsMet: boolean;
  /** Mean of the three capped criteria, 0..1. */
  progressFraction: number;
  remainingLocalTrips: number;
  remainingReviews: number;
  /** The driver has reviews, but their average is below the bar. */
  needsHigherRating: boolean;
}

const toCount = (value: unknown): number => {
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
};

export function evaluateOutstationEligibility(input: OutstationEligibilityInput): OutstationEligibility {
  const localTripsCount = toCount(input.completedLocalTrips);
  const reviewCount = toCount(input.reviewCount);
  const rating = Math.min(5, Math.max(0, Number(input.averageRating) || 0));

  const localTripsMet = localTripsCount >= OUTSTATION_MIN_LOCAL_TRIPS;
  const ratingMet = rating >= OUTSTATION_MIN_RATING;
  const reviewsMet = reviewCount >= OUTSTATION_MIN_REVIEWS;
  const earned = localTripsMet && ratingMet && reviewsMet;
  const fastTrack = input.outstationFastTrackApproved === true;
  const unlocked = earned || fastTrack;

  return {
    unlocked,
    unlockedByFastTrack: fastTrack && !earned,
    localTripsCount,
    localTripsRequired: OUTSTATION_MIN_LOCAL_TRIPS,
    localTripsMet,
    rating,
    ratingRequired: OUTSTATION_MIN_RATING,
    ratingMet,
    reviewCount,
    reviewsRequired: OUTSTATION_MIN_REVIEWS,
    reviewsMet,
    progressFraction: unlocked
      ? 1
      : (Math.min(1, localTripsCount / OUTSTATION_MIN_LOCAL_TRIPS) +
          Math.min(1, reviewCount / OUTSTATION_MIN_REVIEWS) +
          Math.min(1, rating / OUTSTATION_MIN_RATING)) /
        3,
    remainingLocalTrips: Math.max(0, OUTSTATION_MIN_LOCAL_TRIPS - localTripsCount),
    remainingReviews: Math.max(0, OUTSTATION_MIN_REVIEWS - reviewCount),
    needsHigherRating: reviewCount > 0 && !ratingMet,
  };
}

/** Outstation by choice, or because the 30 km road-distance rule locked the trip to Outstation. */
export function isOutstationBookingType(
  tripType: string | null | undefined,
  isAutoLockedOutstation: boolean = false
): boolean {
  return isAutoLockedOutstation === true || tripType === 'outstation';
}

type CountableBooking = Partial<Booking>;

const isCompletedForDriver = (b: CountableBooking | null | undefined, driverId: string): b is CountableBooking =>
  !!b && b.status === 'completed' && b.driverId === driverId;

/** One completed booking that counts toward the local trip requirement. */
export function isEligibleLocalTrip(booking: CountableBooking, driverId: string): boolean {
  return (
    isCompletedForDriver(booking, driverId) &&
    !isOutstationBookingType(booking.tripType) &&
    !isSelfBooking(booking) &&
    // Bookings without start/end timestamps (seeded data) stay eligible.
    isTripEligibleForReviewAndReputation(booking)
  );
}

/**
 * Counts a driver's eligible completed local trips. `seededCompletedTrips` is used only when the
 * driver has no completed booking docs at all (see the demo driver note above); a pending request
 * therefore never locks a demo driver.
 */
export function countEligibleCompletedLocalTrips(
  bookings: CountableBooking[],
  driverId: string,
  seededCompletedTrips?: number | null
): number {
  const completed = (bookings || []).filter((b) => isCompletedForDriver(b, driverId));
  if (completed.length === 0) return toCount(seededCompletedTrips);
  return completed.filter((b) => isEligibleLocalTrip(b, driverId)).length;
}
