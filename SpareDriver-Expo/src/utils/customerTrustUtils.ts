/** Customer trust tiers and My Garage (V2.5 Spec 6, #16). Pure helpers, no Firestore access. */
import type { TransmissionType, VehicleType } from '../types';

export const TRUSTED_REGULAR_MIN_TRIPS = 2;
export const TRUSTED_REGULAR_MIN_RATING = 4.0;
export const MAX_SAVED_GARAGE_CARS = 10;
export const MAX_GARAGE_CAR_MODEL_LENGTH = 60;
export const MAX_DEFAULT_PICKUP_AREA_LENGTH = 120;
/** Decoded size cap for the RC / DL photo. */
export const MAX_OWNER_DOC_PHOTO_BYTES = 100 * 1024;

export type GarageFuelType = 'petrol' | 'diesel' | 'cng' | 'ev' | 'hybrid';
export type GarageVehicleType = 'hatchback' | 'sedan' | 'suv' | 'muv' | 'luxury';

export const GARAGE_FUEL_TYPES: GarageFuelType[] = ['petrol', 'diesel', 'cng', 'ev', 'hybrid'];
export const GARAGE_TRANSMISSIONS: TransmissionType[] = ['manual', 'automatic'];
export const GARAGE_VEHICLE_TYPES: GarageVehicleType[] = ['hatchback', 'sedan', 'suv', 'muv', 'luxury'];

export interface SavedGarageCar {
  id: string;
  carModel: string;
  registrationNumber: string;
  fuelType: GarageFuelType;
  transmission: TransmissionType;
  vehicleType: GarageVehicleType;
  defaultPickupArea?: string;
  isDefault?: boolean;
}

export type OwnerDocType = 'vehicle_rc' | 'driving_licence';
export type OwnerVerificationStatus = 'pending' | 'approved' | 'rejected';

