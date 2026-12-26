/**
 * Pure, date-aware booking lifecycle helpers.
 *
 * A booking whose trip date has passed but which never started (still
 * requested / negotiating / awaiting payment / accepted) is "expired": it no
 * longer belongs in Active lists and must not offer Accept/Reject/Start
 * actions. A trip that is still `in_progress` after its date is "overdue" and
 * stays Active (it must be completed or cancelled explicitly).
 *
 * All comparisons are done on LOCAL calendar days, so a booking for today is
 * never considered passed, and `YYYY-MM-DD` strings never shift a day because
 * of UTC parsing.
 */

export interface BookingDateLike {
  status?: string;
  /** Legacy single-day field. */
  date?: string;
  startDate?: string;
  endDate?: string;
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/** Statuses that mean the trip has not started yet. */
export const PRE_TRIP_STATUSES: readonly string[] = [
  'pending',
  'requested',
  'negotiating',
  'awaiting_payment',
  'awaiting_confirmation_payment',
  'accepted',
  'confirmed',
];

/** Statuses that are live work (before date-based expiry is applied). */
export const ACTIVE_STATUSES: readonly string[] = [...PRE_TRIP_STATUSES, 'in_progress'];

/** Terminal statuses. */
export const TERMINAL_STATUSES: readonly string[] = [
  'completed',
  'cancelled',
  'cancelled_by_customer',
  'cancelled_by_driver',
  'rejected',
];

const buildLocalDate = (y: number, m: number, d: number): Date | null => {
  const dt = new Date(y, m, d);
  // Reject overflow such as 2026-02-31.
  if (dt.getFullYear() !== y || dt.getMonth() !== m || dt.getDate() !== d) return null;
  return dt;
};

/**
 * Parses `YYYY-MM-DD`, an ISO timestamp (`YYYY-MM-DDTHH:mm...`) or
 * `DD MMM YYYY` into a Date at LOCAL midnight. The calendar day written in
 * the string is kept as-is (no UTC conversion), so there is no off-by-one.
 */
export function parseBookingCalendarDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const s = dateStr.trim();

  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  if (iso) {
    return buildLocalDate(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
  }

  const dmy = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,})[\s-,]+(\d{4})$/);
  if (dmy) {
    const month = MONTHS[dmy[2].slice(0, 3).toLowerCase()];
    if (month === undefined) return null;
    return buildLocalDate(parseInt(dmy[3], 10), month, parseInt(dmy[1], 10));
  }

  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    return buildLocalDate(parseInt(slash[3], 10), parseInt(slash[2], 10) - 1, parseInt(slash[1], 10));
  }

  return null;
}

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const todayIsoIST = (now: Date): string => {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const toIsoDate = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * The last calendar day of the booking: `endDate` when it is valid and not
 * before the start date, otherwise the start date (`startDate`, then `date`).
 */
export function getBookingEffectiveEndDate(b: BookingDateLike): Date | null {
  const start = parseBookingCalendarDate(b.startDate) ?? parseBookingCalendarDate(b.date);
  const end = parseBookingCalendarDate(b.endDate);
  if (end && (!start || end.getTime() >= start.getTime())) return end;
  return start;
}

/** True only if the booking's effective last day is strictly before today (IST). */
export function isBookingDatePassed(b: BookingDateLike, now: Date = new Date()): boolean {
  const end = getBookingEffectiveEndDate(b);
  if (!end) return false;
  return toIsoDate(end) < todayIsoIST(now);
}

export interface CustomerTripStats {
  total: number;
  completed: number;
  cancelled: number;
}

/** Live trip counters for a customer's profile, from their booking records. */
export function summarizeCustomerTrips(bookings: { status?: string }[]): CustomerTripStats {
  return {
    total: bookings.length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled_by_customer' || b.status === 'cancelled_by_driver').length,
  };
}

/** Date passed while the trip never started. */
export function isBookingExpired(b: BookingDateLike, now: Date = new Date()): boolean {
  return !!b.status && PRE_TRIP_STATUSES.includes(b.status) && isBookingDatePassed(b, now);
}

/** A started trip still running after its scheduled last day. */
export function isBookingOverdueInProgress(b: BookingDateLike, now: Date = new Date()): boolean {
  return b.status === 'in_progress' && isBookingDatePassed(b, now);
}

/** Live work: an active status that has not expired. `in_progress` always stays active. */
export function isActiveBooking(b: BookingDateLike, now: Date = new Date()): boolean {
  return !!b.status && ACTIVE_STATUSES.includes(b.status) && !isBookingExpired(b, now);
}

/** History: terminal status, or expired. */
export function isPastBooking(b: BookingDateLike, now: Date = new Date()): boolean {
  return (!!b.status && TERMINAL_STATUSES.includes(b.status)) || isBookingExpired(b, now);
}
