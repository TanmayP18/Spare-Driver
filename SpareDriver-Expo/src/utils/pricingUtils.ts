import { parseDateToParts } from './scheduleUtils';
import {
  Booking,
  StandardRateCard,
  TransmissionType,
  TripDirection,
  VehicleType,
} from '../types';

/** First value usable as an amount. A missing, negative or malformed rate can never reach a total. */
const firstAmount = (...values: (number | undefined)[]): number =>
  values.find((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0) ?? 0;

/** Standard driver settlement advance inside the confirmation deposit (INR). */
export const DRIVER_DEPOSIT_ADVANCE = 200;
/** Flat platform convenience fee paid by the customer on top of the trip fare (INR). */
export const PLATFORM_FEE = 10;
/** Standard amount the customer pays to confirm a booking (INR). */
export const CONFIRMATION_DEPOSIT = DRIVER_DEPOSIT_ADVANCE + PLATFORM_FEE;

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
  // Extra-distance surcharge beyond 250 km/day removed in V2 Sprint 1 (flat daily outstation rate).
  outstationIncludedKmPerDay: 0,
  outstationExtraKmRate: 0,
  suvMultiplier: 1.15,
  luxuryMultiplier: 1.3,
  confirmationDepositAmount: CONFIRMATION_DEPOSIT,
  platformBookingFee: PLATFORM_FEE,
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
  CONFIRMATION_DEPOSIT: CONFIRMATION_DEPOSIT,
  PLATFORM_BOOKING_FEE: PLATFORM_FEE,
  FREE_CANCELLATION_HOURS: DEFAULT_STANDARD_RATE_CARD.freeCancellationHours ?? 8,
  SAME_DAY_GRACE_MINUTES: DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes ?? 15,
  PAYMENT_WINDOW_MINUTES: DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes ?? 30,
};

/**
 * Resolves the standard deposit split plus the cancellation / payment windows.
 *
 * Only the windows are read from the rate card. The deposit split is fixed platform policy, so a
 * rate card saved before V2.5 (200 total with the fee carved out of it) can never bring back the
 * old split on a new booking.
 */
export function resolveEscrowTerms(rateCard?: StandardRateCard) {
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
    confirmationDepositAmount: CONFIRMATION_DEPOSIT,
    platformFeeAmount: PLATFORM_FEE,
    driverSettlementAmount: DRIVER_DEPOSIT_ADVANCE,
    freeCancellationHours,
    sameDayGraceMinutes,
    paymentWindowMinutes,
  };
}

/** How a confirmation deposit divides between the driver and the platform. */
export interface DepositSplit {
  /** Total amount the customer pays now to confirm the booking. */
  totalDeposit: number;
  /** Portion of the deposit advanced to the driver; counts toward the trip fare. */
  driverSettlementAdvance: number;
  /** Platform convenience fee, charged on top of the trip fare. */
  platformFee: number;
}

export interface ConfirmationDepositBreakdown extends DepositSplit {
  /** Fare still payable directly to the driver after the trip. */
  balanceToDriver: number;
  /** Everything the customer pays: trip fare plus platform fee. */
  customerTotalOutlay: number;
}

/**
 * Single source of truth for the confirmation deposit on new bookings (zero-commission model).
 *
 * With F = max(0, round(agreedTripFare)):
 *
 *   driverSettlementAdvance = min(200, F)
 *   platformFee             = platformFeeWaived ? 0 : 10
 *   totalDeposit            = driverSettlementAdvance + platformFee
 *   balanceToDriver         = F - driverSettlementAdvance
 *   customerTotalOutlay     = F + platformFee
 *
 * Invariants:
 *   driverSettlementAdvance + platformFee === totalDeposit
 *   driverSettlementAdvance + balanceToDriver === F   (driver keeps 100%, commission = 0%)
 *
 * Example, F = 1000: deposit 210 (200 + 10), balance 800, customer pays 1010, driver gets 1000.
 *
 * For a booking that already stores its deposit, use `resolveBookingDepositBreakdown`.
 */
export function calculateConfirmationDepositBreakdown(
  agreedTripFare: number,
  options?: { platformFeeWaived?: boolean }
): ConfirmationDepositBreakdown {
  const fare = Number.isFinite(agreedTripFare) ? Math.max(0, Math.round(agreedTripFare)) : 0;
  const driverSettlementAdvance = Math.min(DRIVER_DEPOSIT_ADVANCE, fare);
  const platformFee = options?.platformFeeWaived ? 0 : PLATFORM_FEE;
  return {
    totalDeposit: driverSettlementAdvance + platformFee,
    driverSettlementAdvance,
    platformFee,
    balanceToDriver: fare - driverSettlementAdvance,
    customerTotalOutlay: fare + platformFee,
  };
}

type DepositBookingFields = Partial<
  Pick<
    Booking,
    | 'confirmationDepositAmount'
    | 'platformFeeAmount'
    | 'driverSettlementAmount'
    | 'agreedPrice'
    | 'estimatedRate'
    | 'indicativePrice'
    | 'extensionHistory'
    | 'platformFeeWaived'
  >
