import {
  CONFIRMATION_DEPOSIT,
  DEFAULT_MIN_RATES,
  DRIVER_DEPOSIT_ADVANCE,
  FOOD_ALLOWANCE_PER_DAY,
  MAX_DAILY_RATE_CAP,
  MIN_ADMIN_FLOOR_RATE,
  NIGHT_CHARGE,
  OVERTIME_PER_HOUR,
  PLATFORM_FEE,
  buildDriverRateCardSnapshot,
  getAdminMinRates,
  inspectDriverRateCard,
  resolveDriverRateCard,
  validateAdminMinRates,
  validateDriverRateCard,
} from '../src/utils/rateCardUtils';
import {
  DEFAULT_STANDARD_RATE_CARD,
  calculateConfirmationDepositBreakdown,
  calculateHybridBookingBreakdown,
  calculateOutstationFatigueSurcharge,
} from '../src/utils/pricingUtils';
import { evaluateTripOutstationRule } from '../src/utils/roadDistanceUtils';

describe('V2 Sprint 1 — Flat Outstation Pricing & 30 km Auto-Lock', () => {
  test('removes ₹3/km extra distance surcharge beyond 250 km/day', () => {
    expect(DEFAULT_STANDARD_RATE_CARD.outstationIncludedKmPerDay).toBe(0);
    expect(DEFAULT_STANDARD_RATE_CARD.outstationExtraKmRate).toBe(0);
    expect(
      calculateOutstationFatigueSurcharge({
        tripType: 'outstation',
        daysCount: 1,
        distanceKm: 420,
        rateCard: { ...DEFAULT_STANDARD_RATE_CARD, outstationIncludedKmPerDay: 250, outstationExtraKmRate: 3 },
      })
    ).toBe(0);

    const b = calculateHybridBookingBreakdown({
      tripType: 'outstation',
      daysCount: 1,
      durationHours: 8,
      vehicleType: 'sedan',
      tripDirection: 'round_trip',
      distanceKm: 500,
      foodArrangement: 'allowance',
    });
    // Flat ₹1,000 + ₹500 food = ₹1,500 (zero distance surcharge, zero night charge)
    expect(b.distanceSurchargeAmount).toBe(0);
    expect(b.nightAllowanceAmount).toBe(0);
    expect(b.totalEstimatedPrice).toBe(1500);
    expect(calculateConfirmationDepositBreakdown(b.totalEstimatedPrice)).toMatchObject({
      totalDeposit: CONFIRMATION_DEPOSIT,
      driverSettlementAdvance: DRIVER_DEPOSIT_ADVANCE,
      platformFee: PLATFORM_FEE,
    });
  });

  test('keeps 30 km OSRM outstation auto-lock intact', () => {
    const inside = evaluateTripOutstationRule({
      pickupCoords: { lat: 16.7068, lng: 74.2412 },
      destinationCoords: { lat: 16.6895, lng: 74.2116 },
      roadDistanceKm: 12,
    });
    expect(inside.mustBeOutstation).toBe(false);

    const over30 = evaluateTripOutstationRule({
      pickupCoords: { lat: 16.7068, lng: 74.2412 },
      destinationCoords: { lat: 16.8524, lng: 74.5815 },
      roadDistanceKm: 48,
    });
    expect(over30.mustBeOutstation).toBe(true);
    expect(over30.reason).toBe('route_over_30km');
  });
});

