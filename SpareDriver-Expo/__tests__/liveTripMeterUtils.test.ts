import { Booking } from '../src/types';
import {
  buildFinalSettlementSnapshot,
  calculateLiveTripMeter,
  formatElapsedDuration,
} from '../src/utils/liveTripMeterUtils';
import {
  createInitialHaltAgreement,
  haltMealsToFoodArrangement,
  haltReturnToTripDirection,
  normalizeHaltAgreement,
  shouldShowHaltAgreement,
  validateHaltAgreement,
} from '../src/utils/haltAgreementUtils';

const makeInProgressBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'b_meter_1',
  customerId: 'cust_1',
  driverId: 'drv_1',
  date: '20 Dec 2026',
  startDate: '2026-12-20',
  endDate: '2026-12-20',
  startTime: '09:00 AM',
  durationHours: 8,
  daysCount: 1,
  isMultiDay: false,
  tripType: 'local',
  pickupLocation: 'Tarabai Park',
  serviceType: 'local_daily',
  estimatedRate: 1300,
  indicativePrice: 1300,
  agreedPrice: 1300,
  baseDriverWage: 800,
  foodArrangement: 'allowance',
  foodAllowanceAmount: 500,
  status: 'in_progress',
  escrowStatus: 'held',
  confirmationDepositAmount: 200,
  platformFeeAmount: 10,
  driverSettlementAmount: 190,
  tripStartedAt: '2026-12-20T03:30:00.000Z', // 09:00 IST
  rateCardSnapshot: {
    version: '2.0',
    effectiveDate: '2026-12-01',
    updatedAt: '2026-12-01T00:00:00.000Z',
    updatedBy: 'admin',
    dailyRateLocal: 800,
    dailyRateOutstation: 1000,
    multiDayDiscountDailyRate: 900,
    standardDutyHours: 8,
    extraHourRate: 100,
    overtimePerHour: 100,
    nightAllowance: 0,
    foodAllowancePerDay: 500,
    confirmationDepositAmount: 200,
    platformBookingFee: 10,
  },
  ...overrides,
});

const minutesAfter = (iso: string, mins: number) =>
  new Date(Date.parse(iso) + mins * 60000);