>;

/** Trip fare the deposit was based on, i.e. before any approved extension. */
function getDepositBaseFare(booking?: DepositBookingFields | null): number {
  return (
    booking?.extensionHistory?.[0]?.previousTotalAmount ||
    booking?.agreedPrice ||
    booking?.estimatedRate ||
    booking?.indicativePrice ||
    0
  );
}

/** Split a new booking at this fare would get; the standard split when the fare is unknown. */
function getStandardSplit(booking?: DepositBookingFields | null): DepositSplit {
  const { totalDeposit, driverSettlementAdvance, platformFee } =
    calculateConfirmationDepositBreakdown(getDepositBaseFare(booking) || DRIVER_DEPOSIT_ADVANCE, {
      platformFeeWaived: booking?.platformFeeWaived === true,
    });
  return { totalDeposit, driverSettlementAdvance, platformFee };
}

/**
 * Deposit split for an existing booking. Amounts stored on the booking always win, so bookings
 * confirmed before V2.5 keep showing their own 200 = 190 + 10 receipt. The standard split is
 * used only while no deposit has been stored yet.
 */
export function resolveBookingDepositBreakdown(booking?: DepositBookingFields | null): DepositSplit {
  const toAmount = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : undefined;

  const defaultFee = booking?.platformFeeWaived === true ? 0 : PLATFORM_FEE;
  const storedTotal = toAmount(booking?.confirmationDepositAmount);
  const storedFee = toAmount(booking?.platformFeeAmount);
  const storedAdvance = toAmount(booking?.driverSettlementAmount);

  if (storedTotal !== undefined) {
    const fee =
      storedFee ?? (storedAdvance !== undefined ? Math.max(0, storedTotal - storedAdvance) : defaultFee);
    const platformFee = Math.min(fee, storedTotal);
    return {
      totalDeposit: storedTotal,
      driverSettlementAdvance: storedTotal - platformFee,
      platformFee,
    };
  }
  if (storedAdvance !== undefined) {
    const platformFee = storedFee ?? defaultFee;
    return {
      totalDeposit: storedAdvance + platformFee,
      driverSettlementAdvance: storedAdvance,
      platformFee,
    };
  }
  return getStandardSplit(booking);
}

/**
 * True when the stored deposit predates V2.5, i.e. the platform fee was carved out of the
 * driver's share (200 = 190 + 10) instead of being added on top of the fare.
 */
