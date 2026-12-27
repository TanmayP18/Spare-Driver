/**
 * Travel Company Fleet Partner rules (V2.5 Spec 10, #23). Pure helpers, no Firestore access.
 *
 * The B2B model in short:
 * - One company runs many cars at once. The unit of conflict is therefore the car
 *   (`fleetVehicleId`), not the customer account.
 * - The incentive is volume based: from the 10th completed trip in an IST calendar month, the flat
 *   platform fee is waived for the rest of that month. The driver's advance is never reduced.
 * - Every figure in the monthly ledger is derived from the bookings themselves, so it can be
 *   recomputed and audited at any time.
 */
import type { Booking, DriverSummary, TransmissionType } from '../types';
import { ACTIVE_STATUSES } from './bookingLifecycleUtils';
import { evaluateTravelPoolEligibility } from './driverBoostUtils';
import { PLATFORM_FEE, resolveBookingDepositBreakdown } from './pricingUtils';
import { formatIsoToDisplay } from './scheduleUtils';
import { getEffectiveBookingPricing } from './tripExtensionUtils';
import { getTodayIST, normalizeBookingDateToIso } from './tripDateGateUtils';
import { GarageFuelType, GarageVehicleType, validateGarageCar } from './customerTrustUtils';

/** Completed trips in one IST calendar month after which the platform fee is waived. */
export const TRAVEL_VOLUME_WAIVER_MIN_TRIPS = 10;
/** Must match validLoyaltyWaiver() in firestore.rules. */
export const TRAVEL_VOLUME_WAIVER_REASON = 'travel_partner_monthly_volume';
/** Accepted business proofs. Aadhaar is never collected. */
export const BUSINESS_DOC_TYPES = ['visiting_card', 'shop_act_gumasta', 'gst_certificate'] as const;
export type BusinessDocType = (typeof BUSINESS_DOC_TYPES)[number];
/** Decoded size cap for the business document photo. */
export const MAX_BUSINESS_DOC_BYTES = 100 * 1024;

export const MAX_COMPANY_FIELD_LENGTH = 80;
export const MAX_FLEET_SIZE = 9999;
export const MAX_NICKNAME_LENGTH = 40;
export const MAX_BROADCAST_DRIVERS = 20;
export const MAX_BROADCAST_TITLE_LENGTH = 80;
export const MAX_BROADCAST_AREA_LENGTH = 120;
export const MAX_BROADCAST_NOTES_LENGTH = 300;

export type TravelCompanyStatus = 'pending' | 'approved' | 'rejected';

/** Company fields of `users/{uid}` for `role: 'travel_company'`. */
export interface TravelCompanyProfile {
  id: string;
  companyName: string;
  contactPersonName: string;
  cityArea: string;
  fleetSize: number;
  phone?: string;
  email?: string;
  travelCompanyVerified: boolean;
}

/** `travel_company_verifications/{uid}`: readable by its owner and Admin only. */
export interface TravelCompanyVerificationDoc {
  uid: string;
  companyName: string;
  contactPersonName: string;
  phone: string;
  cityArea: string;
  fleetSize: number;
  docType: BusinessDocType;
  photoUri: string;
  status: TravelCompanyStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

/** `users/{uid}/fleet_vehicles/{vehicleId}`: readable by its owner and Admin only. */
export interface FleetVehicle {
  id: string;
  carModel: string;
  registrationNumber: string;
  vehicleType: GarageVehicleType;
  transmission: TransmissionType;
  fuelType: GarageFuelType;
  nickname?: string;
}

/** Preferred drivers only, or every verified driver cleared for Outstation. */
export type FleetBroadcastAudience = 'preferred' | 'outstation_pool';

/** `fleet_broadcasts/{broadcastId}`: one convoy requirement. */
export interface FleetBroadcast {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  driversNeeded: number;
  carCount: number;
  /** YYYY-MM-DD, IST calendar dates. */
  startDate: string;
  endDate: string;
  pickupArea: string;
  dropArea: string;
  tripType: 'local' | 'outstation';
  notes: string;
  audience: FleetBroadcastAudience;
  targetDriverIds: string[];
  interestedDriverIds: string[];
  status: 'open' | 'closed';
  createdAt: string;
  updatedAt: string;
}

// --- IST calendar month --------------------------------------------------------------------

/**
 * The Asia/Kolkata calendar month (`YYYY-MM`) of an instant.
 * Timestamps are shifted to IST first, so 31 Jan 19:00 UTC counts as February. Date-only strings
 * (`2026-12-31`, `31 Dec 2026`) are already calendar dates and keep their written month.
 * Returns '' for unreadable input.
 */
export function getISTMonthKey(date: Date | string = new Date()): string {
  if (typeof date === 'string') {
    const raw = date.trim();
    if (!/^\d{4}-\d{2}-\d{2}T/.test(raw)) return normalizeBookingDateToIso(raw)?.slice(0, 7) ?? '';
    return getISTMonthKey(new Date(raw));
  }
  return date instanceof Date && Number.isFinite(date.getTime()) ? getTodayIST(date).slice(0, 7) : '';
}

/** `('2026-12', 1)` is `'2027-01'`. */
export function shiftMonthKey(monthKey: string, months: number): string {
  const [year, month] = String(monthKey ?? '').split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + months, 1));
  if (!Number.isFinite(shifted.getTime())) return monthKey;
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}