describe('calculateLiveTripMeter (Feature 3)', () => {
  const startIso = '2026-12-20T03:30:00.000Z';

  test('1-day overtime grace boundaries: 8h00m, 8h15m -> ₹0; 8h16m, 9h15m -> ₹100; 9h16m -> ₹200', () => {
    const b = makeInProgressBooking({ tripStartedAt: startIso });

    const m480 = calculateLiveTripMeter(b, minutesAfter(startIso, 480));
    expect(m480.overtimeHours).toBe(0);
    expect(m480.overtimeAmount).toBe(0);

    const m495 = calculateLiveTripMeter(b, minutesAfter(startIso, 495)); // 8h15m exact
    expect(m495.overtimeHours).toBe(0);
    expect(m495.overtimeAmount).toBe(0);

    const m496 = calculateLiveTripMeter(b, minutesAfter(startIso, 496)); // 8h16m
    expect(m496.overtimeHours).toBe(1);
    expect(m496.overtimeAmount).toBe(100);

    const m555 = calculateLiveTripMeter(b, minutesAfter(startIso, 555)); // 9h15m
    expect(m555.overtimeHours).toBe(1);
    expect(m555.overtimeAmount).toBe(100);

    const m556 = calculateLiveTripMeter(b, minutesAfter(startIso, 556)); // 9h16m
    expect(m556.overtimeHours).toBe(2);
    expect(m556.overtimeAmount).toBe(200);
  });

  test('multi-day overnight safe: 2-day trip at 24h -> ₹0 OT, at 32h16m -> ₹100 OT', () => {
    const b = makeInProgressBooking({
      tripType: 'outstation',
      daysCount: 2,
      isMultiDay: true,
      endDate: '2026-12-21',
      agreedPrice: 2800,
      estimatedRate: 2800,
      baseDriverWage: 1800,
      foodAllowanceAmount: 1000,
      tripStartedAt: startIso,
    });

    const at24h = calculateLiveTripMeter(b, minutesAfter(startIso, 24 * 60));
    expect(at24h.dutyThresholdMinutes).toBe(1920);
    expect(at24h.overtimeHours).toBe(0);
    expect(at24h.overtimeAmount).toBe(0);

    const at32h16m = calculateLiveTripMeter(b, minutesAfter(startIso, 32 * 60 + 16));
    expect(at32h16m.overtimeHours).toBe(1);
    expect(at32h16m.overtimeAmount).toBe(100);
    expect(at32h16m.grossTotal).toBe(2900);
    expect(at32h16m.balancePayableToDriver).toBe(2710);
  });

  test('V2.5 booking deducts only the ₹200 advance, never the ₹10 platform fee', () => {
    const m = calculateLiveTripMeter({
      status: 'in_progress',
      escrowStatus: 'held',
      agreedPrice: 1000,
      confirmationDepositAmount: 210,
      platformFeeAmount: 10,
      driverSettlementAmount: 200,
    });
    expect(m.driverDepositAdvance).toBe(200);
    expect(m.platformFeePaid).toBe(10);
    expect(m.balancePayableToDriver).toBe(800);
  });

  test('food allowance is NEVER double-counted and ₹190 advance is deducted cleanly', () => {
    const b = makeInProgressBooking({ tripStartedAt: startIso });
    const m = calculateLiveTripMeter(b, minutesAfter(startIso, 180));

    expect(m.baseTripTotal).toBe(1300);
    expect(m.baseWageExcludingFood).toBe(800);
    expect(m.foodAllowanceAmount).toBe(500);
    expect(m.baseWageExcludingFood + m.foodAllowanceAmount).toBe(m.baseTripTotal);
    expect(m.nightCharges).toBe(0);
    expect(m.extraKmCharge).toBe(0);
    expect(m.depositTotal).toBe(200);
    expect(m.driverDepositAdvance).toBe(190);
    expect(m.platformFeePaid).toBe(10);
    expect(m.grossTotal).toBe(1300);
    expect(m.balancePayableToDriver).toBe(1110);
  });

  test('approved extension is included without double-counting extension food', () => {
    const b = makeInProgressBooking({
      daysCount: 2,
      isMultiDay: true,
      endDate: '2026-12-21',
      agreedPrice: 2800,
      estimatedRate: 2800,
      indicativePrice: 2800,
      extensionHistory: [
        {
          previousEndDate: '2026-12-20',
          newEndDate: '2026-12-21',
          addedDays: 1,
          previousTotalDays: 1,
          newTotalDays: 2,
          previousTotalAmount: 1300,
          newTotalAmount: 2800,
          addedAmount: 1500,
          extraBonusAmount: 100,
          foodAllowanceAdded: 500,
          newBalanceDue: 2610,
          requestedAt: '2026-12-20T08:00:00.000Z',
          approvedAt: '2026-12-20T08:10:00.000Z',
          approvedBy: 'drv_1',
        },
      ],
    });
    const m = calculateLiveTripMeter(b, minutesAfter(startIso, 600));
    expect(m.baseTripTotal).toBe(2800);
    expect(m.extensionExtraTotal).toBe(1500);
    expect(m.foodAllowanceAmount).toBe(1000);
    expect(m.baseWageExcludingFood).toBe(1800);
    expect(m.overtimeAmount).toBe(0);
    expect(m.balancePayableToDriver).toBe(2610);
  });

  test('buildFinalSettlementSnapshot locks informational distance with ₹0 extra km charge', () => {
    const b = makeInProgressBooking({
      tripStartedAt: startIso,
      startOdometerKm: 42000,
    });
    const completedIso = minutesAfter(startIso, 500).toISOString(); // 8h20m -> 1h OT
    const snap = buildFinalSettlementSnapshot(b, completedIso, 42310);

    expect(snap.isIndicativeIntermediarySummary).toBe(true);
    expect(snap.overtimeHours).toBe(1);
    expect(snap.overtimeAmount).toBe(100);
    expect(snap.extraKmCharge).toBe(0);
    expect(snap.nightCharges).toBe(0);
    expect(snap.startOdometerKm).toBe(42000);
    expect(snap.endOdometerKm).toBe(42310);
    expect(snap.totalDistanceDrivenKm).toBe(310);
    expect(snap.grossTotal).toBe(1400);
    expect(snap.balancePayableToDriver).toBe(1210);
    expect(formatElapsedDuration(snap.elapsedMinutes)).toBe('8h 20m');
  });
});

describe('OutstationHaltAgreement helpers (Feature 7)', () => {
  test('triggers for outstation or multi-day trips, not local 1-day', () => {
    expect(shouldShowHaltAgreement({ tripType: 'local', isMultiDay: false, daysCount: 1 })).toBe(false);
    expect(shouldShowHaltAgreement({ tripType: 'outstation', isMultiDay: false, daysCount: 1 })).toBe(true);
    expect(shouldShowHaltAgreement({ tripType: 'local', isMultiDay: true, daysCount: 2 })).toBe(true);
  });

  test('syncs meals and return type cleanly and enforces one-way return travel note', () => {
    const init = createInitialHaltAgreement({
      foodArrangement: 'provided_by_customer',
      tripDirection: 'one_way',
      isMultiDay: true,
      daysCount: 2,
    });
    expect(init.mealsArrangement).toBe('customer_provides');
    expect(haltMealsToFoodArrangement(init.mealsArrangement)).toBe('provided_by_customer');
    expect(haltReturnToTripDirection(init.returnType)).toBe('one_way');
    expect(init.overnightStay).toBe('customer_arranges');

    expect(validateHaltAgreement(init, { isMultiDay: true }).valid).toBe(false);
    const fixed = normalizeHaltAgreement(
      { ...init, returnTravelNote: 'Bus fare ₹400 settled separately' },
      { isMultiDay: true, lockedAtAcceptance: false }
    );
    expect(validateHaltAgreement(fixed, { isMultiDay: true }).valid).toBe(true);
    expect(fixed.returnTravelNote).toBe('Bus fare ₹400 settled separately');
  });
});
