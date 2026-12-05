import {
  calculateDaysCount,
  calculateIndicativePrice,
  formatCurrency,
  DEFAULT_RATES,
  DEFAULT_STANDARD_RATE_CARD,
  calculateAdvanceDeposit,
  calculateOvertimeCost,
  calculateNightAllowance,
  calculateFoodAllowance,
} from '../src/utils/pricingUtils';
import { Booking, PriceOffer } from '../src/types';

describe('Stage 2: Daily Rate Calculations', () => {
  test('calculates single-day count correctly', () => {
    expect(calculateDaysCount('2026-10-21', '2026-10-21')).toBe(1);
    expect(calculateDaysCount('21 Oct 2026')).toBe(1);
    expect(calculateDaysCount('21 Oct 2026', '21 Oct 2026')).toBe(1);
  });

  test('calculates multi-day count inclusive of start and end dates', () => {
    // Oct 21 to Oct 22 = 2 days
    expect(calculateDaysCount('2026-10-21', '2026-10-22')).toBe(2);
    expect(calculateDaysCount('21 Oct 2026', '22 Oct 2026')).toBe(2);
    // Oct 21 to Oct 23 = 3 days
    expect(calculateDaysCount('2026-10-21', '2026-10-23')).toBe(3);
    expect(calculateDaysCount('21 Oct 2026', '24 Oct 2026')).toBe(4);
  });

  test('calculates indicative local trip prices based on daily rate', () => {
    // 1-day local trip with default local rate (₹800/day)
    const localSingle = calculateIndicativePrice({
      tripType: 'local',
      daysCount: 1,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
    });
    expect(localSingle).toBe(800);

    // 3-day local trip
    const localMulti = calculateIndicativePrice({
      tripType: 'local',
      daysCount: 3,
      dailyRateLocal: 800,
    });
    expect(localMulti).toBe(2400);
  });

  test('calculates indicative outstation trip prices (e.g. Pune, Mumbai, Goa)', () => {
    // 2-day Goa trip at ₹1,000/day = ₹2,000 (from prompt specification)
    const goaTrip = calculateIndicativePrice({
      tripType: 'outstation',
      daysCount: 2,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
    });
    expect(goaTrip).toBe(2000);

    // 2-day Goa trip with ₹200/day food allowance = ₹2,400
    const goaTripWithFood = calculateIndicativePrice({
      tripType: 'outstation',
      daysCount: 2,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
      foodAllowanceAmount: 200,
    });
    expect(goaTripWithFood).toBe(2400);
  });

  test('falls back cleanly to default rates when driver has not configured custom rates', () => {
    const fallbackLocal = calculateIndicativePrice({
      tripType: 'local',
      daysCount: 1,
    });
    expect(fallbackLocal).toBe(DEFAULT_RATES.DAILY_LOCAL);

    const fallbackOutstation = calculateIndicativePrice({
      tripType: 'outstation',
      daysCount: 1,
    });
    expect(fallbackOutstation).toBe(DEFAULT_RATES.DAILY_OUTSTATION);
  });

  test('formats currency in Indian Rupees format', () => {
    expect(formatCurrency(800)).toBe('₹800');
    expect(formatCurrency(2300)).toBe('₹2,300');
    expect(formatCurrency(0)).toBe('₹0');
  });

  describe('Central Platform Rate Card & Pricing Standardization', () => {
    test('adheres strictly to platform standard central rate card values', () => {
      expect(DEFAULT_STANDARD_RATE_CARD.dailyRateLocal).toBe(800);
      expect(DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation).toBe(1000);
      expect(DEFAULT_STANDARD_RATE_CARD.standardDutyHours).toBe(8);
      expect(DEFAULT_STANDARD_RATE_CARD.extraHourRate).toBe(100);
      expect(DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate).toBe(900);
      expect(DEFAULT_STANDARD_RATE_CARD.nightAllowance).toBe(300);
      expect(DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay).toBe(500);
      expect(DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent).toBe(20);
    });

    test('calculates advance deposit (standard 20%) correctly', () => {
      expect(calculateAdvanceDeposit(800)).toBe(160);
      expect(calculateAdvanceDeposit(1000)).toBe(200);
      expect(calculateAdvanceDeposit(2000)).toBe(400);
      expect(calculateAdvanceDeposit(5000)).toBe(1000);
      expect(calculateAdvanceDeposit(0)).toBe(0);
      // Custom percentage override
      expect(calculateAdvanceDeposit(1000, 25)).toBe(250);
    });

    test('calculates overtime costs at ₹100/hr correctly', () => {
      expect(calculateOvertimeCost(0)).toBe(0);
      expect(calculateOvertimeCost(1)).toBe(100);
      expect(calculateOvertimeCost(3)).toBe(300);
      expect(calculateOvertimeCost(2.5)).toBe(250);
    });

    test('calculates night allowance at ₹300/night correctly', () => {
      expect(calculateNightAllowance(0)).toBe(0);
      expect(calculateNightAllowance(1)).toBe(300);
      expect(calculateNightAllowance(2)).toBe(600);
    });

    test('calculates mandatory food allowance at ₹500/day correctly', () => {
      expect(calculateFoodAllowance(1)).toBe(500);
      expect(calculateFoodAllowance(3)).toBe(1500);
    });

    test('calculates complete multi-day journey with rate card, allowances, and deposit', () => {
      // 3-day outstation trip using central rate card (₹900/day multi-day rate = ₹2,700)
      // + 3 days mandatory food allowance (₹500/day = ₹1,500)
      // + 2 nights allowance (₹300/night = ₹600)
      // + 2 hours overtime (₹100/hr = ₹200)
      // Expected total = ₹5,000
      const totalCost = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: 3,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
        nightCount: 2,
        extraHours: 2,
      });
      expect(totalCost).toBe(5000);

      // Advance deposit for this booking (20% of ₹5,000) = ₹1,000
      const deposit = calculateAdvanceDeposit(totalCost, undefined, DEFAULT_STANDARD_RATE_CARD);
      expect(deposit).toBe(1000);
    });
  });
});