const completionStamp = (b: Partial<Booking>): string => b.completedAt || b.updatedAt || b.endDate || '';

/** Completed bookings of one company within one IST month, newest first. */
function completedInMonth(bookings: Partial<Booking>[], companyUid: string, monthKey: string): Partial<Booking>[] {
  const toMs = (b: Partial<Booking>) => {
    const stamp = completionStamp(b);
    return Date.parse(/T/.test(stamp) ? stamp : normalizeBookingDateToIso(stamp) ?? '') || 0;
  };
  return (bookings || [])
    .filter(
      (b) =>
        b?.status === 'completed' && b.customerId === companyUid && getISTMonthKey(completionStamp(b)) === monthKey,
    )
    .sort((a, b) => toMs(b) - toMs(a));
}

// --- Monthly volume waiver -------------------------------------------------------------------

export interface TravelVolumeWaiver {
  currentMonthKey: string;
  completedThisMonth: number;
  threshold: number;
  feeWaived: boolean;
  remainingForWaiver: number;
}

/**
 * Volume discount: with N completed trips this IST month, the platform fee is 0 when N >= 10.
 * The count restarts on the 1st of each month. Only completed trips count, so opening and
 * cancelling bookings cannot earn the waiver.
 */
export function evaluateTravelVolumeWaiver(
  bookings: Partial<Booking>[],
  companyUid: string,
  now: Date = new Date(),
): TravelVolumeWaiver {
  const currentMonthKey = getISTMonthKey(now);
  const completedThisMonth = completedInMonth(bookings, companyUid, currentMonthKey).length;
  return {
    currentMonthKey,
    completedThisMonth,
    threshold: TRAVEL_VOLUME_WAIVER_MIN_TRIPS,
    feeWaived: completedThisMonth >= TRAVEL_VOLUME_WAIVER_MIN_TRIPS,
    remainingForWaiver: Math.max(0, TRAVEL_VOLUME_WAIVER_MIN_TRIPS - completedThisMonth),
  };
}

// --- Multi-car dispatch ----------------------------------------------------------------------

/**
 * True only when this same car already has a live booking on an overlapping calendar day.
 * Closed intervals overlap when startA <= endB and startB <= endA. Different cars never conflict,
 * which is what allows several dispatches on one date.
 */
export function hasOverlappingFleetVehicleBooking(
  activeBookings: Partial<Booking>[],
  fleetVehicleId: string,
  startDate: string,
  endDate: string,
): boolean {
  const start = normalizeBookingDateToIso(startDate);
  if (!fleetVehicleId || !start) return false;
  const lastDay = (first: string, last?: string) => {
    const end = normalizeBookingDateToIso(last);
    return end && end > first ? end : first; // an end before the start still keeps the first day busy
  };
  const end = lastDay(start, endDate);
  return (activeBookings || []).some((b) => {
    if (b?.fleetVehicleId !== fleetVehicleId || !ACTIVE_STATUSES.includes(b.status ?? '')) return false;
    const otherStart = normalizeBookingDateToIso(b.startDate) ?? normalizeBookingDateToIso(b.date);
    if (!otherStart) return false;
    const otherEnd = lastDay(otherStart, b.endDate);
    return start <= otherEnd && otherStart <= end;
  });
}

/** `Toyota Innova · MH 09 AB 1234` */
export const formatFleetCar = (car: { carModel?: string; registrationNumber?: string }): string =>
  [car.carModel, car.registrationNumber].filter(Boolean).join(' · ');

export type FleetVehicleErrorKey = 'garageErrModel' | 'garageErrPlate' | 'garageErrOptions' | 'garageErrDuplicate';

