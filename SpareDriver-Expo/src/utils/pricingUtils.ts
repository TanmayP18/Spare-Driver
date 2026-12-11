import { parseDateToParts } from './scheduleUtils';
import {
  Booking,
  StandardRateCard,
  TransmissionType,
  TripDirection,
  VehicleType,
} from '../types';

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
  // Night allowance removed from customer pricing (Polish Task 1). Kept at 0 for schema compatibility.
  nightAllowance: 0,
  foodAllowancePerDay: 500,
  advanceDepositPercent: 20,
  cancellationPolicyHours: 24,
  termsAndConditions: 'Platform standard daily rates. Fuel, parking, and toll taxes are borne by customer. Working duty 8 hours/day.',
  outstationOneWayReturnAllowance: 500,
  outstationIncludedKmPerDay: 250,
  outstationExtraKmRate: 3,
  suvMultiplier: 1.15,
  luxuryMultiplier: 1.3,
  confirmationDepositAmount: 200,
  platformBookingFee: 10,
  freeCancellationHours: 8,
  sameDayGraceMinutes: 15,
  paymentWindowMinutes: 30,
};

export const DEFAULT_RATES = {
  DAILY_LOCAL: DEFAULT_STANDARD_RATE_CARD.dailyRateLocal,
  DAILY_OUTSTATION: DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation,
  EXTRA_HOUR: DEFAULT_STANDARD_RATE_CARD.extraHourRate,
  MULTI_DAY_DAILY: DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate,
  NIGHT_ALLOWANCE: DEFAULT_STANDARD_RATE_CARD.nightAllowance,
  FOOD_ALLOWANCE: DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay,
  ADVANCE_DEPOSIT_PERCENT: DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent,
  OUTSTATION_ONE_WAY_RETURN: DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance ?? 500,
  OUTSTATION_INCLUDED_KM_PER_DAY: DEFAULT_STANDARD_RATE_CARD.outstationIncludedKmPerDay ?? 250,
  OUTSTATION_EXTRA_KM_RATE: DEFAULT_STANDARD_RATE_CARD.outstationExtraKmRate ?? 3,
  SUV_MULTIPLIER: DEFAULT_STANDARD_RATE_CARD.suvMultiplier ?? 1.15,
  LUXURY_MULTIPLIER: DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier ?? 1.3,
  CONFIRMATION_DEPOSIT: DEFAULT_STANDARD_RATE_CARD.confirmationDepositAmount ?? 200,
  PLATFORM_BOOKING_FEE: DEFAULT_STANDARD_RATE_CARD.platformBookingFee ?? 10,
  FREE_CANCELLATION_HOURS: DEFAULT_STANDARD_RATE_CARD.freeCancellationHours ?? 8,
  SAME_DAY_GRACE_MINUTES: DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes ?? 15,
  PAYMENT_WINDOW_MINUTES: DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes ?? 30,
};

/**
 * Resolves confirmation deposit, platform fee, driver net settlement, and window rules.
 */
export function resolveEscrowTerms(rateCard?: StandardRateCard) {
  const confirmationDepositAmount = Math.round(
    rateCard?.confirmationDepositAmount ??
      DEFAULT_STANDARD_RATE_CARD.confirmationDepositAmount ??
      200
  );
  const platformFeeAmount = Math.round(
    rateCard?.platformBookingFee ??
      DEFAULT_STANDARD_RATE_CARD.platformBookingFee ??
      10
  );
  const driverSettlementAmount = Math.max(0, confirmationDepositAmount - platformFeeAmount);
  const freeCancellationHours =
    rateCard?.freeCancellationHours ??
    DEFAULT_STANDARD_RATE_CARD.freeCancellationHours ??
    8;
  const sameDayGraceMinutes =
    rateCard?.sameDayGraceMinutes ??
    DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes ??
    15;
  const paymentWindowMinutes =
    rateCard?.paymentWindowMinutes ??
    DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes ??
    30;

  return {
    confirmationDepositAmount,
    platformFeeAmount,
    driverSettlementAmount,
    freeCancellationHours,
    sameDayGraceMinutes,
    paymentWindowMinutes,
  };
}

