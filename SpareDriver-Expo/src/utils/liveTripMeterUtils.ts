import { Booking, FinalSettlementSnapshot } from '../types';
import { FOOD_ALLOWANCE_PER_DAY } from './rateCardUtils';
import { getEffectiveBookingPricing } from './tripExtensionUtils';

export const STANDARD_DAILY_DUTY_MINUTES = 480; // 8 hours
export const OVERTIME_GRACE_MINUTES = 15;       // 15-min grace buffer
export const OVERTIME_RATE_PER_HOUR = 100;      // ₹100/hr flat
export const NIGHT_CHARGE = 0;                  // Always ₹0 in V2
export const EXTRA_KM_CHARGE = 0;               // ZERO ₹3/km extra distance surcharge (V2 Rule 4)

export interface LiveTripMeterSnapshot {
  startedAt: string | null;
  elapsedMinutes: number;
  dutyThresholdMinutes: number;
  graceMinutes: number;
  daysCount: number;
  overtimeHours: number;
  overtimeAmount: number;
  baseTripTotal: number;
  baseWageExcludingFood: number;
  extensionExtraTotal: number;
  extensionAddedDays: number;
  foodAllowanceAmount: number;
  mealsProvidedByCustomer: boolean;
  nightCharges: number;
  extraKmCharge: number;
  grossTotal: number;
  depositTotal: number;
  driverDepositAdvance: number;
  platformFeePaid: number;
  balancePayableToDriver: number;
  startOdometerKm: number | null;
  endOdometerKm: number | null;
  totalDistanceDrivenKm: number | null;
}

export function resolveTripStartedAt(booking: Partial<Booking> | null | undefined): string | null {
  if (!booking) return null;
  if (typeof booking.tripStartedAt === 'string' && booking.tripStartedAt.trim()) {
    return booking.tripStartedAt;
  }
  if (
    typeof booking.startConfirmation?.confirmedAt === 'string' &&
    booking.startConfirmation.confirmedAt.trim()
  ) {
    return booking.startConfirmation.confirmedAt;
  }
  return null;
}

export function resolveStartOdometerKm(booking: Partial<Booking> | null | undefined): number | null {
  if (!booking) return null;
  const candidates = [
    booking.startOdometerKm,
    booking.preTripHandover?.startOdometerKm,
    booking.postTripHandover?.startOdometerKm,
  ];
  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return Math.round(val);
    }
  }
  return null;
}