/** Validates and normalizes a fleet car against the rest of the garage. */
export function validateFleetVehicle(
  input: Partial<FleetVehicle>,
  existing: FleetVehicle[] = [],
): { ok: true; vehicle: Omit<FleetVehicle, 'id'> } | { ok: false; errorKey: FleetVehicleErrorKey } {
  const check = validateGarageCar({ ...input, id: 'x' });
  if (!check.ok) return { ok: false, errorKey: check.errorKey as FleetVehicleErrorKey };
  const { carModel, registrationNumber, vehicleType, transmission, fuelType } = check.car;
  if (existing.some((c) => c.id !== input.id && c.registrationNumber === registrationNumber)) {
    return { ok: false, errorKey: 'garageErrDuplicate' };
  }
  const nickname = String(input.nickname ?? '').trim().slice(0, MAX_NICKNAME_LENGTH);
  return {
    ok: true,
    vehicle: { carModel, registrationNumber, vehicleType, transmission, fuelType, ...(nickname ? { nickname } : {}) },
  };
}

// --- Settlement ledger -----------------------------------------------------------------------

export interface LedgerRow {
  bookingId: string;
  dateLabel: string;
  carSummary: string;
  driverName: string;
  tripFare: number;
  advancePaid: number;
  platformFee: number;
  feeWaived: boolean;
  driverBalance: number;
}

export interface LedgerTotals {
  tripCount: number;
  totalFare: number;
  totalAdvancesPaid: number;
  totalPlatformFees: number;
  totalFeeSavings: number;
  totalDriverBalances: number;
  /** Everything the company paid: advances + platform fees + direct balances. */
  totalAgencyOutlay: number;
}

/**
 * The company's settlement for one IST month, newest trip first.
 * For each trip: driverBalance = tripFare - advancePaid, and
 * outlay = tripFare + platformFee, because the fee is charged on top of the fare.
 */
export function computeMonthlySettlementLedger(
  bookings: Partial<Booking>[],
  companyUid: string,
  monthKey: string,
): { rows: LedgerRow[]; totals: LedgerTotals } {
  const rows = completedInMonth(bookings, companyUid, monthKey).map((b): LedgerRow => {
    const deposit = resolveBookingDepositBreakdown(b);
    // The final settlement also holds overtime; trips completed before it existed use the agreed fare.
    const tripFare = b.finalSettlement?.grossTotal ?? getEffectiveBookingPricing(b).effectiveTotal;
    const start = normalizeBookingDateToIso(b.startDate) ?? normalizeBookingDateToIso(b.date);
    const end = normalizeBookingDateToIso(b.endDate);
    const startLabel = start ? formatIsoToDisplay(start) : b.date ?? '';
    return {
      bookingId: b.id ?? '',
      dateLabel: start && end && end > start ? `${startLabel} – ${formatIsoToDisplay(end)}` : startLabel,
      carSummary: formatFleetCar({ carModel: b.carModel, registrationNumber: b.carRegistrationNumber }),
      driverName: b.driverSummary?.name ?? '',
      tripFare,
      advancePaid: deposit.driverSettlementAdvance,
      platformFee: deposit.platformFee,
      feeWaived: b.platformFeeWaived === true,
      driverBalance: Math.max(0, tripFare - deposit.driverSettlementAdvance),
    };
  });
  const sum = (pick: (row: LedgerRow) => number) => rows.reduce((total, row) => total + pick(row), 0);
  const totalAdvancesPaid = sum((r) => r.advancePaid);
  const totalPlatformFees = sum((r) => r.platformFee);
  const totalDriverBalances = sum((r) => r.driverBalance);
  return {
    rows,
    totals: {
      tripCount: rows.length,
      totalFare: sum((r) => r.tripFare),
      totalAdvancesPaid,
      totalPlatformFees,
      totalFeeSavings: sum((r) => (r.feeWaived ? PLATFORM_FEE : 0)),
      totalDriverBalances,
      totalAgencyOutlay: totalAdvancesPaid + totalPlatformFees + totalDriverBalances,
    },
  };
}

// --- Validation ------------------------------------------------------------------------------

type Validation = { valid: true } | { valid: false; errorKey: string };
const fail = (errorKey: string): Validation => ({ valid: false, errorKey });
const textOk = (value: unknown, max: number, min = 1): boolean => {
  const text = String(value ?? '').trim();
  return text.length >= min && text.length <= max;
};
const isWholeInRange = (value: unknown, min: number, max: number): boolean =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export interface TravelCompanyOnboardingInput {
  companyName?: string;
  contactPersonName?: string;
  cityArea?: string;
  fleetSize?: number;
  docType?: string | null;
  docPhotoUri?: string | null;
}