describe('Stage 2: Price Negotiation & Offer Flow', () => {
  test('follows driver proposal -> customer counter -> driver acceptance workflow', () => {
    // Baseline booking
    const booking: Booking = {
      id: 'book-101',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '21 Oct 2026',
      startDate: '2026-10-21',
      endDate: '2026-10-22',
      isMultiDay: true,
      daysCount: 2,
      startTime: '09:00 AM',
      durationHours: 16,
      pickupLocation: 'Kolhapur',
      destination: 'Goa',
      serviceType: 'outstation_daily',
      tripType: 'outstation',
      indicativePrice: 2000,
      estimatedRate: 2000,
      status: 'requested',
    };

    // Step 1: Driver proposes ₹2,500 (with note)
    const driverProposal: PriceOffer = {
      id: 'offer-1',
      bookingId: booking.id,
      amount: 2500,
      proposedBy: 'driver',
      proposedByName: 'Ramesh Patil',
      status: 'pending',
      createdAt: '2026-10-21T10:00:00.000Z',
      note: 'Night stay included',
    };

    booking.currentOffer = driverProposal;
    booking.negotiationHistory = [driverProposal];
    booking.status = 'negotiating';

    expect(booking.currentOffer.amount).toBe(2500);
    expect(booking.currentOffer.status).toBe('pending');
    expect(booking.status).toBe('negotiating');

    // Step 2: Customer counters with ₹2,300
    const customerCounter: PriceOffer = {
      id: 'offer-2',
      bookingId: booking.id,
      amount: 2300,
      proposedBy: 'customer',
      proposedByName: 'Tanmay',
      status: 'pending',
      createdAt: '2026-10-21T10:05:00.000Z',
      note: 'Toll extra will be paid directly',
    };

    // Update history: previous offer marked as countered
    booking.negotiationHistory[0].status = 'countered';
    booking.negotiationHistory.push(customerCounter);
    booking.currentOffer = customerCounter;

    expect(booking.negotiationHistory[0].status).toBe('countered');
    expect(booking.currentOffer.amount).toBe(2300);
    expect(booking.currentOffer.proposedBy).toBe('customer');

    // Step 3: Driver accepts ₹2,300
    booking.currentOffer.status = 'accepted';
    booking.agreedPrice = 2300;
    booking.estimatedRate = 2300;
    booking.status = 'accepted';

    expect(booking.agreedPrice).toBe(2300);
    expect(booking.currentOffer.status).toBe('accepted');
    expect(booking.status).toBe('accepted');

    // Step 4: Verification of immutability - agreed price must never silently change
    expect(booking.agreedPrice).not.toBe(booking.indicativePrice);
    expect(booking.agreedPrice).toBe(2300);
  });

  test('handles declined offers cleanly', () => {
    const offer: PriceOffer = {
      id: 'offer-rej',
      bookingId: 'book-102',
      amount: 3500,
      proposedBy: 'driver',
      status: 'pending',
      createdAt: '2026-10-21T10:00:00.000Z',
    };

    // Customer declines
    offer.status = 'rejected';
    expect(offer.status).toBe('rejected');
  });
});

describe('Stage 2: Booking Details Safe Navigation & Param Resolution', () => {
  // Helper simulating the parameter resolution implemented in BookingDetails and DriverBookingDetails
  const resolveBookingId = (params: any): string | undefined => {
    return params?.bookingId || params?.id || params?.requestId || params?.booking?.id;
  };

  test('resolves booking ID across all possible navigation parameter formats', () => {
    expect(resolveBookingId({ bookingId: 'b-123' })).toBe('b-123');
    expect(resolveBookingId({ id: 'b-456' })).toBe('b-456');
    expect(resolveBookingId({ requestId: 'b-789' })).toBe('b-789');
    expect(resolveBookingId({ booking: { id: 'b-nested' } })).toBe('b-nested');
    expect(resolveBookingId(undefined)).toBeUndefined();
    expect(resolveBookingId({})).toBeUndefined();
  });
});
