import type { Booking, Review } from '../src/types';
import {
  FleetBroadcast,
  FleetVehicle,
  TRAVEL_VOLUME_WAIVER_MIN_TRIPS,
  TRAVEL_VOLUME_WAIVER_REASON,
  computeMonthlySettlementLedger,
  evaluateTravelVolumeWaiver,
  filterBroadcastsForDriver,
  getISTMonthKey,
  hasOverlappingFleetVehicleBooking,
  isTravelPoolDriver,
  shiftMonthKey,
  validateFleetBroadcast,
  validateFleetVehicle,
  validateTravelCompanyOnboarding,
} from '../src/utils/travelCompanyUtils';
import { calculateConfirmationDepositBreakdown } from '../src/utils/pricingUtils';
import { applyUniqueCustomerTierFloor, summarizeDriverTripActivity } from '../src/utils/reputationEngine';
import { summarizeDriverRating } from '../src/utils/driverReviewRatings';

const CO = 'company-1';
const NOW = new Date('2026-12-27T06:00:00.000Z');

const trip = (n: number, extra: Partial<Booking> = {}): Partial<Booking> => ({
  id: `b${n}`,
  customerId: CO,
  driverId: `d${n}`,
  status: 'completed',
  completedAt: '2026-12-10T08:00:00.000Z',
  date: '10 Dec 2026',
  startDate: '10 Dec 2026',
  estimatedRate: 1200,
  agreedPrice: 1200,
  carModel: 'Innova Crysta',
  carRegistrationNumber: 'MH 09 AB 1234',
  ...extra,
});
const trips = (count: number, extra: Partial<Booking> = {}) => Array.from({ length: count }, (_, i) => trip(i, extra));

describe('IST month key', () => {
  it('uses the Asia/Kolkata calendar month at the boundary', () => {
    expect(getISTMonthKey('2026-11-30T18:29:59.000Z')).toBe('2026-11');
    expect(getISTMonthKey('2026-11-30T18:30:00.000Z')).toBe('2026-12');
    expect(getISTMonthKey('31 Dec 2026')).toBe('2026-12');
    expect(getISTMonthKey('nonsense')).toBe('');
  });
  it('steps across years', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
  });
});

describe('monthly volume waiver', () => {
  it.each([
    [0, false, 10],
    [9, false, 1],
    [10, true, 0],
    [14, true, 0],
  ])('%i completed trips gives feeWaived=%s', (count, feeWaived, remainingForWaiver) => {
    const result = evaluateTravelVolumeWaiver(trips(count), CO, NOW);
    expect(result).toMatchObject({ completedThisMonth: count, feeWaived, remainingForWaiver, currentMonthKey: '2026-12' });
  });
  it('ignores previous months, other companies, and trips that were not completed', () => {
    const mixed = [
      ...trips(9),
      ...trips(5, { completedAt: '2026-11-20T08:00:00.000Z' }),
      ...trips(5, { customerId: 'someone-else' }),
      ...trips(5, { status: 'cancelled_by_customer' }),
      ...trips(5, { status: 'in_progress' }),
    ];
    expect(evaluateTravelVolumeWaiver(mixed, CO, NOW).completedThisMonth).toBe(9);
    expect(evaluateTravelVolumeWaiver(trips(12), CO, new Date('2027-01-02T06:00:00.000Z')).feeWaived).toBe(false);
  });
  it('waives only the platform fee; the driver advance stays 200', () => {
    expect(calculateConfirmationDepositBreakdown(1200, { platformFeeWaived: true })).toMatchObject({
      platformFee: 0,
      driverSettlementAdvance: 200,
      totalDeposit: 200,
    });
    expect(TRAVEL_VOLUME_WAIVER_MIN_TRIPS).toBe(10);
    expect(TRAVEL_VOLUME_WAIVER_REASON).toBe('travel_partner_monthly_volume');
  });
});

describe('fleet vehicle overlap', () => {
  const carA = (status: Booking['status']) => [
    trip(1, { fleetVehicleId: 'A', status, startDate: '28 Dec 2026', endDate: '30 Dec 2026' }),
  ];
  it('allows a different car on the same dates', () => {
    expect(hasOverlappingFleetVehicleBooking(carA('accepted'), 'B', '28 Dec 2026', '30 Dec 2026')).toBe(false);
  });
  it.each(['requested', 'negotiating', 'awaiting_confirmation_payment', 'accepted', 'in_progress'] as const)(
    'blocks the same car on overlapping dates while %s',
    (status) => {
      expect(hasOverlappingFleetVehicleBooking(carA(status), 'A', '30 Dec 2026', '31 Dec 2026')).toBe(true);
      expect(hasOverlappingFleetVehicleBooking(carA(status), 'A', '2026-12-29', '2026-12-29')).toBe(true);
    },
  );
  it('allows the same car on other dates', () => {
    expect(hasOverlappingFleetVehicleBooking(carA('accepted'), 'A', '31 Dec 2026', '31 Dec 2026')).toBe(false);
  });
  it.each(['completed', 'cancelled_by_customer', 'cancelled_by_driver', 'rejected'] as const)(
    'frees the car once the trip is %s',
    (status) => {
      expect(hasOverlappingFleetVehicleBooking(carA(status), 'A', '28 Dec 2026', '30 Dec 2026')).toBe(false);
    },
  );
});