export interface ConfirmationDepositBreakdown {
  /** Total amount the customer pays now to confirm the booking. */
  totalDeposit: number;
  /** Portion of the deposit that is advanced to the driver's settlement. */
  driverSettlementAdvance: number;
  /** Non-refundable platform booking fee contained in the deposit. */
  platformFee: number;
}

/**
 * Single source of truth for the confirmation deposit shown anywhere in the app.
 *
 * The deposit is the flat confirmation amount from the rate card (default ₹200),
 * capped at the estimated trip total. The platform fee is carved out of it and the
 * remainder is the driver settlement advance, so that
 * `driverSettlementAdvance + platformFee === totalDeposit` always holds.
 */
export function calculateConfirmationDepositBreakdown(
  estimatedTotal: number,
  rateCard?: StandardRateCard
): ConfirmationDepositBreakdown {
  const terms = resolveEscrowTerms(rateCard);
  const safeTotal = Number.isFinite(estimatedTotal) ? Math.max(0, Math.round(estimatedTotal)) : 0;
  const totalDeposit = Math.max(0, Math.min(terms.confirmationDepositAmount, safeTotal));
  const platformFee = Math.max(0, Math.min(terms.platformFeeAmount, totalDeposit));
  const driverSettlementAdvance = totalDeposit - platformFee;
  return { totalDeposit, driverSettlementAdvance, platformFee };
}

/**
 * Same split as `calculateConfirmationDepositBreakdown`, but for an existing booking:
 * prefers the amounts frozen on the booking document and falls back to the rate card.
 */
export function resolveBookingDepositBreakdown(
  booking?: { confirmationDepositAmount?: number; platformFeeAmount?: number } | null,
  rateCard?: StandardRateCard
): ConfirmationDepositBreakdown {
  const terms = resolveEscrowTerms(rateCard);
  const rawDeposit = booking?.confirmationDepositAmount ?? terms.confirmationDepositAmount;
  const totalDeposit = Number.isFinite(rawDeposit) ? Math.max(0, Math.round(rawDeposit)) : terms.confirmationDepositAmount;
  const rawFee = booking?.platformFeeAmount ?? terms.platformFeeAmount;
  const platformFee = Math.max(0, Math.min(Number.isFinite(rawFee) ? Math.round(rawFee) : 0, totalDeposit));
  return { totalDeposit, driverSettlementAdvance: totalDeposit - platformFee, platformFee };
}

/**
 * Returns the wage multiplier for the requested vehicle class.
 * Hatchback/Sedan = 1.0x, SUV/MUV = 1.15x, Luxury = 1.30x.
 */
export function getVehicleMultiplier(
  vehicleType?: VehicleType,
  rateCard?: StandardRateCard
): number {
  if (vehicleType === 'suv_muv') {
    return rateCard?.suvMultiplier ?? DEFAULT_STANDARD_RATE_CARD.suvMultiplier ?? 1.15;
  }
  if (vehicleType === 'luxury') {
    return rateCard?.luxuryMultiplier ?? DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier ?? 1.3;
  }
  return 1.0;
}

function parseStartTimeToMinutes(startTime?: string): number | null {
  if (!startTime || typeof startTime !== 'string') return null;
  const trimmed = startTime.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();

  if (isNaN(hours) || isNaN(mins) || mins < 0 || mins > 59) return null;

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    else if (meridiem === 'PM' && hours < 12) hours += 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return hours * 60 + mins;
}

/**
 * Deterministic calculation of night allowance count based on overlap with the
 * 22:00-06:00 night duty window. For multi-day trips (daysCount > 1), guarantees
 * at least (daysCount - 1) overnight stays.
 */
