import { Booking, OutstationHaltAgreement, TripDirection } from '../types';

export const HALT_NOTE_MAX_LENGTH = 120;

export function shouldShowHaltAgreement(params: {
  tripType?: 'local' | 'outstation';
  isMultiDay?: boolean;
  daysCount?: number;
}): boolean {
  return (
    params.tripType === 'outstation' ||
    Boolean(params.isMultiDay) ||
    (params.daysCount !== undefined && params.daysCount > 1)
  );
}

export function foodArrangementToHaltMeals(
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance'
): OutstationHaltAgreement['mealsArrangement'] {
  return foodArrangement === 'provided_by_customer' ? 'customer_provides' : 'allowance_500';
}

export function haltMealsToFoodArrangement(
  meals: OutstationHaltAgreement['mealsArrangement']
): 'allowance' | 'provided_by_customer' {
  return meals === 'customer_provides' ? 'provided_by_customer' : 'allowance';
}

export function tripDirectionToHaltReturn(
  direction?: TripDirection
): OutstationHaltAgreement['returnType'] {
  return direction === 'one_way' ? 'one_way_drop' : 'round_trip';
}

export function haltReturnToTripDirection(
  returnType: OutstationHaltAgreement['returnType']
): TripDirection {
  return returnType === 'one_way_drop' ? 'one_way' : 'round_trip';
}

export function createInitialHaltAgreement(params: {
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  tripDirection?: TripDirection;
  isMultiDay?: boolean;
  daysCount?: number;
}): OutstationHaltAgreement {
  const multiDay = Boolean(params.isMultiDay) || (params.daysCount ?? 1) > 1;
  return {
    mealsArrangement: foodArrangementToHaltMeals(params.foodArrangement),
    ...(multiDay ? { overnightStay: 'customer_arranges' as const } : {}),
    returnType: tripDirectionToHaltReturn(params.tripDirection),
    lockedAtAcceptance: false,
  };
}

export function normalizeHaltAgreement(
  input: OutstationHaltAgreement,
  options: { isMultiDay?: boolean; daysCount?: number; lockedAtAcceptance?: boolean } = {}
): OutstationHaltAgreement {
  const multiDay = Boolean(options.isMultiDay) || (options.daysCount ?? 1) > 1;
  const overnightNote = input.overnightHaltNote?.trim().slice(0, HALT_NOTE_MAX_LENGTH);
  const returnNote = input.returnTravelNote?.trim().slice(0, HALT_NOTE_MAX_LENGTH);

  const normalized: OutstationHaltAgreement = {
    mealsArrangement:
      input.mealsArrangement === 'customer_provides' ? 'customer_provides' : 'allowance_500',
    returnType: input.returnType === 'one_way_drop' ? 'one_way_drop' : 'round_trip',
    lockedAtAcceptance: Boolean(options.lockedAtAcceptance ?? input.lockedAtAcceptance),
  };

  if (multiDay || input.overnightStay) {
    normalized.overnightStay =
      input.overnightStay === 'driver_arranges' ? 'driver_arranges' : 'customer_arranges';
  }
  if (overnightNote) {
    normalized.overnightHaltNote = overnightNote;
  }
  if (normalized.returnType === 'one_way_drop' && returnNote) {
    normalized.returnTravelNote = returnNote;
  }
  return normalized;
}

export function isHaltAgreementLocked(booking: Partial<Booking> | null | undefined): boolean {
  if (!booking) return false;
  if (booking.haltAgreement?.lockedAtAcceptance) return true;
  return (
    booking.status === 'awaiting_confirmation_payment' ||
    booking.status === 'accepted' ||
    booking.status === 'in_progress' ||
    booking.status === 'completed'
  );
}

export function validateHaltAgreement(
  agreement: OutstationHaltAgreement | null | undefined,
  options: { isMultiDay?: boolean; daysCount?: number } = {}
): { valid: boolean; errorKey?: string } {
  if (!agreement) return { valid: true };
  const multiDay = Boolean(options.isMultiDay) || (options.daysCount ?? 1) > 1;
  if (multiDay && !agreement.overnightStay) {
    return { valid: false, errorKey: 'haltErrOvernightRequired' };
  }
  if (agreement.returnType === 'one_way_drop' && !(agreement.returnTravelNote || '').trim()) {
    return { valid: false, errorKey: 'haltErrReturnNoteRequired' };
  }
  return { valid: true };
}