describe('monthly settlement ledger', () => {
  const deposit = (fee: number) => ({
    platformFeeAmount: fee,
    driverSettlementAmount: 200,
    confirmationDepositAmount: 200 + fee,
  });
  const ledger = computeMonthlySettlementLedger(
    [
      trip(1, { ...deposit(10), completedAt: '2026-12-05T08:00:00.000Z' }),
      trip(2, { ...deposit(0), platformFeeWaived: true, agreedPrice: 2200, completedAt: '2026-12-20T08:00:00.000Z' }),
      trip(3, { ...deposit(10), completedAt: '2026-11-05T08:00:00.000Z' }),
      trip(4, { ...deposit(10), status: 'accepted' }),
    ],
    CO,
    '2026-12',
  );
  it('lists only this month, newest first, with car and plate', () => {
    expect(ledger.rows.map((r) => r.bookingId)).toEqual(['b2', 'b1']);
    expect(ledger.rows[0].carSummary).toBe('Innova Crysta · MH 09 AB 1234');
    expect(ledger.rows[0]).toMatchObject({ tripFare: 2200, advancePaid: 200, platformFee: 0, feeWaived: true, driverBalance: 2000 });
    expect(ledger.rows[1]).toMatchObject({ tripFare: 1200, advancePaid: 200, platformFee: 10, feeWaived: false, driverBalance: 1000 });
  });
  it('adds up totals and waiver savings', () => {
    expect(ledger.totals).toMatchObject({
      tripCount: 2,
      totalAdvancesPaid: 400,
      totalPlatformFees: 10,
      totalFeeSavings: 10,
      totalDriverBalances: 3000,
      totalAgencyOutlay: 3410,
    });
  });
  it('is empty for a month without trips', () => {
    const empty = computeMonthlySettlementLedger(trips(3), CO, '2026-10');
    expect(empty.rows).toEqual([]);
    expect(empty.totals.totalAgencyOutlay).toBe(0);
  });
});

describe('validators', () => {
  const company = {
    companyName: 'Panchganga Travels',
    contactPersonName: 'Asha',
    cityArea: 'Kolhapur',
    fleetSize: 4,
    docType: 'gst_certificate' as const,
    docPhotoUri: 'data:image/jpeg;base64,AAAA',
  };
  it('accepts complete onboarding and names the first problem otherwise', () => {
    expect(validateTravelCompanyOnboarding(company)).toEqual({ valid: true });
    const cases: [object, string][] = [
      [{ companyName: ' ' }, 'tcErrCompanyName'],
      [{ contactPersonName: '' }, 'tcErrContactName'],
      [{ cityArea: '' }, 'tcErrCity'],
      [{ fleetSize: 0 }, 'tcErrFleetSize'],
      [{ fleetSize: 1.5 }, 'tcErrFleetSize'],
      [{ docType: 'aadhaar' }, 'tcErrDocType'],
      [{ docPhotoUri: null }, 'tcErrDocPhoto'],
    ];
    for (const [change, errorKey] of cases) {
      expect(validateTravelCompanyOnboarding({ ...company, ...change } as any)).toEqual({ valid: false, errorKey });
    }
  });

  const need = {
    title: 'Wedding convoy',
    driversNeeded: 5,
    startDate: '2026-12-30',
    endDate: '2026-12-31',
    pickupArea: 'Kolhapur',
    dropArea: 'Pune',
    tripType: 'outstation' as const,
  };
  it('accepts a complete broadcast and rejects bad ones', () => {
    expect(validateFleetBroadcast(need, NOW)).toEqual({ valid: true });
    const cases: [object, string][] = [
      [{ title: '' }, 'fbErrTitle'],
      [{ driversNeeded: 0 }, 'fbErrDrivers'],
      [{ driversNeeded: 21 }, 'fbErrDrivers'],
      [{ endDate: '2026-12-29' }, 'fbErrDates'],
      [{ startDate: '2026-12-26' }, 'fbErrDates'],
      [{ pickupArea: '' }, 'fbErrAreas'],
      [{ dropArea: '' }, 'fbErrAreas'],
      [{ tripType: 'space' }, 'fbErrTripType'],
    ];
    for (const [change, errorKey] of cases) {
      expect(validateFleetBroadcast({ ...need, ...change } as any, NOW)).toEqual({ valid: false, errorKey });
    }
  });

  it('formats the number plate and refuses a duplicate car', () => {
    const input = {
      carModel: 'Ertiga',
      registrationNumber: 'mh09ab1234',
      vehicleType: 'suv',
      transmission: 'manual',
      fuelType: 'cng',
      nickname: ' Blue ',
    } as Partial<FleetVehicle>;
    const result = validateFleetVehicle(input);
    expect(result).toMatchObject({ ok: true, vehicle: { registrationNumber: 'MH 09 AB 1234', nickname: 'Blue' } });
    const saved = { id: 'v1', ...(result as any).vehicle } as FleetVehicle;
    expect(validateFleetVehicle(input, [saved])).toEqual({ ok: false, errorKey: 'garageErrDuplicate' });
    expect(validateFleetVehicle({ ...input, id: 'v1' }, [saved]).ok).toBe(true);
  });
});

