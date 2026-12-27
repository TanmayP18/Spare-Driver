import { Booking, ScheduleBlock, TripExtensionRequest } from '../types';
import { getVehicleMultiplier, resolveBookingDepositBreakdown, resolveDailyRateTier } from './pricingUtils';
import { FOOD_ALLOWANCE_PER_DAY, getAdminMinRates } from './rateCardUtils';
import { formatIsoToDisplay } from './scheduleUtils';
import {
  addDaysToIsoDate,
  diffCalendarDaysIso,
  normalizeBookingDateToIso,
} from './tripDateGateUtils';

export const MAX_EXTENSION_BONUS_AMOUNT = 50000;
export const MAX_EXTENSION_DAYS = 30;

export type ExtensionQuoteErrorCode =
  | 'ineligible_status'
  | 'extension_already_pending'
  | 'invalid_date'
  | 'date_not_later'
  | 'too_many_days'
  | 'invalid_bonus'
  | 'bonus_too_high';

export interface TripExtensionQuote {
  currentStartDate: string;
  currentEndDate: string;
  newEndDate: string;
  addedDays: number;
  currentTotalDays: number;
  newTotalDays: number;
  dailyRateUsed: number;
  foodAllowancePerDayUsed: number;
  foodAllowanceAdded: number;
  suggestedExtraAmount: number;
  extraBonusAmount: number;
  proposedExtraAmount: number;
  currentTotalAmount: number;
  proposedTotalAmount: number;
  depositTotal: number;
  driverDepositAdvance: number;
  platformFee: number;
  newBalanceDue: number;
}

export type ExtensionQuoteResult =
  | { ok: true; quote: TripExtensionQuote }
  | { ok: false; error: ExtensionQuoteErrorCode };

export function canRequestTripExtension(
  booking: Pick<Booking, 'status' | 'pendingExtension'> | null | undefined
): boolean {
  if (!booking) return false;
  if (booking.status !== 'accepted' && booking.status !== 'in_progress') return false;
  if (booking.pendingExtension?.status === 'pending') return false;
  return true;
}

export function resolveBookingStartEndIso(
  booking: Pick<Booking, 'startDate' | 'endDate' | 'date'>
): { startIso: string | null; endIso: string | null } {
  const startIso =
    normalizeBookingDateToIso(booking.startDate) ??
    normalizeBookingDateToIso(booking.date);
  if (!startIso) return { startIso: null, endIso: null };
  const rawEnd = normalizeBookingDateToIso(booking.endDate);
  const endIso = rawEnd && rawEnd >= startIso ? rawEnd : startIso;
  return { startIso, endIso };
}

/** The day of a trip, or its first and last day when it runs longer. */
export function formatBookingDates(booking: Pick<Booking, 'startDate' | 'endDate' | 'date'>): string {
  const { startIso, endIso } = resolveBookingStartEndIso(booking);
  if (!startIso || !endIso) return booking.date ? formatIsoToDisplay(booking.date) : '';
  return endIso > startIso
    ? `${formatIsoToDisplay(startIso)} - ${formatIsoToDisplay(endIso)}`
    : formatIsoToDisplay(startIso);
}

function parseBonusInteger(raw: unknown): { ok: true; value: number } | { ok: false; error: ExtensionQuoteErrorCode } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: 0 };
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw) || !Number.isFinite(raw) || raw < 0) {
      return { ok: false, error: 'invalid_bonus' };
    }
    if (raw > MAX_EXTENSION_BONUS_AMOUNT) {
      return { ok: false, error: 'bonus_too_high' };
    }
    return { ok: true, value: raw };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return { ok: true, value: 0 };
    if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'invalid_bonus' };
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed < 0) return { ok: false, error: 'invalid_bonus' };
    if (parsed > MAX_EXTENSION_BONUS_AMOUNT) return { ok: false, error: 'bonus_too_high' };
    return { ok: true, value: parsed };
  }
  return { ok: false, error: 'invalid_bonus' };
}

/**
 * Pure calculator for mutual trip extensions.
 * Strictly reads daily rates & food allowance from `booking.rateCardSnapshot`
 * (never live driver rates, and ZERO ₹3/km extra distance surcharge).
 * The deposit already stored on the booking never changes; only the driver advance is deducted.
 */
