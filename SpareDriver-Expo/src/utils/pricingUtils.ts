import { parseDateToParts } from './scheduleUtils';
import { StandardRateCard } from '../types';

export const DEFAULT_STANDARD_RATE_CARD: StandardRateCard = {
  version: '1.0',
  effectiveDate: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
  updatedBy: 'system_init',
  dailyRateLocal: 800,
  dailyRateOutstation: 1000,
  standardDutyHours: 8,
  extraHourRate: 100,
  multiDayDiscountDailyRate: 900,
  nightAllowance: 300,
  foodAllowancePerDay: 500,
  advanceDepositPercent: 20,
  cancellationPolicyHours: 24,
  termsAndConditions: 'Platform standard daily rates. Fuel, parking, and toll taxes are borne by customer. Working duty 8 hours/day.',
};

export const DEFAULT_RATES = {
  DAILY_LOCAL: DEFAULT_STANDARD_RATE_CARD.dailyRateLocal,
  DAILY_OUTSTATION: DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation,
  EXTRA_HOUR: DEFAULT_STANDARD_RATE_CARD.extraHourRate,
  MULTI_DAY_DAILY: DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate,
  NIGHT_ALLOWANCE: DEFAULT_STANDARD_RATE_CARD.nightAllowance,
  FOOD_ALLOWANCE: DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay,
  ADVANCE_DEPOSIT_PERCENT: DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent,
};

/**
 * Calculates number of calendar days between startDate and endDate (inclusive).
 * Returns at least 1 day.
 */
