import { Booking, StandardRateCard } from '../types';
import { BookingRuleError, isFinalStatus } from './bookingStateMachine';
import {
  calculateDaysCount,
  calculateHybridBookingBreakdown,
  HybridBookingBreakdown,
} from './pricingUtils';
import { bookingToInterval, hasIntervalOverlap } from './scheduleUtils';

/**
 * Pure helpers for creating a booking request (BookingService.createBookingRequest and the
 * BookingReview screen). Nothing here touches Firebase.
 */

export type NewBookingInput = Omit<Booking, 'id' | 'status'>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Removes `undefined` values (in nested plain objects and arrays too).
 * @react-native-firebase rejects any write containing one with "Unsupported field value: undefined"
 * unless the `ignoreUndefinedProperties` setting is on.
 * Other values, including null, 0, false, '' and non-plain objects such as Date, are kept as they are.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map((item) => stripUndefined(item)) as unknown as T;
  }
  if (!isPlainObject(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item !== undefined) out[key] = stripUndefined(item);
  }
  return out as T;
}

/**
 * Required-field and identity checks for a new request. `authUid` must come from Firebase Auth:
 * the customer on the booking is always the signed-in user, never a caller-supplied id.
 */
export function validateBookingRequestInput(data: NewBookingInput, authUid: string | null | undefined): void {
  if (!authUid) {
    throw new BookingRuleError('unauthenticated', 'You must be signed in to send a booking request.');
  }
  if (data.customerId !== authUid) {
    throw new BookingRuleError('customer_mismatch', 'The booking customer must be the signed-in user.');
  }
  if (!data.driverId) {
    throw new BookingRuleError('missing_driver', 'No driver selected.');
  }
  if (data.driverId === authUid) {
    throw new BookingRuleError('invalid_driver', 'You cannot book yourself.');
  }
  if (!data.date && !data.startDate) {
    throw new BookingRuleError('missing_date', 'Trip date is required.');
  }
  if (!data.pickupLocation || !data.pickupLocation.trim()) {
    throw new BookingRuleError('missing_pickup', 'Pickup location is required.');
  }
}

/** Full Phase 4A pricing breakdown for a new booking request under the given rate card. */
export function breakdownForRequest(
  data: NewBookingInput,
  rateCard: StandardRateCard
): HybridBookingBreakdown {
  const daysCount =
    data.daysCount && data.daysCount > 0
      ? data.daysCount
      : data.startDate || data.date
        ? calculateDaysCount(data.startDate || data.date, data.endDate)
        : 1;

  return calculateHybridBookingBreakdown({
    tripType: data.tripType || 'local',
    daysCount,
    durationHours: data.durationHours,
    startTime: data.startTime,
    vehicleType: data.vehicleType,
    transmission: data.transmission,
    tripDirection: data.tripDirection,
    distanceKm: data.distanceKm,
    foodArrangement:
      data.foodArrangement === 'provided_by_customer' ? 'provided_by_customer' : 'allowance',
    rateCard,
  });
}

/** Indicative price of a request under the given rate card (the snapshot stored with it). */
export function priceForRequest(data: NewBookingInput, rateCard: StandardRateCard): number {
  return breakdownForRequest(data, rateCard).totalEstimatedPrice;
}

/**
 * Accidental duplicate: the same customer already has a non-final booking with the SAME driver
 * whose time overlaps this one. A driver cannot serve two overlapping trips.
 */
export function findDuplicateRequest(
  candidate: Pick<Booking, 'customerId' | 'driverId'> & Partial<Booking>,
  customerBookings: Booking[]
): Booking | undefined {
  const interval = bookingToInterval(candidate);
  return customerBookings.find(
    (other) =>
      other.customerId === candidate.customerId &&
      other.driverId === candidate.driverId &&
      !isFinalStatus(other.status) &&
      hasIntervalOverlap(interval, bookingToInterval(other))
  );
}

/** Error codes after which the write may or may not have reached the server. */
const UNCERTAIN_WRITE_CODES = [
  'write_timeout',
  'unavailable',
  'firestore/unavailable',
  'deadline-exceeded',
  'firestore/deadline-exceeded',
];

export function isUncertainWriteError(error: unknown): boolean {
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  return UNCERTAIN_WRITE_CODES.includes(code);
}

/** Translation key for an error thrown while sending a booking request. */
export function bookingSubmitErrorKey(error: unknown): string {
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  switch (code) {
    case 'duplicate_request':
      return 'duplicateRequestMessage';
    case 'replacement_limit_reached':
      return 'replacementLimitReachedMessage';
    case 'outstation_unlock_required':
      return 'ogDriverLocked';
    case 'booking_not_saved':
      return 'bookingNotSavedMessage';
    case 'booking_outcome_unknown':
      return 'bookingOutcomeUnknownMessage';
    case 'loyalty_changed':
      return 'loyaltyChangedMessage';
    case 'fleet_vehicle_busy':
      return 'fdCarBusyMessage';
    case 'rate_card_changed':
      return 'rateCardChangedMessage';
    case 'rate_card_unavailable':
      return 'rateCardUnavailableMessage';
    case 'schedule_conflict':
      return 'scheduleConflictMessage';
    case 'unauthenticated':
    case 'customer_mismatch':
      return 'authRequiredMessage';
    case 'missing_driver':
    case 'invalid_driver':
    case 'missing_date':
    case 'missing_pickup':
      return 'bookingDetailsIncomplete';
    case 'permission-denied':
    case 'firestore/permission-denied':
      return 'bookingPermissionDenied';
    default:
      return 'bookingFailedMessage';
  }
}
