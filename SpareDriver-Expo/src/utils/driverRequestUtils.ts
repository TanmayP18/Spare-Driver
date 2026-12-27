import { Booking, DriverSummary } from '../types';
import { isActiveBooking, isBookingExpired } from './bookingLifecycleUtils';
import { canDriverAcceptBookingMode } from './bookingModeUtils';
import { isOutstationBookingType } from './outstationGateUtils';
import { sortBookingsAscending } from './scheduleUtils';

export interface DriverRequestAccess {
  /** Null when the profile could not be read; Car Drop requests are then kept. */
  driver: DriverSummary | null | undefined;
  avoidedCustomerIds: ReadonlySet<string>;
  outstationUnlocked: boolean;
}

/**
 * Requests this driver may see. Avoided customers, Car Drop requests the driver is not verified
 * for, and Outstation requests before the driver unlocks them are silently left out.
 */
export const filterVisibleRequests = (requests: Booking[], access: DriverRequestAccess): Booking[] =>
  requests.filter(
    (r) =>
      !access.avoidedCustomerIds.has(r.customerId) &&
      (r.bookingMode !== 'car_drop' || !access.driver || canDriverAcceptBookingMode(access.driver, 'car_drop')) &&
      (!isOutstationBookingType(r.tripType) || access.outstationUnlocked),
  );

/** Requests that still need an answer, before the visibility rules above. */
export const isPendingRequest = (b: Booking, now: Date = new Date()): boolean =>
  (b.status === 'requested' || b.status === 'negotiating') && !isBookingExpired(b, now);

/** The trip to show first: one already running, then the next confirmed one, then one awaiting its deposit. */
export const pickCurrentTrip = (bookings: Booking[], now: Date = new Date()): Booking | null => {
  const active = sortBookingsAscending(bookings.filter((b) => isActiveBooking(b, now)));
  for (const status of ['in_progress', 'accepted', 'awaiting_confirmation_payment']) {
    const found = active.find((b) => b.status === status);
    if (found) return found;
  }
  return null;
};