export function formatElapsedDuration(totalMinutes: number): string {
  const safe = Number.isFinite(totalMinutes) ? Math.max(0, Math.floor(totalMinutes)) : 0;
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

/**
 * Computes the Live Shared Trip Meter & settlement figures identically for both
 * Customer and Driver screens.
 *
 * Anti-double-counting guarantee:
 * `getEffectiveBookingPricing(booking).effectiveTotal` already includes base fare,
 * original food allowance, and approved extension extras. This helper separates food
 * out for transparent display (`baseWageExcludingFood + foodAllowanceAmount + extensionWagePortion = effectiveTotal`)
 * without ever adding food twice.
 *
 * Overtime guarantee (multi-day overnight safe):
 * - 1-day: threshold = 480m (8h), grace = 15m -> ₹0 up to 8h15m, ₹100 at 8h16m, ₹200 at 9h16m.
 * - Duty hours booked beyond 8h are already inside the agreed fare (`booking.overtimeHours`), so they
 *   raise the threshold instead of being billed again: a 12h booking starts overtime after 12h 15m.
 * - N-day: threshold = (N - 1) * 1440 + 480 (e.g., 2-day = 32h), so overnight hours never inflate overtime.
 */
export function calculateLiveTripMeter(
  booking: Partial<Booking> | null | undefined,
  now: Date = new Date(),
  overrideEndOdometerKm?: number | null
): LiveTripMeterSnapshot {
  const pricing = getEffectiveBookingPricing(booking);
  const daysCount = Math.max(1, Math.round(booking?.daysCount || 1));
  const snapDutyHours = booking?.rateCardSnapshot?.standardDutyHours;
  const dailyDutyMinutes =
    typeof snapDutyHours === 'number' && Number.isFinite(snapDutyHours) && snapDutyHours > 0
      ? Math.round(snapDutyHours * 60)
      : STANDARD_DAILY_DUTY_MINUTES;
  const prepaidOvertimeHours = (booking?.overtimeAmount ?? 0) > 0 ? Number(booking?.overtimeHours) || 0 : 0;
  const dutyThresholdMinutes =
    (daysCount - 1) * 1440 + dailyDutyMinutes + Math.max(0, Math.round(prepaidOvertimeHours * 60));
  const startedAt = resolveTripStartedAt(booking);

  let elapsedMinutes = 0;
  if (startedAt) {
    const startMs = Date.parse(startedAt);
    if (!Number.isNaN(startMs)) {
      elapsedMinutes = Math.max(0, Math.floor((now.getTime() - startMs) / 60000));
    }
  }

  const overtimeRate =
    typeof booking?.rateCardSnapshot?.overtimePerHour === 'number' &&
    booking.rateCardSnapshot.overtimePerHour > 0
      ? Math.round(booking.rateCardSnapshot.overtimePerHour)
      : OVERTIME_RATE_PER_HOUR;

  let overtimeHours = 0;
  let overtimeAmount = 0;
  if (startedAt && elapsedMinutes > dutyThresholdMinutes + OVERTIME_GRACE_MINUTES) {
    overtimeHours = Math.ceil(
      (elapsedMinutes - dutyThresholdMinutes - OVERTIME_GRACE_MINUTES) / 60
    );
    overtimeAmount = overtimeHours * overtimeRate;
  }

  const mealsProvidedByCustomer =
    booking?.haltAgreement?.mealsArrangement === 'customer_provides' ||
    booking?.foodArrangement === 'provided_by_customer';

  let foodAllowanceAmount = 0;
  if (!mealsProvidedByCustomer) {
    const snapFoodPerDay =
      typeof booking?.rateCardSnapshot?.foodAllowancePerDay === 'number' &&
      booking.rateCardSnapshot.foodAllowancePerDay >= 0
        ? Math.round(booking.rateCardSnapshot.foodAllowancePerDay)
        : FOOD_ALLOWANCE_PER_DAY;
    const originalFood = Math.max(0, Math.round(booking?.foodAllowanceAmount || 0));
    const history = Array.isArray(booking?.extensionHistory) ? booking.extensionHistory : [];
    const extFood = history.reduce((sum, entry) => {
      if (typeof entry?.foodAllowanceAdded === 'number' && Number.isFinite(entry.foodAllowanceAdded)) {
        return sum + Math.max(0, Math.round(entry.foodAllowanceAdded));
      }
      const hasFoodActive = originalFood > 0 || booking?.foodArrangement === 'allowance';
      if (!hasFoodActive) return sum;
      const estimatedExtFood = snapFoodPerDay * Math.max(0, Math.round(entry?.addedDays || 0));
      const maxFromEntry = Math.max(0, Math.round((entry?.addedAmount || 0) - (entry?.extraBonusAmount || 0)));
      return sum + Math.min(estimatedExtFood, maxFromEntry);
    }, 0);
    foodAllowanceAmount = Math.min(pricing.effectiveTotal, originalFood + extFood);
  }

  const baseTripTotal = pricing.effectiveTotal;
  const baseWageExcludingFood = Math.max(0, baseTripTotal - foodAllowanceAmount);
  const grossTotal = baseTripTotal + overtimeAmount;
  const balancePayableToDriver = Math.max(0, grossTotal - pricing.driverDepositAdvance);

  const startOdometerKm = resolveStartOdometerKm(booking);
  const rawEndOdo =
    overrideEndOdometerKm !== undefined
      ? overrideEndOdometerKm
      : booking?.postTripHandover?.endOdometerKm ??
        booking?.completionConfirmation?.odometerReading ??
        null;
  const endOdometerKm =
    typeof rawEndOdo === 'number' && Number.isFinite(rawEndOdo) && rawEndOdo >= 0
      ? Math.round(rawEndOdo)
      : null;

  const totalDistanceDrivenKm =
    startOdometerKm !== null && endOdometerKm !== null && endOdometerKm >= startOdometerKm
      ? endOdometerKm - startOdometerKm
      : null;

  return {
    startedAt,
    elapsedMinutes,
    dutyThresholdMinutes,
    graceMinutes: OVERTIME_GRACE_MINUTES,
    daysCount,
    overtimeHours,
    overtimeAmount,
    baseTripTotal,
    baseWageExcludingFood,
    extensionExtraTotal: pricing.extensionExtraTotal,
    extensionAddedDays: pricing.extensionAddedDays,
    foodAllowanceAmount,
    mealsProvidedByCustomer,
    nightCharges: NIGHT_CHARGE,
    extraKmCharge: EXTRA_KM_CHARGE,
    grossTotal,
    depositTotal: pricing.depositTotal,
    driverDepositAdvance: pricing.driverDepositAdvance,
    platformFeePaid: pricing.platformFee,
    balancePayableToDriver,
    startOdometerKm,
    endOdometerKm,
    totalDistanceDrivenKm,
  };
}

/**
 * Locks the indicative Final Settlement Summary snapshot onto `bookings/{bookingId}`
 * at trip completion (IT Act Sec 79 neutral intermediary framing).
 */
export function buildFinalSettlementSnapshot(
  booking: Partial<Booking>,
  completedAtIso: string,
  endOdometerKm?: number | null
): FinalSettlementSnapshot {
  const completedDate = new Date(completedAtIso);
  const safeNow = Number.isNaN(completedDate.getTime()) ? new Date() : completedDate;
  const meter = calculateLiveTripMeter(booking, safeNow, endOdometerKm);

  return {
    baseTripTotal: meter.baseTripTotal,
    baseWageExcludingFood: meter.baseWageExcludingFood,
    extensionExtraTotal: meter.extensionExtraTotal,
    extensionAddedDays: meter.extensionAddedDays,
    overtimeHours: meter.overtimeHours,
    overtimeAmount: meter.overtimeAmount,
    foodAllowanceAmount: meter.foodAllowanceAmount,
    mealsProvidedByCustomer: meter.mealsProvidedByCustomer,
    nightCharges: NIGHT_CHARGE,
    extraKmCharge: EXTRA_KM_CHARGE,
    grossTotal: meter.grossTotal,
    depositTotal: meter.depositTotal,
    driverDepositAdvance: meter.driverDepositAdvance,
    platformFeePaid: meter.platformFeePaid,
    balancePayableToDriver: meter.balancePayableToDriver,
    elapsedMinutes: meter.elapsedMinutes,
    dutyThresholdMinutes: meter.dutyThresholdMinutes,
    startOdometerKm: meter.startOdometerKm,
    endOdometerKm: meter.endOdometerKm,
    totalDistanceDrivenKm: meter.totalDistanceDrivenKm,
    startedAt: meter.startedAt,
    completedAt: completedAtIso,
    isIndicativeIntermediarySummary: true,
  };
}
