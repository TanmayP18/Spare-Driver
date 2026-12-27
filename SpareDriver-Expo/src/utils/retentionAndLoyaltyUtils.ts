/** Customer retention: loyalty fee waiver, rebook shortcut, priority backup (V2.5 Spec 7, #24). */
import type { Booking, PrivateTripDetails, TripLocation } from '../types';
import { isBookingDatePassed } from './bookingLifecycleUtils';
import { manualLocation } from './locationUtils';
import { formatIsoToDisplay } from './scheduleUtils';
import { getTodayIST, normalizeBookingDateToIso } from './tripDateGateUtils';

/** Every 5th in-app trip has no platform fee. */
export const LOYALTY_FEE_WAIVER_INTERVAL = 5;
export const LOYAL_RIDER_MIN_COMPLETED_TRIPS = 5;
/** Must match validNewBooking() in firestore.rules. */
export const LOYALTY_WAIVER_REASON = 'fifth_trip_milestone';

export interface CustomerLoyalty {
  completedTripsCount: number;
  /** Position of the booking being made now, counted from 1. */
  nextTripNumber: number;
  isNextTripFeeWaived: boolean;
  /** Trips still to complete before a booking becomes fee-free; 0 when this one already is. */
  tripsUntilNextWaiver: number;
  /** The 5th, 10th, 15th... trip this customer is working towards. */
  milestoneTripNumber: number;
  isLoyalRider: boolean;
}

export function evaluateCustomerLoyalty(completedTripsCount?: number | null): CustomerLoyalty {
  const completed = Math.max(0, Math.floor(Number(completedTripsCount) || 0));
  const nextTripNumber = completed + 1;
  const isNextTripFeeWaived = nextTripNumber % LOYALTY_FEE_WAIVER_INTERVAL === 0;
  const tripsUntilNextWaiver = LOYALTY_FEE_WAIVER_INTERVAL - 1 - (completed % LOYALTY_FEE_WAIVER_INTERVAL);
  return {
    completedTripsCount: completed,
    nextTripNumber,
    isNextTripFeeWaived,
    tripsUntilNextWaiver,
    milestoneTripNumber: nextTripNumber + tripsUntilNextWaiver,
    isLoyalRider: completed >= LOYAL_RIDER_MIN_COMPLETED_TRIPS,
  };
}

// --- Rebook My Driver --------------------------------------------------------------------

export interface RebookCandidate {
  driverId: string;
  /** The customer's latest completed trip with this driver. */
  lastBooking: Partial<Booking>;
  isPreferred: boolean;
  tripsTogether: number;
}

const completedAtMs = (b: Partial<Booking>): number =>
  Date.parse(b.completedAt || b.updatedAt || b.endDate || b.date || '') || 0;

/**
 * The past driver to offer first: the latest one the customer saved as preferred, otherwise the
 * latest one overall. Drivers in `avoidedDriverIds` are left out without any hint to the customer.
 */
export function selectRebookCandidate(
  completedBookings: Partial<Booking>[],
  preferredDriverIds: Iterable<string> = [],
  avoidedDriverIds: Iterable<string> = []
): RebookCandidate | null {
  const preferred = new Set(preferredDriverIds);
  const avoided = new Set(avoidedDriverIds);
  const eligible = (completedBookings || [])
    .filter(
      (b) => b?.status === 'completed' && !!b.driverId && b.driverId !== b.customerId && !avoided.has(b.driverId)
    )
    .sort((a, b) => completedAtMs(b) - completedAtMs(a));
  const lastBooking = eligible.find((b) => preferred.has(b.driverId!)) ?? eligible[0];
  if (!lastBooking) return null;
  const driverId = lastBooking.driverId!;
  return {
    driverId,
    lastBooking,
    isPreferred: preferred.has(driverId),
    tripsTogether: eligible.filter((b) => b.driverId === driverId).length,
  };
}

export interface QuickRebookDate {
  key: 'tomorrow' | 'saturday';
  /** Local calendar date, YYYY-MM-DD. */
  iso: string;
}

const toLocalIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Tomorrow and the coming Saturday; only tomorrow when both are the same day. */
export function getQuickRebookDates(now: Date = new Date()): QuickRebookDate[] {
  const plusDays = (days: number) => toLocalIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  const daysToSaturday = (6 - now.getDay() + 7) % 7 || 7;
  const dates: QuickRebookDate[] = [{ key: 'tomorrow', iso: plusDays(1) }];
  if (daysToSaturday > 1) dates.push({ key: 'saturday', iso: plusDays(daysToSaturday) });
  return dates;
}

// --- Priority Backup Driver Assist -------------------------------------------------------