export function calculateNightCount(
  startTime?: string,
  durationHours?: number,
  daysCount = 1
): number {
  const days = Math.max(1, Math.round(daysCount || 1));
  const minMultiDayNights = days > 1 ? days - 1 : 0;
  const startMin = parseStartTimeToMinutes(startTime);
  const dur = durationHours !== undefined && isFinite(durationHours) ? Math.max(0, durationHours) : 0;

  if (startMin === null || dur <= 0) {
    return minMultiDayNights;
  }

  const endMin = startMin + dur * 60;
  let overlapCount = 0;

  // Day-0 early morning window [00:00, 06:00]
  if (Math.min(endMin, 360) > Math.max(startMin, 0)) {
    overlapCount += 1;
  }

  const maxDayIndex = Math.min(365, Math.max(days, Math.ceil(endMin / 1440)));
  for (let d = 0; d <= maxDayIndex; d += 1) {
    const winStart = d * 1440 + 1320; // 22:00 on day d
    const winEnd = d * 1440 + 1800;   // 06:00 on day d+1
    if (Math.min(endMin, winEnd) > Math.max(startMin, winStart)) {
      overlapCount += 1;
    }
  }

  return Math.max(minMultiDayNights, overlapCount);
}

/**
 * Calculates return transit allowance for one-way trips.
 * Round trips = ₹0.
 * Local one-way: min(200, round(50 + max(0, distanceKm - 5) * 5)), flat ₹50 if distance unknown.
 * Outstation one-way: rateCard.outstationOneWayReturnAllowance ?? ₹500.
 */
export function calculateOneWayReturnFee(params: {
  tripType: 'local' | 'outstation';
  tripDirection?: TripDirection;
  distanceKm?: number;
  rateCard?: StandardRateCard;
}): number {
  if (params.tripDirection !== 'one_way') {
    return 0;
  }
  if (params.tripType === 'outstation') {
    return Math.round(
      params.rateCard?.outstationOneWayReturnAllowance ??
        DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance ??
        500
    );
  }
  if (
    params.distanceKm !== undefined &&
    params.distanceKm !== null &&
    isFinite(params.distanceKm) &&
    params.distanceKm >= 0
  ) {
    return Math.min(200, Math.round(50 + Math.max(0, params.distanceKm - 5) * 5));
  }
  return 50;
}

/**
 * Calculates outstation long-drive fatigue surcharge beyond 250 km/day.
 * Only applies to outstation trips with valid distanceKm.
 */
export function calculateOutstationFatigueSurcharge(params: {
  tripType: 'local' | 'outstation';
  daysCount: number;
  distanceKm?: number;
  rateCard?: StandardRateCard;
}): number {
  if (
    params.tripType !== 'outstation' ||
    params.distanceKm === undefined ||
    params.distanceKm === null ||
    !isFinite(params.distanceKm) ||
    params.distanceKm <= 0
  ) {
    return 0;
  }
  const days = Math.max(1, params.daysCount || 1);
  const includedPerDay =
    params.rateCard?.outstationIncludedKmPerDay ??
    DEFAULT_STANDARD_RATE_CARD.outstationIncludedKmPerDay ??
    250;
  const extraKmRate =
    params.rateCard?.outstationExtraKmRate ??
    DEFAULT_STANDARD_RATE_CARD.outstationExtraKmRate ??
    3;
  return Math.round(Math.max(0, params.distanceKm - includedPerDay * days) * extraKmRate);
}

export interface HybridBookingBreakdownParams {
  tripType: 'local' | 'outstation';
  daysCount: number;
  durationHours?: number;
  startTime?: string;
  vehicleType?: VehicleType;
  transmission?: TransmissionType;
  tripDirection?: TripDirection;
  distanceKm?: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  foodAllowanceAmount?: number; // Explicit per-day override if provided (used by legacy callers)
  foodAllowancePerDay?: number; // Explicit per-day food rate override
  rateCard?: StandardRateCard;
  dailyRateLocal?: number;
  dailyRateOutstation?: number;
  multiDayDailyRate?: number;
  extraHours?: number;
  extraHourRate?: number;
  nightCount?: number;
  nightAllowance?: number;
}

export interface HybridBookingBreakdown {
  daysCount: number;
  vehicleType: VehicleType;
  vehicleMultiplier: number;
  transmission: TransmissionType;
  tripDirection: TripDirection;
  unmultipliedBaseWage: number;
  baseDriverWage: number;
  overtimeHours: number;
  overtimeAmount: number;
  nightCount: number;
  nightAllowanceAmount: number;
  returnTransitAmount: number;
  distanceSurchargeAmount: number;
  foodArrangement: 'driver_self' | 'provided_by_customer' | 'allowance';
  foodAllowanceAmount: number;
  fixedAddonsTotal: number;
  totalEstimatedPrice: number;
  advanceDeposit: number;
}

