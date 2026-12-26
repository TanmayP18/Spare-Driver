import { DailyRateCard, DriverSummary, StandardRateCard } from '../types';
import { calculateDaysCount, DEFAULT_STANDARD_RATE_CARD } from './pricingUtils';

/** Default Admin minimum daily rate floors (INR). */
export const DEFAULT_MIN_RATES: Readonly<DailyRateCard> = {
  local: 800,
  multiDay: 900,
  outstation: 1000,
};

/** Sanity upper cap for any driver daily rate or admin floor (INR). */
export const MAX_DAILY_RATE_CAP = 5000;

/** Lowest valid Admin minimum daily rate floor (INR). */
export const MIN_ADMIN_FLOOR_RATE = 300;

/** Standardized platform charges (not driver-editable). */
export const OVERTIME_PER_HOUR = 100;
export const FOOD_ALLOWANCE_PER_DAY = 500;
export const NIGHT_CHARGE = 0;
export const CONFIRMATION_DEPOSIT = 200;
export const DRIVER_DEPOSIT_ADVANCE = 190;
export const PLATFORM_FEE = 10;

export type RateTierKey = keyof DailyRateCard;

export type RateFieldErrorCode = 'invalid_integer' | 'below_min' | 'above_max';

export interface DriverRateCardSource {
  rateCard?: Partial<DailyRateCard> | null;
  dailyRateLocal?: number;
  multiDayDailyRate?: number;
  dailyRateOutstation?: number;
}

export interface RateCardValidationResult {
  ok: boolean;
  errors: Partial<Record<RateTierKey, RateFieldErrorCode>>;
  values?: DailyRateCard;
  advisoryOrderWarning?: boolean;
}

export interface InspectedDriverRateCard {
  effective: DailyRateCard;
  liftedFields: RateTierKey[];
  hasCustomRates: boolean;
}

function toPositiveFiniteNumber(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  return undefined;
}