/** `customer_verifications/{uid}`: readable by its owner and Admin only. */
export interface CustomerVerificationDoc {
  uid: string;
  docType: OwnerDocType;
  photoUri: string;
  vehicleNumber?: string;
  status: OwnerVerificationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

// --- Trust tiers -------------------------------------------------------------------------

export type CustomerTrustBadge = 'phone_verified' | 'verified_owner' | 'trusted_regular';

export interface CustomerTrustTiers {
  phoneVerified: boolean;
  isVerifiedOwner: boolean;
  isTrustedRegular: boolean;
  highestLevel: 1 | 2 | 3;
  earnedBadges: CustomerTrustBadge[];
}

export function evaluateCustomerTrustTiers(input: {
  phoneVerified?: boolean | null;
  customerOwnerVerified?: boolean | null;
  completedTripsCount?: number | null;
  averageRating?: number | null;
}): CustomerTrustTiers {
  const phoneVerified = input.phoneVerified === true;
  const isVerifiedOwner = input.customerOwnerVerified === true;
  const isTrustedRegular =
    (Number(input.completedTripsCount) || 0) >= TRUSTED_REGULAR_MIN_TRIPS &&
    (Number(input.averageRating) || 0) >= TRUSTED_REGULAR_MIN_RATING;
  const earnedBadges: CustomerTrustBadge[] = [];
  if (phoneVerified) earnedBadges.push('phone_verified');
  if (isVerifiedOwner) earnedBadges.push('verified_owner');
  if (isTrustedRegular) earnedBadges.push('trusted_regular');
  return {
    phoneVerified,
    isVerifiedOwner,
    isTrustedRegular,
    highestLevel: isTrustedRegular ? 3 : isVerifiedOwner ? 2 : 1,
    earnedBadges,
  };
}

/** Sign-up requires a mobile OTP; accounts older than the `phoneVerified` flag only have the number. */
export function isCustomerPhoneVerified(
  profile: { phone?: string | null; phoneVerified?: boolean | null } | null | undefined
): boolean {
  if (!profile || profile.phoneVerified === false) return false;
  const digits = String(profile.phone ?? '').replace(/\D/g, '');
  return profile.phoneVerified === true || /^[6-9]\d{9}$/.test(digits.slice(-10));
}

// --- Registration numbers ----------------------------------------------------------------

/** State series, e.g. MH 09 AB 1234. */
const STATE_PLATE = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/;
/** Bharat series, e.g. 22 BH 1234 AA. */
const BHARAT_PLATE = /^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/;

const compactPlate = (input: string | null | undefined): string =>
  String(input ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** `mh 09 ab 1234` becomes `MH 09 AB 1234`. Unrecognised input is only uppercased and cleaned. */
export function formatIndianRegistrationNumber(input: string | null | undefined): string {
  const compact = compactPlate(input);
  if (!isValidIndianRegistrationNumber(input)) return compact;
  const match = STATE_PLATE.exec(compact) ?? BHARAT_PLATE.exec(compact);
  return match ? match.slice(1).filter(Boolean).join(' ') : compact;
}

export function isValidIndianRegistrationNumber(input: string | null | undefined): boolean {
  const compact = compactPlate(input);
  return (
    compact.length >= 6 &&
    compact.length <= 12 &&
    (STATE_PLATE.test(compact) || BHARAT_PLATE.test(compact))
  );
}

// --- My Garage ---------------------------------------------------------------------------

export type GarageCarErrorKey = 'garageErrModel' | 'garageErrPlate' | 'garageErrOptions' | 'garageErrPickup';

export type GarageCarValidation =
  | { ok: true; car: SavedGarageCar }
  | { ok: false; errorKey: GarageCarErrorKey };

/** Validates and normalizes a garage entry. */
export function validateGarageCar(car: Partial<SavedGarageCar> | null | undefined): GarageCarValidation {
  const carModel = String(car?.carModel ?? '').trim().replace(/\s+/g, ' ');
  if (!carModel || carModel.length > MAX_GARAGE_CAR_MODEL_LENGTH) return { ok: false, errorKey: 'garageErrModel' };
  if (!isValidIndianRegistrationNumber(car?.registrationNumber)) return { ok: false, errorKey: 'garageErrPlate' };
  if (
    !GARAGE_FUEL_TYPES.includes(car?.fuelType as GarageFuelType) ||
    !GARAGE_TRANSMISSIONS.includes(car?.transmission as TransmissionType) ||
    !GARAGE_VEHICLE_TYPES.includes(car?.vehicleType as GarageVehicleType)
  ) {
    return { ok: false, errorKey: 'garageErrOptions' };
  }
  const defaultPickupArea = String(car?.defaultPickupArea ?? '').trim();
  if (defaultPickupArea.length > MAX_DEFAULT_PICKUP_AREA_LENGTH) return { ok: false, errorKey: 'garageErrPickup' };
  return {
    ok: true,
    car: {
      id: String(car?.id ?? ''),
      carModel,
      registrationNumber: formatIndianRegistrationNumber(car?.registrationNumber),
      fuelType: car!.fuelType as GarageFuelType,
      transmission: car!.transmission as TransmissionType,
      vehicleType: car!.vehicleType as GarageVehicleType,
      ...(defaultPickupArea ? { defaultPickupArea } : {}),
      isDefault: car?.isDefault === true,
    },
  };
}

/** Keeps exactly one default (the first car when none is marked) and lists it first. */
function withSingleDefault(cars: SavedGarageCar[], preferredId?: string): SavedGarageCar[] {
  const defaultId =
    cars.find((c) => c.id === preferredId)?.id ?? cars.find((c) => c.isDefault)?.id ?? cars[0]?.id;
  return cars
    .map((c) => ({ ...c, isDefault: c.id === defaultId }))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

/** Drops malformed entries from stored data and caps the list. */
export function sanitizeGarage(raw: unknown): SavedGarageCar[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const cars: SavedGarageCar[] = [];
  for (const entry of raw) {
    const check = validateGarageCar(entry);
    if (!check.ok || !check.car.id || seen.has(check.car.id)) continue;
    seen.add(check.car.id);
    cars.push(check.car);
  }
  return withSingleDefault(cars.slice(0, MAX_SAVED_GARAGE_CARS));
}

export type GarageUpsertResult =
  | { ok: true; cars: SavedGarageCar[] }
  | { ok: false; errorKey: 'garageErrFull' | 'garageErrDuplicate' };

/** Adds a validated car, or replaces the one with the same id. */
export function upsertGarageCar(cars: SavedGarageCar[], car: SavedGarageCar): GarageUpsertResult {
  const isNew = !cars.some((c) => c.id === car.id);
  if (isNew && cars.length >= MAX_SAVED_GARAGE_CARS) return { ok: false, errorKey: 'garageErrFull' };
  if (cars.some((c) => c.id !== car.id && c.registrationNumber === car.registrationNumber)) {
    return { ok: false, errorKey: 'garageErrDuplicate' };
  }
  const next = isNew ? [...cars, car] : cars.map((c) => (c.id === car.id ? car : c));
  return { ok: true, cars: withSingleDefault(next, car.isDefault ? car.id : undefined) };
}

export const removeGarageCar = (cars: SavedGarageCar[], id: string): SavedGarageCar[] =>
  withSingleDefault(cars.filter((c) => c.id !== id));

export const setDefaultGarageCar = (cars: SavedGarageCar[], id: string): SavedGarageCar[] =>
  withSingleDefault(cars, id);

/** Bookings price SUVs and MUVs as one category. */
export const garageVehicleTypeToBooking = (type: GarageVehicleType): VehicleType =>
  type === 'suv' || type === 'muv' ? 'suv_muv' : type;