/**
 * Computes the complete Phase 4A Hybrid Pricing Breakdown.
 * - Compulsory ₹800/day local minimum (no sub-₹800 4h slab)
 * - Outstation ₹1,000/day, Multi-day ₹900/day × daysCount
 * - Vehicle class multiplier applied strictly to Base Driver Wage
 * - Overtime (> standardDutyHours on 1-day trips)
 * - Night allowance is no longer charged (always 0; nightCount kept as informational)
 * - One-way return transit fee (local & outstation)
 * - Outstation long-drive fatigue surcharge (> 250 km/day)
 * - Customer food-provided opt-out (₹0) vs allowance (daysCount × ₹500)
 */
export function calculateHybridBookingBreakdown(
  params: HybridBookingBreakdownParams
): HybridBookingBreakdown {
  const days = Math.max(1, params.daysCount || 1);
  const isOutstation = params.tripType === 'outstation';

  const localRate =
    params.dailyRateLocal !== undefined
      ? params.dailyRateLocal
      : (params.rateCard?.dailyRateLocal ?? DEFAULT_RATES.DAILY_LOCAL);

  const outstationRate =
    params.dailyRateOutstation !== undefined
      ? params.dailyRateOutstation
      : (params.rateCard?.dailyRateOutstation ?? DEFAULT_RATES.DAILY_OUTSTATION);

  let selectedRate = isOutstation ? outstationRate : localRate;
  if (days > 1) {
    const multiDayRate =
      params.multiDayDailyRate !== undefined
        ? params.multiDayDailyRate
        : params.rateCard?.multiDayDiscountDailyRate;
    if (multiDayRate && multiDayRate > 0) {
      selectedRate = multiDayRate;
    }
  }

  const vehicleType: VehicleType = params.vehicleType || 'sedan';
  const vehicleMultiplier = getVehicleMultiplier(vehicleType, params.rateCard);
  const transmission: TransmissionType = params.transmission || 'manual';
  const tripDirection: TripDirection = params.tripDirection || 'round_trip';

  const unmultipliedBaseWage = Math.round(selectedRate * days);
  const baseDriverWage = Math.round(selectedRate * days * vehicleMultiplier);

  const standardDutyHours =
    params.rateCard?.standardDutyHours ??
    DEFAULT_STANDARD_RATE_CARD.standardDutyHours ??
    8;
  const overtimeHours =
    params.extraHours !== undefined
      ? Math.max(0, params.extraHours)
      : days === 1 && params.durationHours !== undefined
        ? Math.max(0, params.durationHours - standardDutyHours)
        : 0;
  const hourlyRate =
    params.extraHourRate !== undefined
      ? params.extraHourRate
      : (params.rateCard?.extraHourRate ?? DEFAULT_RATES.EXTRA_HOUR);
  const overtimeAmount = Math.round(overtimeHours * hourlyRate);

  const nightCount =
    params.nightCount !== undefined
      ? Math.max(0, params.nightCount)
      : calculateNightCount(params.startTime, params.durationHours, days);
  // Night allowance is never charged; overrides and rate-card values are ignored.
  const nightAllowanceAmount = 0;

  const returnTransitAmount = calculateOneWayReturnFee({
    tripType: params.tripType,
    tripDirection,
    distanceKm: params.distanceKm,
    rateCard: params.rateCard,
  });

  const distanceSurchargeAmount = calculateOutstationFatigueSurcharge({
    tripType: params.tripType,
    daysCount: days,
    distanceKm: params.distanceKm,
    rateCard: params.rateCard,
  });

  const foodArrangement = params.foodArrangement || 'allowance';
  let foodAllowanceAmount = 0;
  if (foodArrangement === 'provided_by_customer') {
    foodAllowanceAmount = 0;
  } else if (foodArrangement === 'driver_self') {
    foodAllowanceAmount =
      params.foodAllowanceAmount !== undefined && params.foodAllowanceAmount > 0
        ? Math.round(params.foodAllowanceAmount * days)
        : 0;
  } else {
    const dailyFood =
      params.foodAllowancePerDay !== undefined
        ? params.foodAllowancePerDay
        : params.foodAllowanceAmount !== undefined && params.foodAllowanceAmount > 0
          ? params.foodAllowanceAmount
          : (params.rateCard?.foodAllowancePerDay ?? DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay);
    foodAllowanceAmount = Math.round(dailyFood * days);
  }

  const fixedAddonsTotal =
    overtimeAmount +
    returnTransitAmount +
    distanceSurchargeAmount +
    foodAllowanceAmount;

  const totalEstimatedPrice = baseDriverWage + fixedAddonsTotal;
  const advanceDeposit = calculateAdvanceDeposit(totalEstimatedPrice, undefined, params.rateCard);

  return {
    daysCount: days,
    vehicleType,
    vehicleMultiplier,
    transmission,
    tripDirection,
    unmultipliedBaseWage,
    baseDriverWage,
    overtimeHours,
    overtimeAmount,
    nightCount,
    nightAllowanceAmount,
    returnTransitAmount,
    distanceSurchargeAmount,
    foodArrangement,
    foodAllowanceAmount,
    fixedAddonsTotal,
    totalEstimatedPrice,
    advanceDeposit,
  };
}