function parseStrictInteger(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

/** Extracts the active Admin minimum daily rate floors from a platform rate card doc. */
export function getAdminMinRates(
  rateCard?: Partial<StandardRateCard> | Partial<DailyRateCard> | null
): DailyRateCard {
  const rc = rateCard as Partial<StandardRateCard & DailyRateCard> | null | undefined;
  return {
    local: Math.round(
      toPositiveFiniteNumber(rc?.local) ??
        toPositiveFiniteNumber(rc?.dailyRateLocal) ??
        DEFAULT_MIN_RATES.local
    ),
    multiDay: Math.round(
      toPositiveFiniteNumber(rc?.multiDay) ??
        toPositiveFiniteNumber(rc?.multiDayDiscountDailyRate) ??
        DEFAULT_MIN_RATES.multiDay
    ),
    outstation: Math.round(
      toPositiveFiniteNumber(rc?.outstation) ??
        toPositiveFiniteNumber(rc?.dailyRateOutstation) ??
        DEFAULT_MIN_RATES.outstation
    ),
  };
}

function readRawDriverRate(
  source: DriverRateCardSource | Partial<DailyRateCard> | null | undefined,
  tier: RateTierKey
): number | undefined {
  if (!source) return undefined;
  const s = source as DriverRateCardSource & Partial<DailyRateCard>;
  const nested = s.rateCard;
  if (tier === 'local') {
    return (
      toPositiveFiniteNumber(nested?.local) ??
      toPositiveFiniteNumber(s.local) ??
      toPositiveFiniteNumber(s.dailyRateLocal)
    );
  }
  if (tier === 'multiDay') {
    return (
      toPositiveFiniteNumber(nested?.multiDay) ??
      toPositiveFiniteNumber(s.multiDay) ??
      toPositiveFiniteNumber(s.multiDayDailyRate)
    );
  }
  return (
    toPositiveFiniteNumber(nested?.outstation) ??
    toPositiveFiniteNumber(s.outstation) ??
    toPositiveFiniteNumber(s.dailyRateOutstation)
  );
}

/**
 * Inspects a driver's saved rates against the active Admin minimum floors.
 * Reports which fields were automatically lifted to meet a higher Admin floor.
 */
export function inspectDriverRateCard(
  driverRates?: DriverRateCardSource | Partial<DailyRateCard> | null,
  adminMinRates?: Partial<DailyRateCard> | null
): InspectedDriverRateCard {
  const floors = getAdminMinRates(adminMinRates);
  const tiers: RateTierKey[] = ['local', 'multiDay', 'outstation'];
  const effective: DailyRateCard = { ...floors };
  const liftedFields: RateTierKey[] = [];
  let hasCustomRates = false;

  for (const tier of tiers) {
    const raw = readRawDriverRate(driverRates, tier);
    if (raw !== undefined) {
      hasCustomRates = true;
      const rounded = Math.round(raw);
      if (rounded < floors[tier]) {
        effective[tier] = floors[tier];
        liftedFields.push(tier);
      } else {
        effective[tier] = Math.min(MAX_DAILY_RATE_CAP, rounded);
      }
    } else {
      effective[tier] = floors[tier];
    }
  }

  return { effective, liftedFields, hasCustomRates };
}

/**
 * Resolves the effective daily rate card `{ local, multiDay, outstation }` for a driver.
 * Falls back cleanly to `adminMinRates` for legacy/demo drivers and never returns a rate
 * below the Admin minimum floor.
 */
export function resolveDriverRateCard(
  driverRates?: DriverRateCardSource | Partial<DailyRateCard> | null,
  adminMinRates?: Partial<DailyRateCard> | null
): DailyRateCard {
  return inspectDriverRateCard(driverRates, adminMinRates).effective;
}

/**
 * Validates driver-submitted daily rates against Admin minimum floors and the ₹5,000 cap.
 */
export function validateDriverRateCard(
  input: { local: unknown; multiDay: unknown; outstation: unknown },
  adminMinRates?: Partial<DailyRateCard> | null
): RateCardValidationResult {
  const floors = getAdminMinRates(adminMinRates);
  const tiers: RateTierKey[] = ['local', 'multiDay', 'outstation'];
  const errors: Partial<Record<RateTierKey, RateFieldErrorCode>> = {};
  const values: Partial<DailyRateCard> = {};

  for (const tier of tiers) {
    const parsed = parseStrictInteger(input[tier]);
    if (parsed === null || parsed <= 0) {
      errors[tier] = 'invalid_integer';
    } else if (parsed < floors[tier]) {
      errors[tier] = 'below_min';
    } else if (parsed > MAX_DAILY_RATE_CAP) {
      errors[tier] = 'above_max';
    } else {
      values[tier] = parsed;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    values: values as DailyRateCard,
  };
}

/**
 * Validates Admin minimum daily rate floors (>= ₹300 and <= ₹5,000, strict integers).
 * Includes an advisory warning when `local <= multiDay <= outstation` is not satisfied.
 */
export function validateAdminMinRates(input: {
  local: unknown;
  multiDay: unknown;
  outstation: unknown;
}): RateCardValidationResult {
  const tiers: RateTierKey[] = ['local', 'multiDay', 'outstation'];
  const errors: Partial<Record<RateTierKey, RateFieldErrorCode>> = {};
  const values: Partial<DailyRateCard> = {};

  for (const tier of tiers) {
    const parsed = parseStrictInteger(input[tier]);
    if (parsed === null || parsed <= 0) {
      errors[tier] = 'invalid_integer';
    } else if (parsed < MIN_ADMIN_FLOOR_RATE) {
      errors[tier] = 'below_min';
    } else if (parsed > MAX_DAILY_RATE_CAP) {
      errors[tier] = 'above_max';
    } else {
      values[tier] = parsed;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const v = values as DailyRateCard;
  const advisoryOrderWarning = !(v.local <= v.multiDay && v.multiDay <= v.outstation);

  return {
    ok: true,
    errors: {},
    values: v,
    advisoryOrderWarning,
  };
}

/**
 * Builds an immutable booking `rateCardSnapshot` combining the selected driver's
 * effective daily rates (clamped >= Admin minimums) with standardized platform add-ons.
 */
export function buildDriverRateCardSnapshot(
  driver?: Partial<DriverSummary> | DriverRateCardSource | null,
  adminRateCard?: Partial<StandardRateCard> | null,
  capturedAt: string = new Date().toISOString()
): StandardRateCard {
  const baseCard: StandardRateCard = {
    ...DEFAULT_STANDARD_RATE_CARD,
    ...(adminRateCard || {}),
  };
  const floors = getAdminMinRates(baseCard);
  const resolved = resolveDriverRateCard(driver, floors);
  const overtimePerHour = baseCard.extraHourRate ?? OVERTIME_PER_HOUR;
  const foodAllowancePerDay = baseCard.foodAllowancePerDay ?? FOOD_ALLOWANCE_PER_DAY;

  return {
    ...baseCard,
    dailyRateLocal: resolved.local,
    multiDayDiscountDailyRate: resolved.multiDay,
    dailyRateOutstation: resolved.outstation,
    nightAllowance: NIGHT_CHARGE,
    outstationIncludedKmPerDay: 0,
    outstationExtraKmRate: 0,
    extraHourRate: overtimePerHour,
    foodAllowancePerDay,
    // V2 Sprint 1 explicit immutable snapshot fields
    local: resolved.local,
    multiDay: resolved.multiDay,
    outstation: resolved.outstation,
    overtimePerHour,
    capturedAt,
  };
}

export interface DailyRateTier {
  tier: RateTierKey;
  amount: number;
  /** True for the tier the customer's current trip would be billed at. */
  appliesToTrip: boolean;
}

/**
 * The driver's three live per-day rates in display order. Every amount is a positive number: missing
 * or invalid driver rates resolve to the Admin floor, so a profile can never show an empty price.
 */
export function buildDailyRateTiers(
  driver: DriverRateCardSource | Partial<DailyRateCard> | null | undefined,
  adminRateCard: Partial<StandardRateCard> | null | undefined,
  trip?: { tripType?: string; daysCount?: number; startDate?: string; date?: string; endDate?: string } | null
): DailyRateTier[] {
  const rates = resolveDriverRateCard(driver, getAdminMinRates(adminRateCard));
  let active: RateTierKey | null = null;
  if (trip) {
    const start = trip.startDate || trip.date;
    const days = trip.daysCount || (start ? calculateDaysCount(start, trip.endDate) : 1);
    active = days > 1 ? 'multiDay' : trip.tripType === 'outstation' ? 'outstation' : 'local';
  }
  return (['local', 'multiDay', 'outstation'] as const).map((tier) => ({
    tier,
    amount: rates[tier],
    appliesToTrip: tier === active,
  }));
}

/**
 * Returns the resolved per-day rate for the customer's selected trip type & duration.
 */
export function getResolvedDailyRateForTrip(
  driver: DriverRateCardSource | Partial<DailyRateCard> | null | undefined,
  adminRateCard: Partial<StandardRateCard> | null | undefined,
  options: { tripType?: 'local' | 'outstation'; daysCount?: number } = {}
): number {
  const resolved = resolveDriverRateCard(driver, getAdminMinRates(adminRateCard));
  if ((options.daysCount ?? 1) > 1) return resolved.multiDay;
  return options.tripType === 'outstation' ? resolved.outstation : resolved.local;
}
