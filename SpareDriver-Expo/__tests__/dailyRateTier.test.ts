import { calculateHybridBookingBreakdown, resolveDailyRateTier } from '../src/utils/pricingUtils';
import {
  buildDailyRateTiers,
  buildDriverRateCardSnapshot,
  getResolvedDailyRateForTrip,
} from '../src/utils/rateCardUtils';
import { estimateTripFromSearchParams } from '../src/utils/tripEstimate';
import { calculateTripExtensionQuote } from '../src/utils/tripExtensionUtils';
import { buildFinalSettlementSnapshot, calculateLiveTripMeter } from '../src/utils/liveTripMeterUtils';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';

const driver = { rateCard: { local: 850, multiDay: 950, outstation: 1200 } };
const snapshot = buildDriverRateCardSnapshot(driver, DEFAULT_STANDARD_RATE_CARD);

describe('daily rate tier: Outstation never drops to the local multi-day rate', () => {
  it.each([
    ['local', 1, 'local', 850],
    ['local', 2, 'multiDay', 950],
    ['local', 10, 'multiDay', 950],
    ['outstation', 1, 'outstation', 1200],
    ['outstation', 2, 'outstation', 1200],
    ['outstation', 10, 'outstation', 1200],
  ] as const)('%s, %i day(s) is billed at the %s rate on every path', (tripType, daysCount, tier, rate) => {
    expect(resolveDailyRateTier(tripType, daysCount)).toBe(tier);
    expect(
      calculateHybridBookingBreakdown({ tripType, daysCount, rateCard: snapshot }).unmultipliedBaseWage
    ).toBe(rate * daysCount);
    expect(getResolvedDailyRateForTrip(driver, null, { tripType, daysCount })).toBe(rate);
    expect(buildDailyRateTiers(driver, null, { tripType, daysCount }).find((x) => x.appliesToTrip)).toMatchObject({
      tier,
      amount: rate,
    });
    expect(
      estimateTripFromSearchParams({ tripType, daysCount }, DEFAULT_STANDARD_RATE_CARD, driver).breakdown.baseDriverWage
    ).toBe(rate * daysCount);
  });

  it('charges the platform minimums on a 3-day Kolhapur to Goa trip and a 3-day local trip', () => {
    const wage = (tripType: 'local' | 'outstation') =>
      calculateHybridBookingBreakdown({ tripType, daysCount: 3, rateCard: DEFAULT_STANDARD_RATE_CARD }).baseDriverWage;
    expect(wage('outstation')).toBe(3000);
    expect(wage('local')).toBe(2700);
  });

  it('defaults to the local rate when the trip is unknown', () => {
    expect(resolveDailyRateTier()).toBe('local');
    expect(resolveDailyRateTier(null, NaN)).toBe('local');
  });
});

describe('extended days cost the same as booked days', () => {
  const trip = (over: object): any => ({
    status: 'accepted',
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    daysCount: 2,
    foodArrangement: 'provided_by_customer',
    rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
    ...over,
  });

  it.each([
    ['outstation', 'sedan', 1000],
    ['outstation', 'suv_muv', 1150],
    ['local', 'suv_muv', 1035],
    ['local', 'luxury', 1170],
  ] as const)('%s %s adds the booked daily wage', (tripType, vehicleType, perDay) => {
    const wage = (daysCount: number) =>
      calculateHybridBookingBreakdown({ tripType, vehicleType, daysCount, rateCard: DEFAULT_STANDARD_RATE_CARD })
        .baseDriverWage;
    const booked = trip({ tripType, vehicleType, agreedPrice: wage(2) });
    const res = calculateTripExtensionQuote(booked, '2026-12-30');
    expect(res.ok && res.quote.dailyRateUsed).toBe(perDay);
    expect(res.ok && res.quote.proposedTotalAmount).toBe(wage(3));
  });
});

describe('duty hours paid for at booking are not billed again by the live meter', () => {
  const start = '2026-12-28T03:30:00.000Z';
  const after = (minutes: number) => new Date(Date.parse(start) + minutes * 60000);
  const fare = calculateHybridBookingBreakdown({
    tripType: 'local',
    daysCount: 1,
    durationHours: 12,
    rateCard: DEFAULT_STANDARD_RATE_CARD,
  });
  const booking: any = {
    status: 'in_progress',
    daysCount: 1,
    tripStartedAt: start,
    agreedPrice: fare.totalEstimatedPrice,
    overtimeHours: fare.overtimeHours,
    overtimeAmount: fare.overtimeAmount,
    foodAllowanceAmount: fare.foodAllowanceAmount,
    rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
  };

  it('bills a 12h booking that runs 12h at exactly the agreed fare', () => {
    expect(fare.overtimeAmount).toBe(400);
    const settled = buildFinalSettlementSnapshot(booking, after(12 * 60).toISOString());
    expect(settled.overtimeAmount).toBe(0);
    expect(settled.grossTotal).toBe(fare.totalEstimatedPrice);
  });

  it('starts new overtime only after the booked hours plus the 15-minute grace', () => {
    expect(calculateLiveTripMeter(booking, after(735)).overtimeAmount).toBe(0);
    expect(calculateLiveTripMeter(booking, after(736)).overtimeAmount).toBe(100);
  });

  it('follows the duty hours in the saved rate card, and 8h without one', () => {
    const standard = { ...booking, overtimeHours: 0, overtimeAmount: 0 };
    const tenHours = { ...standard, rateCardSnapshot: { ...DEFAULT_STANDARD_RATE_CARD, standardDutyHours: 10 } };
    expect(calculateLiveTripMeter(tenHours, after(600)).overtimeAmount).toBe(0);
    expect(calculateLiveTripMeter({ ...standard, rateCardSnapshot: undefined }, after(496)).overtimeAmount).toBe(100);
  });
});
