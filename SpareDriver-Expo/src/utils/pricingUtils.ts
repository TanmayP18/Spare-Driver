import { parseDateToParts } from './scheduleUtils';

export const DEFAULT_RATES = {
  DAILY_LOCAL: 800,
  DAILY_OUTSTATION: 1000,
  EXTRA_HOUR: 100,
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
 * Calculates the indicative estimated trip cost based on daily rates.
 * Local trip e.g. Kolhapur: ₹800/day
 * Outstation trip e.g. Pune, Mumbai, Goa: ₹1,000/day
 */
export function calculateIndicativePrice(params: {
  tripType: 'local' | 'outstation';
  daysCount: number;
  dailyRateLocal?: number;
  dailyRateOutstation?: number;
  multiDayDailyRate?: number;
  indicativeHourlyRate?: number;
  foodAllowanceAmount?: number;
  extraHours?: number;
  extraHourRate?: number;
}): number {
  const days = Math.max(1, params.daysCount || 1);
  const isOutstation = params.tripType === 'outstation';

  // Base local rate resolution
  const localRate = params.dailyRateLocal 
    ? params.dailyRateLocal 
    : (params.indicativeHourlyRate ? params.indicativeHourlyRate * 8 : DEFAULT_RATES.DAILY_LOCAL);

  // Outstation rate resolution
  const outstationRate = params.dailyRateOutstation 
    ? params.dailyRateOutstation 
    : Math.round(localRate * 1.25);

  let selectedRate = isOutstation ? outstationRate : localRate;

  // Driver configured multi-day discount rate
  if (days > 1 && params.multiDayDailyRate && params.multiDayDailyRate > 0) {
    selectedRate = params.multiDayDailyRate;
  }

  const foodCost = params.foodAllowanceAmount && params.foodAllowanceAmount > 0 
    ? params.foodAllowanceAmount * days 
    : 0;

  const extraHoursCost = params.extraHours && params.extraHours > 0
    ? params.extraHours * (params.extraHourRate || DEFAULT_RATES.EXTRA_HOUR)
    : 0;

  return (selectedRate * days) + foodCost + extraHoursCost;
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
