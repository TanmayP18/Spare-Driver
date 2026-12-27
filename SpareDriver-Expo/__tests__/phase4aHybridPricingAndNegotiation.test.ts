import * as fs from 'fs';
import * as path from 'path';
import {
  DEFAULT_STANDARD_RATE_CARD,
  calculateAdvanceDeposit,
  calculateHybridBookingBreakdown,
  calculateIndicativePrice,
  calculateNightCount,
  calculateOneWayReturnFee,
  calculateOutstationFatigueSurcharge,
  computeNegotiatedBookingTotal,
  getVehicleMultiplier,
} from '../src/utils/pricingUtils';
import { breakdownForRequest, priceForRequest } from '../src/utils/bookingRequest';
import {
  buildOfferAcceptanceUpdate,
  buildProposalUpdate,
  BookingRuleError,
} from '../src/utils/bookingStateMachine';
import { Booking } from '../src/types';

describe('Phase 4A: Hybrid Pricing Engine, Food Opt-Out & Wage-Only Negotiation', () => {
  const rateCard = { ...DEFAULT_STANDARD_RATE_CARD };

  test('Rule 1: Compulsory ₹800/day local minimum even for 4h trip, plus overtime beyond 8 hrs', () => {
    const shortLocal = calculateHybridBookingBreakdown({
      tripType: 'local',
      daysCount: 1,
      durationHours: 4,
      startTime: '09:00 AM',
      foodArrangement: 'provided_by_customer',
      rateCard,
    });
    expect(shortLocal.baseDriverWage).toBe(800);
    expect(shortLocal.overtimeHours).toBe(0);
    expect(shortLocal.overtimeAmount).toBe(0);
    expect(shortLocal.foodAllowanceAmount).toBe(0);
    expect(shortLocal.totalEstimatedPrice).toBe(800);

    const longLocal = calculateHybridBookingBreakdown({
      tripType: 'local',
      daysCount: 1,
      durationHours: 10,
      startTime: '09:00 AM',
      foodArrangement: 'allowance',
      rateCard,
    });
    expect(longLocal.baseDriverWage).toBe(800);
    expect(longLocal.overtimeHours).toBe(2);
    expect(longLocal.overtimeAmount).toBe(200);
    expect(longLocal.foodAllowanceAmount).toBe(500);
    expect(longLocal.totalEstimatedPrice).toBe(1500);
  });

  test('Rule 2: Outstation 1-day ₹1,000 and Multi-day ₹900/day × daysCount', () => {
    const out1Day = calculateHybridBookingBreakdown({
      tripType: 'outstation',
      daysCount: 1,
      durationHours: 8,
      startTime: '08:00 AM',
      foodArrangement: 'allowance',
      rateCard,
    });
    expect(out1Day.baseDriverWage).toBe(1000);
    expect(out1Day.nightCount).toBe(0);
    expect(out1Day.foodAllowanceAmount).toBe(500);
    expect(out1Day.totalEstimatedPrice).toBe(1500);

    const out3Days = calculateHybridBookingBreakdown({
      tripType: 'outstation',
      daysCount: 3,
      durationHours: 8,
      startTime: '09:00 AM',
      foodArrangement: 'allowance',
      rateCard,
    });
    expect(out3Days.baseDriverWage).toBe(3000);
    expect(out3Days.nightCount).toBe(2);
    expect(out3Days.nightAllowanceAmount).toBe(0);
    expect(out3Days.foodAllowanceAmount).toBe(1500);
    expect(out3Days.totalEstimatedPrice).toBe(4500);
  });

  test('Rule 3: Vehicle class multiplier applies strictly to Base Driver Wage, never to food or night allowances', () => {
    expect(getVehicleMultiplier('hatchback', rateCard)).toBe(1.0);
    expect(getVehicleMultiplier('sedan', rateCard)).toBe(1.0);
    expect(getVehicleMultiplier('suv_muv', rateCard)).toBe(1.15);
    expect(getVehicleMultiplier('luxury', rateCard)).toBe(1.3);

    const suvLocal = calculateHybridBookingBreakdown({
      tripType: 'local',
      daysCount: 1,
      durationHours: 8,
      startTime: '10:00 AM',
      vehicleType: 'suv_muv',
      foodArrangement: 'allowance',
      rateCard,
    });
    expect(suvLocal.baseDriverWage).toBe(920);
    expect(suvLocal.foodAllowanceAmount).toBe(500);
    expect(suvLocal.totalEstimatedPrice).toBe(1420);

    const luxuryOutstation = calculateHybridBookingBreakdown({
      tripType: 'outstation',
      daysCount: 1,
      durationHours: 8,
      startTime: '10:00 PM',
      vehicleType: 'luxury',
      foodArrangement: 'allowance',
      rateCard,
    });
    expect(luxuryOutstation.baseDriverWage).toBe(1300);
    expect(luxuryOutstation.nightCount).toBe(1);
    expect(luxuryOutstation.nightAllowanceAmount).toBe(0);
    expect(luxuryOutstation.foodAllowanceAmount).toBe(500);
    expect(luxuryOutstation.totalEstimatedPrice).toBe(1800);
  });

  test('Rule 4: Trip direction & one-way return transit fees (round_trip ₹0, local ₹50..₹200, outstation ₹500)', () => {
    expect(calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'round_trip', distanceKm: 30, rateCard })).toBe(0);
    expect(calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', rateCard })).toBe(50);
    expect(calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', distanceKm: 4, rateCard })).toBe(50);
    expect(calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', distanceKm: 15, rateCard })).toBe(100);
    expect(calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', distanceKm: 60, rateCard })).toBe(200);
    expect(calculateOneWayReturnFee({ tripType: 'outstation', tripDirection: 'one_way', distanceKm: 120, rateCard })).toBe(500);
  });

  test('Rule 5: V2 Sprint 1 removes outstation extra-distance surcharge beyond 250 km/day (flat daily rate)', () => {
    expect(calculateOutstationFatigueSurcharge({ tripType: 'local', daysCount: 1, distanceKm: 400, rateCard })).toBe(0);
    expect(calculateOutstationFatigueSurcharge({ tripType: 'outstation', daysCount: 1, distanceKm: 250, rateCard })).toBe(0);
    expect(calculateOutstationFatigueSurcharge({ tripType: 'outstation', daysCount: 1, distanceKm: 350, rateCard })).toBe(0);
    expect(calculateOutstationFatigueSurcharge({ tripType: 'outstation', daysCount: 2, distanceKm: 550, rateCard })).toBe(0);
  });

  test('Rule 6: Deterministic night window overlap (22:00-06:00) for HH:MM and hh:mm AM/PM', () => {
    expect(calculateNightCount('09:00 AM', 8, 1)).toBe(0);
    expect(calculateNightCount('09:00', 13, 1)).toBe(0); // ends at 22:00 exact boundary
    expect(calculateNightCount('10:00 PM', 4, 1)).toBe(1);
    expect(calculateNightCount('21:30', 3, 1)).toBe(1);
    expect(calculateNightCount('04:00 AM', 6, 1)).toBe(1);
    expect(calculateNightCount('05:00 AM', 18, 1)).toBe(2); // overlaps 05:00-06:00 and 22:00-23:00
    expect(calculateNightCount('09:00 AM', 8, 3)).toBe(2);
  });

  test('Rule 7 & 9: Food opt-out respects provided_by_customer (₹0), legacy driver_self read-only, and 20% advance deposit', () => {
    const optedOutPrice = priceForRequest(
      {
        customerId: 'c1',
        driverId: 'd1',
        date: '10 Dec 2026',
        startTime: '09:00 AM',
        durationHours: 8,
        pickupLocation: 'Pune',
        serviceType: 'local_daily',
        estimatedRate: 0,
        tripType: 'local',
        daysCount: 1,
        vehicleType: 'suv_muv',
        tripDirection: 'one_way',
        distanceKm: 15,
        foodArrangement: 'provided_by_customer',
      },
      rateCard
    );
    // base 800 * 1.15 = 920 + one-way 100 + food 0 = 1020
    expect(optedOutPrice).toBe(1020);
    expect(calculateAdvanceDeposit(optedOutPrice, undefined, rateCard)).toBe(204);

    const reqBreakdown = breakdownForRequest(
      {
        customerId: 'c1',
        driverId: 'd1',
        date: '10 Dec 2026',
        startTime: '09:00 AM',
        durationHours: 8,
        pickupLocation: 'Pune',
        serviceType: 'local_daily',
        estimatedRate: 0,
        tripType: 'local',
        daysCount: 1,
        foodArrangement: 'provided_by_customer',
      },
      rateCard
    );
    expect(reqBreakdown.foodArrangement).toBe('provided_by_customer');
    expect(reqBreakdown.foodAllowanceAmount).toBe(0);

    // Legacy read-only support for historical driver_self records
    expect(
      calculateIndicativePrice({
        tripType: 'local',
        daysCount: 1,
        foodArrangement: 'driver_self',
        rateCard,
      })
    ).toBe(800);
  });

  test('Rule 8: Wage-only negotiation keeps allowances immutable and updates agreedDriverWage + agreedPrice', () => {
    const baseBooking: Booking = {
      id: 'b_neg_1',
      customerId: 'cust_1',
      driverId: 'drv_1',
      date: '15 Dec 2026',
      startTime: '22:00',
      durationHours: 10,
      pickupLocation: 'Pune Station',
      serviceType: 'outstation_daily',
      tripType: 'outstation',
      tripDirection: 'one_way',
      vehicleType: 'suv_muv',
      transmission: 'automatic',
      distanceKm: 300,
      baseDriverWage: 1150,
      overtimeHours: 2,
      overtimeAmount: 200,
      nightCount: 1,
      nightAllowanceAmount: 300,
      returnTransitAmount: 500,
      distanceSurchargeAmount: 150,
      foodArrangement: 'allowance',
      foodAllowanceAmount: 500,
      indicativePrice: 2800,
      estimatedRate: 2800,
      rateCardSnapshot: rateCard,
      status: 'negotiating',
      currentOffer: {
        id: 'off_1',
        bookingId: 'b_neg_1',
        amount: 1050, // Negotiated Driver Service Wage ONLY
        proposedBy: 'customer',
        status: 'pending',
        createdAt: '2026-12-06T10:00:00.000Z',
      },
      negotiationHistory: [
        {
          id: 'off_1',
          bookingId: 'b_neg_1',
          amount: 1050,
          proposedBy: 'customer',
          status: 'pending',
          createdAt: '2026-12-06T10:00:00.000Z',
        },
      ],
    };

    const fixedAddons = 200 + 300 + 500 + 150 + 500; // 1650
    expect(computeNegotiatedBookingTotal(baseBooking, 1050)).toBe(1050 + fixedAddons);

    const acceptance = buildOfferAcceptanceUpdate(
      baseBooking,
      'driver',
      '2026-12-06T10:05:00.000Z',
      'off_1'
    );
    expect(acceptance.status).toBe('awaiting_confirmation_payment');
    expect(acceptance.escrowStatus).toBe('pending_payment');
    expect(acceptance.agreedVia).toBe('negotiated');
    expect(acceptance.agreedDriverWage).toBe(1050);
    expect(acceptance.agreedPrice).toBe(2700);
    // Immutable snapshots are never altered
    expect(acceptance.estimatedRate).toBeUndefined();
    expect(acceptance.indicativePrice).toBeUndefined();
    expect(acceptance.foodAllowanceAmount).toBeUndefined();
    expect(acceptance.rateCardSnapshot).toBeUndefined();

    // Offers are rejected once accepted
    const acceptedBooking: Booking = { ...baseBooking, ...acceptance };
    expect(() =>
      buildProposalUpdate(acceptedBooking, {
        offerId: 'off_2',
        amount: 950,
        actor: 'customer',
        actorName: 'Customer',
        nowIso: '2026-12-06T10:06:00.000Z',
      })
    ).toThrow(BookingRuleError);
  });

  test('Security & UI checks: firestore.rules enforces wage-only offer acceptance and blocks driver_self on new bookings', () => {
    const rulesPath = path.resolve(__dirname, '../firestore.rules');
    const rulesContent = fs.readFileSync(rulesPath, 'utf8');
    expect(rulesContent).toContain("b.foodArrangement in ['allowance', 'provided_by_customer']");
    expect(rulesContent).toContain("before.get('foodAllowanceAmount', 0)");
    expect(rulesContent).toContain('after.agreedPrice == expectedTotal');
    expect(rulesContent).toContain("after.agreedDriverWage == off.amount");

    const tripReqPath = path.resolve(__dirname, '../src/screens/customer/TripRequirements.tsx');
    const tripReqSource = fs.readFileSync(tripReqPath, 'utf8');
    expect(tripReqSource).not.toContain("'driver_self'");
    expect(tripReqSource).toContain('RateCardService.getActiveRateCard');
  });
});