/** True when the driver, not the customer, cancelled this booking. */
export function isEligibleForPriorityBackupAssist(
  booking: { status?: string; cancelledBy?: string } | null | undefined
): boolean {
  if (!booking) return false;
  return (
    booking.status === 'cancelled_by_driver' || (booking.status === 'cancelled' && booking.cancelledBy === 'driver')
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Keeps a repeated or replacement request on the same company car. Empty for Car Owner bookings. */
export const pickFleetBookingFields = (
  booking: Partial<Booking>
): Partial<Pick<Booking, 'isTravelCompanyBooking' | 'companyName' | 'fleetVehicleId'>> =>
  booking.isTravelCompanyBooking
    ? {
        isTravelCompanyBooking: true,
        companyName: booking.companyName,
        fleetVehicleId: booking.fleetVehicleId,
      }
    : {};

/**
 * Search params that repeat an existing booking on AvailableDrivers, so nothing is typed again.
 * Returns null once the trip dates are over. If the trip has already begun, it starts today.
 */
export function buildSearchParamsFromBooking(
  booking: Partial<Booking>,
  privateTrip?: PrivateTripDetails | null,
  now: Date = new Date()
) {
  if (isBookingDatePassed(booking as Booking, now)) return null;
  const today = getTodayIST(now);
  const originalStart = normalizeBookingDateToIso(booking.startDate) ?? normalizeBookingDateToIso(booking.date) ?? today;
  const rawEnd = normalizeBookingDateToIso(booking.endDate);
  const endIso = rawEnd && rawEnd >= originalStart ? rawEnd : originalStart;
  const startIso = originalStart < today && endIso >= today ? today : originalStart;
  const countDays = (from: string) => Math.round((Date.parse(endIso) - Date.parse(from)) / DAY_MS) + 1;
  const daysCount = countDays(startIso);
  const hours = Number(booking.durationHours) || (booking.daysCount || 1) * 8;
  const durationHours =
    startIso === originalStart ? hours : Math.max(1, Math.round((hours * daysCount) / countDays(originalStart)));

  const area = (label?: string, address?: string): TripLocation | undefined =>
    label || address ? manualLocation((label || address)!, address || label) : undefined;
  const pickup = privateTrip?.pickup ?? area(booking.pickupArea, booking.pickupLocation);
  const destinationPlace = privateTrip?.destination ?? area(booking.destinationArea, booking.destination);
  const start = formatIsoToDisplay(startIso);

  return {
    date: start,
    startDate: start,
    endDate: formatIsoToDisplay(endIso),
    isMultiDay: daysCount > 1,
    daysCount,
    time: booking.startTime,
    estimatedReturnTime: booking.estimatedReturnTime,
    duration: String(durationHours),
    tripType: booking.tripType || ('local' as const),
    tripDirection: booking.tripDirection || ('round_trip' as const),
    vehicleType: booking.vehicleType || ('sedan' as const),
    transmission: booking.transmission || ('manual' as const),
    carModel: booking.carModel,
    carRegistrationNumber: booking.carRegistrationNumber,
    distanceKm: booking.distanceKm,
    foodArrangement:
      booking.foodArrangement === 'provided_by_customer' ? ('provided_by_customer' as const) : ('allowance' as const),
    haltAgreement: booking.haltAgreement,
    accommodation: booking.accommodation,
    additionalRequirements: booking.additionalRequirements,
    location: pickup?.address,
    pickup,
    destination: destinationPlace?.address,
    destinationPlace,
    stops: privateTrip?.stops ?? booking.stops ?? (booking.stopAreas || []).map((a) => manualLocation(a)),
    bookingMode: booking.bookingMode || ('self' as const),
    guardianDetails: booking.guardianDetails,
    carDropDetails: booking.carDropDetails,
    ...pickFleetBookingFields(booking),
  };
}

/**
 * Search params for a priority backup driver. The new request stays linked to the cancelled
 * booking, so a deposit already paid carries over. After `maxAttempts` linked requests it becomes
 * a normal request with the same trip details.
 */
export function buildPriorityBackupSearchParams(
  booking: Partial<Booking>,
  privateTrip: PrivateTripDetails | null | undefined,
  maxAttempts: number,
  now: Date = new Date()
) {
  const base = isEligibleForPriorityBackupAssist(booking)
    ? buildSearchParamsFromBooking(booking, privateTrip, now)
    : null;
  if (!base) return null;
  const attempts = booking.replacementAttemptCount || 0;
  return {
    ...base,
    excludedDriverIds: booking.driverId ? [booking.driverId] : [],
    ...(attempts < maxAttempts
      ? {
          isReplacement: true,
          originalBookingId: booking.id,
          replacementAttemptCount: attempts + 1,
          ...(booking.creditCarryoverEligible ? { carriedOverFromBookingId: booking.id } : {}),
        }
      : {}),
  };
}