export function calculateTripExtensionQuote(
  booking: Booking,
  newEndDateRaw: string,
  extraBonusRaw: unknown = 0,
  options?: { ignorePendingCheck?: boolean }
): ExtensionQuoteResult {
  if (booking?.status !== 'accepted' && booking?.status !== 'in_progress') {
    return { ok: false, error: 'ineligible_status' };
  }
  if (!options?.ignorePendingCheck && booking.pendingExtension?.status === 'pending') {
    return { ok: false, error: 'extension_already_pending' };
  }

  const { startIso, endIso } = resolveBookingStartEndIso(booking);
  const newEndIso = normalizeBookingDateToIso(newEndDateRaw);
  if (!startIso || !endIso || !newEndIso) {
    return { ok: false, error: 'invalid_date' };
  }

  const addedDays = diffCalendarDaysIso(endIso, newEndIso);
  if (addedDays <= 0) {
    return { ok: false, error: 'date_not_later' };
  }
  if (addedDays > MAX_EXTENSION_DAYS) {
    return { ok: false, error: 'too_many_days' };
  }

  const bonusParsed = parseBonusInteger(extraBonusRaw);
  if (!bonusParsed.ok) {
    return { ok: false, error: bonusParsed.error };
  }

  const currentTotalDays = Math.max(1, diffCalendarDaysIso(startIso, endIso) + 1);
  const newTotalDays = currentTotalDays + addedDays;

  const snap = booking.rateCardSnapshot;
  // Extending always makes the trip multi-day, so the one-day local rate never applies here.
  const rates = getAdminMinRates(snap);
  // Added days carry the same vehicle class multiplier as the days already booked.
  const dailyRateUsed = Math.round(
    rates[resolveDailyRateTier(booking.tripType, newTotalDays)] * getVehicleMultiplier(booking.vehicleType, snap)
  );

  const hasFoodAllowance =
    booking.foodArrangement !== 'provided_by_customer' &&
    (booking.foodArrangement === 'allowance' || (booking.foodAllowanceAmount ?? 0) > 0);
  const foodAllowancePerDayUsed = hasFoodAllowance
    ? Math.round(snap?.foodAllowancePerDay ?? FOOD_ALLOWANCE_PER_DAY)
    : 0;
  const foodAllowanceAdded = foodAllowancePerDayUsed * addedDays;

  const suggestedExtraAmount = dailyRateUsed * addedDays + foodAllowanceAdded;
  const extraBonusAmount = bonusParsed.value;
  const proposedExtraAmount = suggestedExtraAmount + extraBonusAmount;

  const currentTotalAmount = Math.round(
    booking.agreedPrice ?? booking.estimatedRate ?? booking.indicativePrice ?? 0
  );
  const proposedTotalAmount = currentTotalAmount + proposedExtraAmount;

  // Extensions add no new deposit; legacy bookings keep their stored ₹190 advance.
  const depositPaid =
    booking.escrowStatus === 'held' || (booking.confirmationDepositAmount ?? 0) > 0;
  const depositBreakdown = resolveBookingDepositBreakdown(booking);
  const depositTotal = depositPaid ? depositBreakdown.totalDeposit : 0;
  const driverDepositAdvance = depositPaid ? depositBreakdown.driverSettlementAdvance : 0;
  const platformFee = depositPaid ? depositBreakdown.platformFee : 0;
  const newBalanceDue = Math.max(0, proposedTotalAmount - driverDepositAdvance);

  return {
    ok: true,
    quote: {
      currentStartDate: startIso,
      currentEndDate: endIso,
      newEndDate: newEndIso,
      addedDays,
      currentTotalDays,
      newTotalDays,
      dailyRateUsed,
      foodAllowancePerDayUsed,
      foodAllowanceAdded,
      suggestedExtraAmount,
      extraBonusAmount,
      proposedExtraAmount,
      currentTotalAmount,
      proposedTotalAmount,
      depositTotal,
      driverDepositAdvance,
      platformFee,
      newBalanceDue,
    },
  };
}

/**
 * Checks whether any OTHER block in `existingBlocks` overlaps the newly added
 * extension dates `(currentEndDate + 1 .. newEndDate)`.
 * Ignores blocks belonging to `bookingId` itself.
 */
export function hasDriverDateConflict(
  existingBlocks: ScheduleBlock[],
  bookingId: string,
  currentEndDateRaw: string,
  newEndDateRaw: string
): { conflict: boolean; conflictingBlocks: ScheduleBlock[] } {
  const currentEndIso = normalizeBookingDateToIso(currentEndDateRaw);
  const newEndIso = normalizeBookingDateToIso(newEndDateRaw);
  if (!currentEndIso || !newEndIso || newEndIso <= currentEndIso) {
    return { conflict: false, conflictingBlocks: [] };
  }

  const extStart = addDaysToIsoDate(currentEndIso, 1);
  const extEnd = newEndIso;

  const conflictingBlocks = existingBlocks.filter((block) => {
    if (block.bookingId && block.bookingId === bookingId) return false;
    const bStart =
      normalizeBookingDateToIso(block.startDate) ??
      normalizeBookingDateToIso(block.date);
    const rawBEnd = normalizeBookingDateToIso(block.endDate);
    if (!bStart) return false;
    const bEnd = rawBEnd && rawBEnd >= bStart ? rawBEnd : bStart;
    return bStart <= extEnd && bEnd >= extStart;
  });

  return {
    conflict: conflictingBlocks.length > 0,
    conflictingBlocks,
  };
}