describe('V2 Sprint 1 — Admin Floors, Driver Rate Card & Immutable Snapshot', () => {
  test('exposes exact default constants and standardized fixed fees', () => {
    expect(DEFAULT_MIN_RATES).toEqual({ local: 800, multiDay: 900, outstation: 1000 });
    expect(MAX_DAILY_RATE_CAP).toBe(5000);
    expect(MIN_ADMIN_FLOOR_RATE).toBe(300);
    expect(OVERTIME_PER_HOUR).toBe(100);
    expect(FOOD_ALLOWANCE_PER_DAY).toBe(500);
    expect(NIGHT_CHARGE).toBe(0);
    expect(CONFIRMATION_DEPOSIT).toBe(210);
    expect(DRIVER_DEPOSIT_ADVANCE).toBe(200);
    expect(PLATFORM_FEE).toBe(10);
  });

  test('falls back cleanly to Admin minimums for legacy/demo drivers without custom rates', () => {
    const adminFloors = { local: 850, multiDay: 950, outstation: 1100 };
    expect(resolveDriverRateCard(undefined, adminFloors)).toEqual(adminFloors);
    expect(resolveDriverRateCard({}, adminFloors)).toEqual(adminFloors);
    const inspected = inspectDriverRateCard(null, adminFloors);
    expect(inspected.hasCustomRates).toBe(false);
    expect(inspected.liftedFields).toEqual([]);
  });

  test('automatically lifts older driver rates when Admin raises minimum floor', () => {
    const oldDriver = { rateCard: { local: 800, multiDay: 950, outstation: 1200 } };
    const raisedFloors = { local: 900, multiDay: 1000, outstation: 1100 };
    const inspected = inspectDriverRateCard(oldDriver, raisedFloors);
    expect(inspected.effective).toEqual({ local: 900, multiDay: 1000, outstation: 1200 });
    expect(inspected.liftedFields).toEqual(['local', 'multiDay']);
    expect(resolveDriverRateCard(oldDriver, raisedFloors)).toEqual({ local: 900, multiDay: 1000, outstation: 1200 });
  });

  test('validateDriverRateCard rejects non-integers, below min, and above ₹5,000 cap', () => {
    const floors = { local: 800, multiDay: 900, outstation: 1000 };
    expect(validateDriverRateCard({ local: '850', multiDay: '950', outstation: '1200' }, floors)).toEqual({
      ok: true,
      errors: {},
      values: { local: 850, multiDay: 950, outstation: 1200 },
    });

    const bad = validateDriverRateCard({ local: '799', multiDay: '900.5', outstation: '5001' }, floors);
    expect(bad.ok).toBe(false);
    expect(bad.errors).toEqual({
      local: 'below_min',
      multiDay: 'invalid_integer',
      outstation: 'above_max',
    });
  });

  test('validateAdminMinRates enforces ₹300–₹5,000 integer bounds and advisory ordering', () => {
    const good = validateAdminMinRates({ local: '800', multiDay: '900', outstation: '1000' });
    expect(good.ok).toBe(true);
    expect(good.advisoryOrderWarning).toBe(false);

    const outOfOrder = validateAdminMinRates({ local: '1000', multiDay: '900', outstation: '1200' });
    expect(outOfOrder.ok).toBe(true);
    expect(outOfOrder.advisoryOrderWarning).toBe(true);

    const invalid = validateAdminMinRates({ local: '250', multiDay: 'abc', outstation: '6000' });
    expect(invalid.ok).toBe(false);
    expect(invalid.errors).toEqual({
      local: 'below_min',
      multiDay: 'invalid_integer',
      outstation: 'above_max',
    });
  });

  test('booking rateCardSnapshot remains immutable after later driver rate edits', () => {
    const adminCard = { ...DEFAULT_STANDARD_RATE_CARD, ...getAdminMinRates(DEFAULT_STANDARD_RATE_CARD) };
    const driver = { rateCard: { local: 950, multiDay: 1050, outstation: 1250 } };
    const snapshot = buildDriverRateCardSnapshot(driver, adminCard, '2026-12-20T07:00:00.000Z');

    expect(snapshot).toMatchObject({
      local: 950,
      multiDay: 1050,
      outstation: 1250,
      dailyRateLocal: 950,
      multiDayDiscountDailyRate: 1050,
      dailyRateOutstation: 1250,
      overtimePerHour: 100,
      foodAllowancePerDay: 500,
      nightAllowance: 0,
      capturedAt: '2026-12-20T07:00:00.000Z',
    });

    // Simulate driver raising rates later
    driver.rateCard = { local: 2000, multiDay: 2200, outstation: 2500 };

    const bookingBreakdown = calculateHybridBookingBreakdown({
      tripType: 'outstation',
      daysCount: 1,
      durationHours: 8,
      foodArrangement: 'allowance',
      rateCard: snapshot,
    });
    expect(bookingBreakdown.baseDriverWage).toBe(1250);
    expect(bookingBreakdown.totalEstimatedPrice).toBe(1750);
  });
});