/** Business details and one business document. `errorKey` is a translation key. */
export function validateTravelCompanyOnboarding(input: TravelCompanyOnboardingInput): Validation {
  if (!textOk(input?.companyName, MAX_COMPANY_FIELD_LENGTH, 2)) return fail('tcErrCompanyName');
  if (!textOk(input.contactPersonName, MAX_COMPANY_FIELD_LENGTH, 2)) return fail('tcErrContactName');
  if (!textOk(input.cityArea, MAX_COMPANY_FIELD_LENGTH, 2)) return fail('tcErrCity');
  if (!isWholeInRange(input.fleetSize, 1, MAX_FLEET_SIZE)) return fail('tcErrFleetSize');
  if (!(BUSINESS_DOC_TYPES as readonly unknown[]).includes(input.docType)) return fail('tcErrDocType');
  if (!String(input.docPhotoUri ?? '').trim()) return fail('tcErrDocPhoto');
  return { valid: true };
}

export interface FleetBroadcastInput {
  title?: string;
  driversNeeded?: number;
  /** YYYY-MM-DD */
  startDate?: string;
  endDate?: string;
  pickupArea?: string;
  dropArea?: string;
  tripType?: string;
}

/** Convoy requirement: 1 to 20 drivers, real IST dates that are not over, and both areas. */
export function validateFleetBroadcast(input: FleetBroadcastInput, now: Date = new Date()): Validation {
  if (!textOk(input?.title, MAX_BROADCAST_TITLE_LENGTH)) return fail('fbErrTitle');
  if (!isWholeInRange(input.driversNeeded, 1, MAX_BROADCAST_DRIVERS)) return fail('fbErrDrivers');
  const start = normalizeBookingDateToIso(input.startDate);
  const end = normalizeBookingDateToIso(input.endDate);
  if (!start || !end || end < start || start < getTodayIST(now)) return fail('fbErrDates');
  if (!textOk(input.pickupArea, MAX_BROADCAST_AREA_LENGTH) || !textOk(input.dropArea, MAX_BROADCAST_AREA_LENGTH)) {
    return fail('fbErrAreas');
  }
  if (input.tripType !== 'local' && input.tripType !== 'outstation') return fail('fbErrTripType');
  return { valid: true };
}

/**
 * Travel Agency Pool membership for a driver in search results. Uses the same rule as
 * `evaluateDriverBoostStatus().travelAgencyPool`. Without a stored completion rate it is derived
 * from the trip counters; a driver with no history has nothing against them (100%).
 */
export function isTravelPoolDriver(
  driver: Pick<DriverSummary, 'verificationStatus' | 'outstationCleared'> &
    Partial<Pick<DriverSummary, 'completionRate' | 'completedTrips' | 'cancelledTrips'>>,
): boolean {
  const completed = Number(driver.completedTrips) || 0;
  const handled = completed + (Number(driver.cancelledTrips) || 0);
  const stored = driver.completionRate;
  const rate =
    typeof stored === 'number' && Number.isFinite(stored)
      ? stored > 1
        ? stored
        : stored * 100
      : handled > 0
      ? (completed / handled) * 100
      : 100;
  return evaluateTravelPoolEligibility({
    isVerified: driver.verificationStatus === 'verified',
    outstationCleared: driver.outstationCleared === true,
    completionRatePercent: Math.round(rate),
  }).eligible;
}

/** Open broadcasts this driver may answer: verified, trip not over, targeted, and gate cleared. */
export function filterBroadcastsForDriver(
  broadcasts: FleetBroadcast[],
  driver: { id: string; isVerified: boolean; outstationCleared: boolean; avoidedCompanyIds?: ReadonlySet<string> },
  now: Date = new Date(),
): FleetBroadcast[] {
  if (!driver.isVerified) return [];
  const today = getTodayIST(now);
  return broadcasts.filter(
    (b) =>
      b.status === 'open' &&
      b.endDate >= today &&
      !driver.avoidedCompanyIds?.has(b.companyId) &&
      (b.audience === 'preferred' ? b.targetDriverIds.includes(driver.id) : driver.outstationCleared) &&
      (b.tripType !== 'outstation' || driver.outstationCleared),
  );
}