/** Builds a clean `TripExtensionRequest` payload ready for Firestore. */
export function buildTripExtensionRequest(
  quote: TripExtensionQuote,
  requestedAt: string,
  note?: string
): TripExtensionRequest {
  const cleanNote = note?.trim();
  return {
    newEndDate: quote.newEndDate,
    addedDays: quote.addedDays,
    newTotalDays: quote.newTotalDays,
    dailyRateUsed: quote.dailyRateUsed,
    foodAllowanceAdded: quote.foodAllowanceAdded,
    suggestedExtraAmount: quote.suggestedExtraAmount,
    extraBonusAmount: quote.extraBonusAmount,
    proposedExtraAmount: quote.proposedExtraAmount,
    proposedTotalAmount: quote.proposedTotalAmount,
    newBalanceDue: quote.newBalanceDue,
    ...(cleanNote ? { note: cleanNote.slice(0, 240) } : {}),
    requestedBy: 'customer',
    requestedAt,
    status: 'pending',
  };
}

export interface EffectiveBookingPricing {
  baseTotal: number;
  extensionExtraTotal: number;
  extensionAddedDays: number;
  effectiveTotal: number;
  depositTotal: number;
  driverDepositAdvance: number;
  platformFee: number;
  remainingDirectBalance: number;
  isAgreed: boolean;
  hasExtensions: boolean;
}

/**
 * Single source of truth for displaying a booking's effective fare, approved
 * extension total, the booking's stored deposit split (standard ₹210 = ₹200 adv + ₹10 fee),
 * and remaining direct balance payable to the driver across ALL Customer & Driver screens.
 */
export function getEffectiveBookingPricing(
  booking: Partial<Booking> | null | undefined
): EffectiveBookingPricing {
  if (!booking) {
    return {
      baseTotal: 0,
      extensionExtraTotal: 0,
      extensionAddedDays: 0,
      effectiveTotal: 0,
      depositTotal: 0,
      driverDepositAdvance: 0,
      platformFee: 0,
      remainingDirectBalance: 0,
      isAgreed: false,
      hasExtensions: false,
    };
  }

  const history = Array.isArray(booking.extensionHistory) ? booking.extensionHistory : [];
  const extensionExtraTotal = history.reduce(
    (sum, h) => sum + (Number.isFinite(h?.addedAmount) ? Math.max(0, Math.round(h.addedAmount)) : 0),
    0
  );
  const extensionAddedDays = history.reduce(
    (sum, h) => sum + (Number.isFinite(h?.addedDays) ? Math.max(0, Math.round(h.addedDays)) : 0),
    0
  );
  const hasExtensions = history.length > 0 && extensionExtraTotal > 0;

  const isAgreed = booking.agreedPrice !== undefined && booking.agreedPrice !== null;
  const rawAgreed = isAgreed ? Math.round(booking.agreedPrice as number) : 0;
  const rawEst = Math.round(booking.estimatedRate || booking.indicativePrice || 0);
  const latestHistoryTotal =
    history.length > 0 && Number.isFinite(history[history.length - 1]?.newTotalAmount)
      ? Math.round(history[history.length - 1].newTotalAmount)
      : 0;
  const firstHistoryBase =
    history.length > 0 && Number.isFinite(history[0]?.previousTotalAmount)
      ? Math.round(history[0].previousTotalAmount)
      : 0;

  const effectiveTotal = Math.max(rawAgreed, latestHistoryTotal, hasExtensions ? firstHistoryBase + extensionExtraTotal : 0) || rawEst;
  const baseTotal = hasExtensions
    ? firstHistoryBase || Math.max(0, effectiveTotal - extensionExtraTotal)
    : effectiveTotal;

  const depositPaid =
    booking.escrowStatus === 'held' ||
    booking.escrowStatus === 'released_to_driver' ||
    booking.escrowStatus === 'forfeited_to_driver' ||
    (booking.confirmationDepositAmount ?? 0) > 0;
  const depositBreakdown = resolveBookingDepositBreakdown(booking);
  const depositTotal = depositPaid ? depositBreakdown.totalDeposit : 0;
  const driverDepositAdvance = depositPaid ? depositBreakdown.driverSettlementAdvance : 0;
  const platformFee = depositPaid ? depositBreakdown.platformFee : 0;

  const remainingDirectBalance = Math.max(0, effectiveTotal - driverDepositAdvance);

  return {
    baseTotal,
    extensionExtraTotal,
    extensionAddedDays,
    effectiveTotal,
    depositTotal,
    driverDepositAdvance,
    platformFee,
    remainingDirectBalance,
    isAgreed: isAgreed || hasExtensions,
    hasExtensions,
  };
}