export function isLegacyDepositBooking(booking?: DepositBookingFields | null): boolean {
  if (typeof booking?.confirmationDepositAmount !== 'number' || booking.confirmationDepositAmount <= 0) {
    return false;
  }
  return (
    resolveBookingDepositBreakdown(booking).driverSettlementAdvance !==
    getStandardSplit(booking).driverSettlementAdvance
  );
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
    return firstAmount(rateCard?.suvMultiplier, DEFAULT_STANDARD_RATE_CARD.suvMultiplier, 1.15);
  }
  if (vehicleType === 'luxury') {
    return firstAmount(rateCard?.luxuryMultiplier, DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier, 1.3);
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
  const days = Math.max(1, Math.round(firstAmount(daysCount)));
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
  if (params?.tripDirection !== 'one_way') {
    return 0;
  }
  if (params.tripType === 'outstation') {
    return Math.round(
      firstAmount(
        params.rateCard?.outstationOneWayReturnAllowance,
        DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance,
        500
      )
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
 * Outstation long-drive extra-distance surcharge removed in V2 Sprint 1.
 * Outstation pricing is now strictly a flat daily driver rate (kept exported as 0
 * for backward compatibility with legacy booking records and callers).
 */
export function calculateOutstationFatigueSurcharge(_params: {
  tripType: 'local' | 'outstation';
  daysCount: number;
  distanceKm?: number;
  rateCard?: StandardRateCard;
}): number {
  return 0;
}

/** Which of the three daily rates bills a trip. */
export type DailyRateTierKey = 'local' | 'multiDay' | 'outstation';

/**
 * Single source of truth for the daily rate tier.
 *
 *   Outstation, any number of days -> outstation
 *   Local, 1 day                   -> local
 *   Local, 2 or more days          -> multiDay
 *
 * The multi-day rate is a local rate: an Outstation trip never drops to it because it is longer.
 */
export function resolveDailyRateTier(tripType?: string | null, daysCount?: number | null): DailyRateTierKey {
  if (tripType === 'outstation') return 'outstation';
  return (Number(daysCount) || 1) > 1 ? 'multiDay' : 'local';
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
 * - Outstation ₹1,000/day for any number of days; Local trips of 2+ days ₹900/day
 * - Vehicle class multiplier applied strictly to Base Driver Wage
 * - Overtime (> standardDutyHours on 1-day trips)
 * - Night allowance is no longer charged (always 0; nightCount kept as informational)
 * - One-way return transit fee (local & outstation)
 * - Outstation flat daily driver rate (no extra-km surcharge beyond 250 km/day)
 * - Customer food-provided opt-out (₹0) vs allowance (daysCount × ₹500)
 */
export function calculateHybridBookingBreakdown(
  params: HybridBookingBreakdownParams
): HybridBookingBreakdown {
  const days = Math.max(1, firstAmount(params.daysCount));
  const tier = resolveDailyRateTier(params.tripType, days);

  const localRate = firstAmount(params.dailyRateLocal, params.rateCard?.dailyRateLocal, DEFAULT_RATES.DAILY_LOCAL);
  const outstationRate = firstAmount(
    params.dailyRateOutstation,
    params.rateCard?.dailyRateOutstation,
    DEFAULT_RATES.DAILY_OUTSTATION
  );

  let selectedRate = tier === 'outstation' ? outstationRate : localRate;
  if (tier === 'multiDay') {
    const multiDayRate = firstAmount(params.multiDayDailyRate, params.rateCard?.multiDayDiscountDailyRate);
    if (multiDayRate > 0) {
      selectedRate = multiDayRate;
    }
  }

  const vehicleType: VehicleType = params.vehicleType || 'sedan';
  const vehicleMultiplier = getVehicleMultiplier(vehicleType, params.rateCard);
  const transmission: TransmissionType = params.transmission || 'manual';
  const tripDirection: TripDirection = params.tripDirection || 'round_trip';

  const unmultipliedBaseWage = Math.round(selectedRate * days);
  const baseDriverWage = Math.round(selectedRate * days * vehicleMultiplier);

  const standardDutyHours = firstAmount(
    params.rateCard?.standardDutyHours,
    DEFAULT_STANDARD_RATE_CARD.standardDutyHours
  );
  const overtimeHours =
    params.extraHours !== undefined
      ? firstAmount(params.extraHours)
      : days === 1
        ? Math.max(0, firstAmount(params.durationHours) - standardDutyHours)
        : 0;
  const hourlyRate = firstAmount(params.extraHourRate, params.rateCard?.extraHourRate, DEFAULT_RATES.EXTRA_HOUR);
  const overtimeAmount = Math.round(overtimeHours * hourlyRate);

  const nightCount =
    params.nightCount !== undefined
      ? firstAmount(params.nightCount)
      : calculateNightCount(params.startTime, params.durationHours, days);
  // Night allowance is never charged; overrides and rate-card values are ignored.
  const nightAllowanceAmount = 0;

  const returnTransitAmount = calculateOneWayReturnFee({
    tripType: params.tripType,
    tripDirection,
    distanceKm: params.distanceKm,
    rateCard: params.rateCard,
  });

  // V2 Sprint 1: Outstation pricing is strictly flat daily rate (no ₹3/km extra distance surcharge).
  const distanceSurchargeAmount = 0;

  const foodArrangement = params.foodArrangement || 'allowance';
  let foodAllowanceAmount = 0;
  if (foodArrangement === 'provided_by_customer') {
    foodAllowanceAmount = 0;
  } else if (foodArrangement === 'driver_self') {
    foodAllowanceAmount = Math.round(firstAmount(params.foodAllowanceAmount) * days);
  } else {
    const dailyFood = firstAmount(
      params.foodAllowancePerDay,
      params.foodAllowanceAmount || undefined,
      params.rateCard?.foodAllowancePerDay,
      DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay
    );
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
    firstAmount(booking?.foodAllowanceAmount) +
      firstAmount(booking?.nightAllowanceAmount) +
      firstAmount(booking?.overtimeAmount) +
      firstAmount(booking?.returnTransitAmount) +
      firstAmount(booking?.distanceSurchargeAmount)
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
  return Math.round(firstAmount(agreedDriverWage)) + getBookingFixedAddonsTotal(booking);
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
  const pct = firstAmount(depositPercent, rateCard?.advanceDepositPercent, DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent);
  return Math.round((firstAmount(totalPrice) * pct) / 100);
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
  const rate = firstAmount(hourlyRate, rateCard?.extraHourRate || undefined, DEFAULT_RATES.EXTRA_HOUR);
  return Math.round(firstAmount(extraHours) * rate);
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
  const days = Math.max(1, firstAmount(daysCount));
  const rate = firstAmount(
    dailyFoodRate,
    rateCard?.foodAllowancePerDay || undefined,
    DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay
  );
  return Math.round(days * rate);
}

/**
 * Formats a currency amount into Indian Rupee format (e.g. ₹1,000).
 */
export function formatCurrency(amount: number): string {
  if (amount === undefined || amount === null || !isFinite(amount)) {
    return '₹0';
  }
  // `|| 0` turns the -0 that Math.round(-0.4) returns into 0, so it never prints as "₹-0".
  return `₹${(Math.round(amount) || 0).toLocaleString('en-IN')}`;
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
