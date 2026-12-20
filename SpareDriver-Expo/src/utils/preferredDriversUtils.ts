import { Booking, DriverSummary, ScheduleBlock } from '../types';
import { normalizeBookingDateToIso } from './tripDateGateUtils';

export const PRIORITY_REQUEST_WINDOW_MS = 15 * 60 * 1000; // 15-minute response window
export const MAX_PREFERRED_DRIVERS = 25;

export type PreferredDriverAvailability = 'available' | 'busy' | 'unavailable';

export function resolvePreferredDriverAvailability(params: {
  driver: Partial<DriverSummary> | null | undefined;
  activeInProgressDriverIds?: Set<string>;
  driverBlocks?: ScheduleBlock[];
  tripDateIso?: string | null;
}): PreferredDriverAvailability {
  const { driver, activeInProgressDriverIds, driverBlocks, tripDateIso } = params;
  if (!driver) return 'unavailable';
  if (driver.status === 'suspended' || driver.verificationStatus === 'suspended') {
    return 'unavailable';
  }
  if (driver.isAvailable === false) {
    return 'unavailable';
  }
  if (driver.id && activeInProgressDriverIds?.has(driver.id)) {
    return 'busy';
  }
  if (tripDateIso && Array.isArray(driverBlocks) && driverBlocks.length > 0) {
    const targetIso = normalizeBookingDateToIso(tripDateIso);
    if (targetIso) {
      const hasBlock = driverBlocks.some((blk) => {
        const bStart = normalizeBookingDateToIso(blk.startDate) ?? normalizeBookingDateToIso(blk.date);
        const rawEnd = normalizeBookingDateToIso(blk.endDate);
        if (!bStart) return false;
        const bEnd = rawEnd && rawEnd >= bStart ? rawEnd : bStart;
        return bStart <= targetIso && bEnd >= targetIso;
      });
      if (hasBlock) return 'busy';
    }
  }
  return 'available';
}

/**
 * Silently omits any driver in `avoidedDriverIds` with zero toast, badge, or explanation.
 */
export function filterVisibleDriversExcludingAvoided<T extends { id: string }>(
  drivers: T[],
  avoidedDriverIds?: Set<string> | string[] | null
): T[] {
  if (!Array.isArray(drivers)) return [];
  if (!avoidedDriverIds) return drivers;
  const set = avoidedDriverIds instanceof Set ? avoidedDriverIds : new Set(avoidedDriverIds);
  if (set.size === 0) return drivers;
  return drivers.filter((d) => !set.has(d.id));
}

export interface PriorityRequestState {
  isPriority: boolean;
  isExpired: boolean;
  isDeclinedOrRejected: boolean;
  remainingMinutes: number;
  shouldShowFallback: boolean;
}

export function getPriorityRequestState(
  booking: Partial<Booking> | null | undefined,
  now: Date = new Date()
): PriorityRequestState {
  if (!booking || !booking.isPriorityPreferredRequest) {
    return {
      isPriority: false,
      isExpired: false,
      isDeclinedOrRejected: false,
      remainingMinutes: 0,
      shouldShowFallback: false,
    };
  }

  const isDeclinedOrRejected =
    booking.status === 'rejected' || booking.status === 'cancelled_by_driver';
  const isWaiting = booking.status === 'requested' || booking.status === 'negotiating';

  let isExpired = false;
  let remainingMinutes = 0;
  if (booking.priorityRequestExpiresAt) {
    const expMs = Date.parse(booking.priorityRequestExpiresAt);
    if (!Number.isNaN(expMs)) {
      const diff = expMs - now.getTime();
      if (diff <= 0) {
        isExpired = true;
        remainingMinutes = 0;
      } else {
        remainingMinutes = Math.max(1, Math.ceil(diff / 60000));
      }
    }
  }

  return {
    isPriority: true,
    isExpired: isWaiting && isExpired,
    isDeclinedOrRejected,
    remainingMinutes: isWaiting ? remainingMinutes : 0,
    shouldShowFallback: isDeclinedOrRejected || (isWaiting && isExpired),
  };
}