export function calculateDaysCount(startDateStr: string, endDateStr?: string): number {
  if (!endDateStr || startDateStr === endDateStr) {
    return 1;
  }

  const startParts = parseDateToParts(startDateStr);
  const endParts = parseDateToParts(endDateStr);

  if (!startParts || !endParts) {
    return 1;
  }

  const startMs = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
  const endMs = Date.UTC(endParts.year, endParts.month - 1, endParts.day);

  if (endMs <= startMs) {
    return 1;
  }

  const diffDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

/**
 * Calculates the indicative estimated trip cost based on central rate card and/or parameters.
 * Resolution: Explicit params > rateCard > DEFAULT_RATES.
 */
export function calculateIndicativePrice(params: {
  tripType: 'local' | 'outstation';
  daysCount: number;
  rateCard?: StandardRateCard;
  dailyRateLocal?: number;
  dailyRateOutstation?: number;
  multiDayDailyRate?: number;
  indicativeHourlyRate?: number;
  foodAllowanceAmount?: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  extraHours?: number;
  extraHourRate?: number;
  nightCount?: number;
  nightAllowance?: number;
}): number {
  const days = Math.max(1, params.daysCount || 1);
  const isOutstation = params.tripType === 'outstation';

  // Base local rate resolution: explicit > rateCard > DEFAULT_RATES.DAILY_LOCAL (800)
  const localRate = params.dailyRateLocal !== undefined
    ? params.dailyRateLocal
    : (params.rateCard?.dailyRateLocal || DEFAULT_RATES.DAILY_LOCAL);

  // Outstation rate resolution: explicit > rateCard > DEFAULT_RATES.DAILY_OUTSTATION (1000)
  const outstationRate = params.dailyRateOutstation !== undefined
    ? params.dailyRateOutstation
    : (params.rateCard?.dailyRateOutstation || DEFAULT_RATES.DAILY_OUTSTATION);

  let selectedRate = isOutstation ? outstationRate : localRate;

  // Multi-day discount if trip > 1 day
  if (days > 1) {
    const multiDayDiscountRate = params.multiDayDailyRate !== undefined
      ? params.multiDayDailyRate
      : params.rateCard?.multiDayDiscountDailyRate;
    if (multiDayDiscountRate && multiDayDiscountRate > 0) {
      selectedRate = multiDayDiscountRate;
    }
  }

  // Food allowance resolution
  // Mandatory policy for all active bookings: ₹500/day per driver.
  // Historical bookings or explicit zero allowance are respected.
  let foodCost = 0;
  if (params.foodArrangement === 'driver_self' && (params.foodAllowanceAmount === 0 || params.foodAllowanceAmount === undefined)) {
    foodCost = 0;
  } else if (params.foodArrangement === 'allowance' || (params.foodAllowanceAmount !== undefined && params.foodAllowanceAmount > 0)) {
    const dailyFood = params.foodAllowanceAmount !== undefined && params.foodAllowanceAmount > 0
      ? params.foodAllowanceAmount
      : (params.rateCard?.foodAllowancePerDay !== undefined
        ? params.rateCard.foodAllowancePerDay
        : DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay);
    foodCost = dailyFood * days;
  }

  // Extra hours beyond standard working hours (overtime)
  const ratePerHour = params.extraHourRate !== undefined
    ? params.extraHourRate
    : (params.rateCard?.extraHourRate || DEFAULT_RATES.EXTRA_HOUR);
  const extraHoursCost = params.extraHours && params.extraHours > 0
    ? params.extraHours * ratePerHour
    : 0;

  // Night allowance
  let nightCost = 0;
  if (params.nightCount && params.nightCount > 0) {
    const dailyNight = params.nightAllowance !== undefined
      ? params.nightAllowance
      : (params.rateCard?.nightAllowance || DEFAULT_STANDARD_RATE_CARD.nightAllowance);
    nightCost = dailyNight * params.nightCount;
  }

  return (selectedRate * days) + foodCost + extraHoursCost + nightCost;
}

/**
 * Calculates advance deposit amount based on total price and rate card / percentage.
 * Default platform standard: 20%.
 */
export function calculateAdvanceDeposit(
  totalPrice: number,
  depositPercent?: number,
  rateCard?: StandardRateCard
): number {
  if (!totalPrice || totalPrice <= 0) return 0;
  const pct = depositPercent !== undefined
    ? depositPercent
    : (rateCard?.advanceDepositPercent ?? DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent ?? 20);
  return Math.round((totalPrice * pct) / 100);
}

/**
 * Calculates overtime charges based on hours and hourly rate.
 * Platform standard overtime: ₹100/hour.
 */
export function calculateOvertimeCost(
  extraHours: number,
  hourlyRate?: number,
  rateCard?: StandardRateCard
): number {
  if (!extraHours || extraHours <= 0) return 0;
  const rate = hourlyRate !== undefined
    ? hourlyRate
    : (rateCard?.extraHourRate || DEFAULT_RATES.EXTRA_HOUR);
  return Math.round(extraHours * rate);
}

/**
 * Calculates night allowance charges.
 * Platform standard night allowance: ₹300/night.
 */
export function calculateNightAllowance(
  nightCount: number,
  nightRate?: number,
  rateCard?: StandardRateCard
): number {
  if (!nightCount || nightCount <= 0) return 0;
  const rate = nightRate !== undefined
    ? nightRate
    : (rateCard?.nightAllowance || DEFAULT_STANDARD_RATE_CARD.nightAllowance);
  return Math.round(nightCount * rate);
}

/**
 * Calculates food allowance charges.
 * Platform standard food allowance: ₹500/day.
 */
export function calculateFoodAllowance(
  daysCount: number,
  dailyFoodRate?: number,
  rateCard?: StandardRateCard
): number {
  const days = Math.max(1, daysCount || 1);
  const rate = dailyFoodRate !== undefined
    ? dailyFoodRate
    : (rateCard?.foodAllowancePerDay || DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay);
  return Math.round(days * rate);
}

/**
 * Formats a currency amount into Indian Rupee format (e.g. ₹1,000).
 */
export function formatCurrency(amount: number): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0';
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Resolves the canonical status of a booking.
 * Enforces: If an offer has been accepted or agreedPrice is set,
 * status transitions from 'negotiating' to 'accepted'.
 */
export function getCanonicalBookingStatus(b: {
  status: string;
  agreedPrice?: number;
  currentOffer?: { status?: string };
}): string {
  if (
    b.status === 'negotiating' &&
    (b.agreedPrice !== undefined && b.agreedPrice !== null || b.currentOffer?.status === 'accepted')
  ) {
    return 'accepted';
  }
  return b.status;
}
