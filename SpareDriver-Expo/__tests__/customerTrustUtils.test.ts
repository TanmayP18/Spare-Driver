jest.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));

import {
  MAX_SAVED_GARAGE_CARS,
  SavedGarageCar,
  evaluateCustomerTrustTiers,
  formatIndianRegistrationNumber,
  garageVehicleTypeToBooking,
  isCustomerPhoneVerified,
  isValidIndianRegistrationNumber,
  removeGarageCar,
  sanitizeGarage,
  setDefaultGarageCar,
  upsertGarageCar,
  validateGarageCar,
} from '../src/utils/customerTrustUtils';
import { buildEmergencyContactWhatsAppUrl } from '../src/utils/safetySuiteUtils';

const car = (n: number, over: Partial<SavedGarageCar> = {}): SavedGarageCar => ({
  id: `car_${n}`,
  carModel: 'Hyundai Creta',
  registrationNumber: `MH 09 AB ${1000 + n}`,
  fuelType: 'petrol',
  transmission: 'manual',
  vehicleType: 'suv',
  isDefault: false,
  ...over,
});

describe('evaluateCustomerTrustTiers', () => {
  test.each([
    [1, 4.5, false],
    [2, 3.9, false],
    [2, 4.0, true],
  ])('%i trips at %f stars: Trusted Regular = %s', (completedTripsCount, averageRating, expected) => {
    expect(evaluateCustomerTrustTiers({ completedTripsCount, averageRating }).isTrustedRegular).toBe(expected);
  });

  test('Level 1 is the default', () => {
    expect(evaluateCustomerTrustTiers({ phoneVerified: true })).toMatchObject({
      highestLevel: 1,
      earnedBadges: ['phone_verified'],
    });
  });

  test('Level 2 needs the Admin flag', () => {
    expect(evaluateCustomerTrustTiers({ phoneVerified: true, customerOwnerVerified: true })).toMatchObject({
      highestLevel: 2,
      isVerifiedOwner: true,
      earnedBadges: ['phone_verified', 'verified_owner'],
    });
  });

  test('phone status falls back to the stored number for older accounts', () => {
    expect(isCustomerPhoneVerified({ phone: '+91 98765 43210' })).toBe(true);
    expect(isCustomerPhoneVerified({ phone: '9876543210', phoneVerified: false })).toBe(false);
    expect(isCustomerPhoneVerified({ phone: '' })).toBe(false);
  });
});

describe('registration numbers', () => {
  test.each([
    ['mh09ab1234', 'MH 09 AB 1234'],
    [' mh-09-ab-1234 ', 'MH 09 AB 1234'],
    ['22bh1234aa', '22 BH 1234 AA'],
  ])('%s becomes %s', (input, expected) => {
    expect(formatIndianRegistrationNumber(input)).toBe(expected);
    expect(isValidIndianRegistrationNumber(input)).toBe(true);
  });

  test.each(['', 'hello', '1234', '123412341234', null])('rejects %p', (input) => {
    expect(isValidIndianRegistrationNumber(input)).toBe(false);
  });
});

describe('My Garage', () => {
  test('validates and normalizes a car', () => {
    const check = validateGarageCar(car(1, { carModel: '  Hyundai   Creta ', registrationNumber: 'mh09ab1234' }));
    expect(check).toMatchObject({ ok: true, car: { carModel: 'Hyundai Creta', registrationNumber: 'MH 09 AB 1234' } });
  });

  test.each([
    [{ carModel: ' ' }, 'garageErrModel'],
    [{ registrationNumber: 'xyz' }, 'garageErrPlate'],
    [{ fuelType: 'coal' as any }, 'garageErrOptions'],
    [{ defaultPickupArea: 'x'.repeat(121) }, 'garageErrPickup'],
  ])('rejects %p', (over, errorKey) => {
    expect(validateGarageCar(car(1, over))).toEqual({ ok: false, errorKey });
  });

  test('holds at most 10 cars, but a full garage can still be edited', () => {
    const full = Array.from({ length: MAX_SAVED_GARAGE_CARS }, (_, i) => car(i));
    expect(MAX_SAVED_GARAGE_CARS).toBe(10);
    expect(upsertGarageCar(full, car(99))).toEqual({ ok: false, errorKey: 'garageErrFull' });
    expect(upsertGarageCar(full, car(3, { carModel: 'Kia Seltos' })).ok).toBe(true);
    expect(sanitizeGarage([...full, car(99)])).toHaveLength(10);
  });

  test('rejects a second car with the same number', () => {
    expect(upsertGarageCar([car(1)], car(2, { registrationNumber: car(1).registrationNumber }))).toEqual({
      ok: false,
      errorKey: 'garageErrDuplicate',
    });
  });

  test('always keeps exactly one default', () => {
    const defaults = (cars: SavedGarageCar[]) => cars.filter((c) => c.isDefault).map((c) => c.id);
    const cars = setDefaultGarageCar([car(1), car(2), car(3)], 'car_2');
    expect(defaults(cars)).toEqual(['car_2']);
    expect(defaults(removeGarageCar(cars, 'car_2'))).toHaveLength(1);
    expect(removeGarageCar([car(1)], 'car_1')).toEqual([]);
  });

  test('ignores malformed stored entries', () => {
    expect(sanitizeGarage([null, { id: 'x' }, car(1)])).toHaveLength(1);
    expect(sanitizeGarage('nope')).toEqual([]);
  });

  test('SUV and MUV map to the booking category', () => {
    expect(garageVehicleTypeToBooking('muv')).toBe('suv_muv');
    expect(garageVehicleTypeToBooking('sedan')).toBe('sedan');
  });
});

describe('emergency WhatsApp message', () => {
  const share = {
    emergencyContact: { name: 'Asha', phone: '9876543210' },
    driverName: 'Ravi',
    carSummary: 'Hyundai Creta',
    language: 'en' as const,
  };
  const textOf = (url: string | null) => decodeURIComponent(url!.split('?text=')[1]);

  test('includes the car number when the booking has one', () => {
    const text = textOf(buildEmergencyContactWhatsAppUrl({ ...share, carRegistrationNumber: 'MH 09 AB 1234' } as any));
    expect(text).toContain('Hyundai Creta · MH 09 AB 1234');
  });

  test('older bookings without a number still work', () => {
    const text = textOf(buildEmergencyContactWhatsAppUrl(share as any));
    expect(text).toContain('Hyundai Creta');
    expect(text).not.toContain('undefined');
  });
});