/**
 * Sum of all locked non-wage trip allowances/extras on a booking.
 */
export function getBookingFixedAddonsTotal(
  booking: Partial<
    Pick<
      Booking,
      | 'foodAllowanceAmount'
      | 'nightAllowanceAmount'
      | 'overtimeAmount'
      | 'returnTransitAmount'
      | 'distanceSurchargeAmount'
    >
  >
): number {
  return Math.round(
    (booking.foodAllowanceAmount || 0) +
      (booking.nightAllowanceAmount || 0) +
      (booking.overtimeAmount || 0) +
      (booking.returnTransitAmount || 0) +
      (booking.distanceSurchargeAmount || 0)
  );
}

/**
 * Computes final customer-payable agreedPrice from a negotiated driver wage
 * plus all immutable booking allowances/extras.
 */
export function computeNegotiatedBookingTotal(
  booking: Partial<
    Pick<
      Booking,
      | 'foodAllowanceAmount'
      | 'nightAllowanceAmount'
      | 'overtimeAmount'
      | 'returnTransitAmount'
      | 'distanceSurchargeAmount'
    >
  >,
  agreedDriverWage: number
): number {
  return Math.round(agreedDriverWage) + getBookingFixedAddonsTotal(booking);
}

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
  durationHours?: number;
  startTime?: string;
  vehicleType?: VehicleType;
  transmission?: TransmissionType;
  tripDirection?: TripDirection;
  distanceKm?: number;
}): number {
  const effectiveFoodArrangement =
    params.foodArrangement !== undefined
      ? params.foodArrangement
      : params.foodAllowanceAmount !== undefined && params.foodAllowanceAmount > 0
        ? 'allowance'
        : 'driver_self';

  const breakdown = calculateHybridBookingBreakdown({
    ...params,
    nightCount:
      params.nightCount !== undefined
        ? params.nightCount
        : params.startTime !== undefined
          ? undefined
          : 0,
    foodArrangement: effectiveFoodArrangement,
  });

  return breakdown.totalEstimatedPrice;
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
 * Night allowance is no longer charged to customers. Always returns 0.
 * Signature kept for backward compatibility.
 * @deprecated
 */
export function calculateNightAllowance(
  _nightCount: number,
  _nightRate?: number,
  _rateCard?: StandardRateCard
): number {
  return 0;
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
  escrowStatus?: string;
}): string {
  if (
    b.status === 'negotiating' &&
    (b.agreedPrice !== undefined && b.agreedPrice !== null || b.currentOffer?.status === 'accepted')
  ) {
    return b.escrowStatus === 'pending_payment' ? 'awaiting_confirmation_payment' : 'accepted';
  }
  return b.status;
}
