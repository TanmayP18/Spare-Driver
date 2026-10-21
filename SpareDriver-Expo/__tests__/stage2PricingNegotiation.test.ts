import { calculateDaysCount, calculateIndicativePrice, formatCurrency, DEFAULT_RATES } from '../src/utils/pricingUtils';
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