describe('who sees what', () => {
  const broadcast = (extra: Partial<FleetBroadcast>): FleetBroadcast => ({
    id: 'q1',
    companyId: CO,
    companyName: 'Panchganga Travels',
    title: 'Convoy',
    driversNeeded: 3,
    carCount: 3,
    startDate: '2026-12-30',
    endDate: '2026-12-31',
    pickupArea: 'Kolhapur',
    dropArea: 'Pune',
    tripType: 'local',
    notes: '',
    audience: 'preferred',
    targetDriverIds: ['d1'],
    interestedDriverIds: [],
    status: 'open',
    createdAt: '',
    updatedAt: '',
    ...extra,
  });
  const driver = { id: 'd1', isVerified: true, outstationCleared: false };
  const seen = (b: Partial<FleetBroadcast>, d: Partial<typeof driver> = {}) =>
    filterBroadcastsForDriver([broadcast(b)], { ...driver, ...d }, NOW).length === 1;

  it('shows a broadcast only to the drivers it targets', () => {
    expect(seen({})).toBe(true);
    expect(seen({}, { id: 'd2' })).toBe(false);
    expect(seen({}, { isVerified: false })).toBe(false);
    expect(seen({ audience: 'outstation_pool', targetDriverIds: [] })).toBe(false);
    expect(seen({ audience: 'outstation_pool', targetDriverIds: [] }, { outstationCleared: true })).toBe(true);
    expect(seen({ status: 'closed' })).toBe(false);
    expect(seen({ startDate: '2026-12-01', endDate: '2026-12-02' })).toBe(false);
  });

  it('keeps the bulk pool to verified, outstation-cleared, reliable drivers', () => {
    const pool = { verificationStatus: 'verified' as const, outstationCleared: true };
    expect(isTravelPoolDriver(pool)).toBe(true);
    expect(isTravelPoolDriver({ ...pool, outstationCleared: false })).toBe(false);
    expect(isTravelPoolDriver({ ...pool, verificationStatus: 'pending' })).toBe(false);
    expect(isTravelPoolDriver({ ...pool, completedTrips: 5, cancelledTrips: 5 })).toBe(false);
  });
});

describe('anti-fraud on repeated company bookings', () => {
  it('counts every trip as activity but gives the company one star vote', () => {
    const recent = Array.from({ length: 12 }, (_, i) =>
      trip(i, {
        driverId: 'd1',
        isTravelCompanyBooking: true,
        completedAt: new Date(NOW.getTime() - (i + 1) * 86400000).toISOString(),
      }),
    );
    const activity = summarizeDriverTripActivity(recent as any, NOW.getTime());
    expect(activity).toMatchObject({ completedTrips: 12, recentTripsLast30Days: 12, completionRatePercent: 100 });

    const reviews = recent.map(
      (b, i) =>
        ({
          id: `r${i}`,
          bookingId: b.id,
          customerId: CO,
          reviewerUid: CO,
          revieweeUid: 'd1',
          rating: 5,
          createdAt: b.completedAt,
        }) as unknown as Review,
    );
    expect(summarizeDriverRating(reviews).uniqueReviewCount).toBe(1);
  });
  it('one company alone cannot lift a driver to a top tier', () => {
    expect(applyUniqueCustomerTierFloor('elite', 1)).toBe('rising');
  });
});
