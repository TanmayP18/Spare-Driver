import { Booking, ScheduleBlock } from '../src/types';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';
import {
  MAX_EXTENSION_BONUS_AMOUNT,
  buildTripExtensionRequest,
  calculateTripExtensionQuote,
  formatBookingDates,
  canRequestTripExtension,
  getEffectiveBookingPricing,
  hasDriverDateConflict,
} from '../src/utils/tripExtensionUtils';
import { isActiveBooking, isBookingExpired, isPastBooking } from '../src/utils/bookingLifecycleUtils';
import { canEndTripToday } from '../src/utils/tripDateGateUtils';

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'bk_ext_1',
    customerId: 'cust_1',
    driverId: 'drv_1',
    date: '24 Dec 2026',
    startDate: '2026-12-24',
    endDate: '2026-12-24',
    daysCount: 1,
    isMultiDay: false,
    startTime: '09:00 AM',
    durationHours: 8,
    pickupLocation: 'Tarabai Park, Kolhapur',
    serviceType: 'outstation_daily',
    tripType: 'outstation',
    foodArrangement: 'allowance',
    foodAllowanceAmount: 500,
    estimatedRate: 1700,
    agreedPrice: 1700,
    status: 'accepted',
    escrowStatus: 'held',
    confirmationDepositAmount: 200,
    platformFeeAmount: 10,
    driverSettlementAmount: 190,
    rateCardSnapshot: {
      ...DEFAULT_STANDARD_RATE_CARD,
      local: 950,
      multiDay: 1050,
      outstation: 1200,
      dailyRateLocal: 950,
      multiDayDiscountDailyRate: 1050,
      dailyRateOutstation: 1200,
      foodAllowancePerDay: 500,
      extraHourRate: 100,
      outstationIncludedKmPerDay: 0,
      outstationExtraKmRate: 0,
    },
    ...overrides,
  };
}

describe('tripExtensionUtils', () => {
  test('only allows extensions on accepted or in_progress trips without a pending extension', () => {
    expect(canRequestTripExtension(makeBooking({ status: 'accepted' }))).toBe(true);
    expect(canRequestTripExtension(makeBooking({ status: 'in_progress' }))).toBe(true);
    expect(canRequestTripExtension(makeBooking({ status: 'requested' }))).toBe(false);
    expect(canRequestTripExtension(makeBooking({ status: 'completed' }))).toBe(false);
    expect(canRequestTripExtension(makeBooking({ status: 'cancelled_by_customer' }))).toBe(false);
    expect(
      canRequestTripExtension(
        makeBooking({
          status: 'accepted',
          pendingExtension: {
            newEndDate: '2026-12-26',
            addedDays: 2,
            newTotalDays: 3,
            dailyRateUsed: 1200,
            foodAllowanceAdded: 1000,
            suggestedExtraAmount: 3400,
            extraBonusAmount: 0,
            proposedExtraAmount: 3400,
            proposedTotalAmount: 5100,
            newBalanceDue: 4910,
            requestedBy: 'customer',
            requestedAt: '2026-12-20T07:00:00.000Z',
            status: 'pending',
          },
        })
      )
    ).toBe(false);
  });

  test('computes extra cost strictly from rateCardSnapshot with food toggle and zero ₹3/km surcharge', () => {
    const withFood = makeBooking({ distanceKm: 600 });
    const res = calculateTripExtensionQuote(withFood, '2026-12-26', 300);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // 2 added days * ₹1,200 snapshot outstation rate + 2 * ₹500 food = ₹3,400 + ₹300 bonus = ₹3,700
    expect(res.quote).toMatchObject({
      addedDays: 2,
      newTotalDays: 3,
      dailyRateUsed: 1200,
      foodAllowanceAdded: 1000,
      suggestedExtraAmount: 3400,
      extraBonusAmount: 300,
      proposedExtraAmount: 3700,
      currentTotalAmount: 1700,
      proposedTotalAmount: 5400,
      depositTotal: 200,
      driverDepositAdvance: 190,
      platformFee: 10,
      newBalanceDue: 5210, // 5400 - 190 invariant
    });
    expect(res.quote.driverDepositAdvance + res.quote.platformFee).toBe(res.quote.depositTotal);

    const noFood = makeBooking({ foodArrangement: 'provided_by_customer', foodAllowanceAmount: 0 });
    const resNoFood = calculateTripExtensionQuote(noFood, '2026-12-25', 0);
    expect(resNoFood.ok).toBe(true);
    if (!resNoFood.ok) return;
    expect(resNoFood.quote.foodAllowanceAdded).toBe(0);
    expect(resNoFood.quote.suggestedExtraAmount).toBe(1200);
    expect(resNoFood.quote.newBalanceDue).toBe(resNoFood.quote.proposedTotalAmount - 190);
  });

  it('deducts the stored ₹200 advance on a V2.5 booking', () => {
    const res = calculateTripExtensionQuote(
      makeBooking({ confirmationDepositAmount: 210, platformFeeAmount: 10, driverSettlementAmount: 200 }),
      '2026-12-25'
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.quote.depositTotal).toBe(210);
    expect(res.quote.driverDepositAdvance).toBe(200);
    expect(res.quote.newBalanceDue).toBe(res.quote.proposedTotalAmount - 200);
  });

  test('rejects date shortening, negative/decimal bonus, and bonus above cap', () => {
    const bk = makeBooking({ endDate: '2026-12-26' });
    expect(calculateTripExtensionQuote(bk, '2026-12-25')).toEqual({ ok: false, error: 'date_not_later' });
    expect(calculateTripExtensionQuote(bk, '2026-12-26')).toEqual({ ok: false, error: 'date_not_later' });
    expect(calculateTripExtensionQuote(bk, '2026-12-27', -100)).toEqual({ ok: false, error: 'invalid_bonus' });
    expect(calculateTripExtensionQuote(bk, '2026-12-27', '150.5')).toEqual({ ok: false, error: 'invalid_bonus' });
    expect(calculateTripExtensionQuote(bk, '2026-12-27', MAX_EXTENSION_BONUS_AMOUNT + 1)).toEqual({
      ok: false,
      error: 'bonus_too_high',
    });
  });

  test('hasDriverDateConflict ignores own booking block and catches overlaps on added dates', () => {
    const blocks: ScheduleBlock[] = [
      {
        id: 'own',
        driverId: 'drv_1',
        bookingId: 'bk_ext_1',
        type: 'BOOKED',
        date: '2026-12-24',
        startDate: '2026-12-24',
        endDate: '2026-12-25',
        startTime: '09:00',
        endTime: '17:00',
      },
      {
        id: 'other',
        driverId: 'drv_1',
        bookingId: 'bk_other',
        type: 'BOOKED',
        date: '2026-12-27',
        startDate: '2026-12-27',
        endDate: '2026-12-28',
        startTime: '09:00',
        endTime: '17:00',
      },
    ];

    expect(hasDriverDateConflict(blocks, 'bk_ext_1', '2026-12-24', '2026-12-26').conflict).toBe(false);
    const conflict = hasDriverDateConflict(blocks, 'bk_ext_1', '2026-12-24', '2026-12-27');
    expect(conflict.conflict).toBe(true);
    expect(conflict.conflictingBlocks.map((b) => b.id)).toEqual(['other']);
  });

  test('buildTripExtensionRequest produces clean pending payload with trimmed note', () => {
    const res = calculateTripExtensionQuote(makeBooking(), '2026-12-25', 200);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const req = buildTripExtensionRequest(res.quote, '2026-12-20T08:00:00.000Z', '  Extra sightseeing day  ');
    expect(req).toMatchObject({
      newEndDate: '2026-12-25',
      addedDays: 1,
      extraBonusAmount: 200,
      note: 'Extra sightseeing day',
      requestedBy: 'customer',
      status: 'pending',
    });
  });

  test('getEffectiveBookingPricing keeps Customer and Driver totals and balance consistent with zero double rupees', () => {
    const extended = makeBooking({
      status: 'in_progress',
      startDate: '2026-12-20',
      endDate: '2026-12-22',
      daysCount: 3,
      isMultiDay: true,
      agreedPrice: 5400,
      estimatedRate: 1700, // stale legacy field should never override agreed/extension total
      indicativePrice: 1700,
      collectFromCustomerAmount: 5210,
      extensionHistory: [
        {
          previousEndDate: '2026-12-20',
          newEndDate: '2026-12-21',
          addedDays: 1,
          previousTotalDays: 1,
          newTotalDays: 2,
          previousTotalAmount: 1700,
          newTotalAmount: 3500,
          addedAmount: 1800,
          extraBonusAmount: 100,
          newBalanceDue: 3310,
          requestedAt: '2026-12-20T05:00:00.000Z',
          approvedAt: '2026-12-20T05:10:00.000Z',
          approvedBy: 'drv_1',
        },
        {
          previousEndDate: '2026-12-21',
          newEndDate: '2026-12-22',
          addedDays: 1,
          previousTotalDays: 2,
          newTotalDays: 3,
          previousTotalAmount: 3500,
          newTotalAmount: 5400,
          addedAmount: 1900,
          extraBonusAmount: 200,
          newBalanceDue: 5210,
          requestedAt: '2026-12-20T06:00:00.000Z',
          approvedAt: '2026-12-20T06:10:00.000Z',
          approvedBy: 'drv_1',
        },
      ],
    });

    const p = getEffectiveBookingPricing(extended);
    expect(p).toEqual({
      baseTotal: 1700,
      extensionExtraTotal: 3700,
      extensionAddedDays: 2,
      effectiveTotal: 5400,
      depositTotal: 200,
      driverDepositAdvance: 190,
      platformFee: 10,
      remainingDirectBalance: 5210,
      isAgreed: true,
      hasExtensions: true,
    });
    expect(p.driverDepositAdvance + p.platformFee).toBe(p.depositTotal);
  });

  test('Case A–E: completion-vs-extension compatibility, stacked extensions, and active list IST classification', () => {
    // Case A: Customer may request extension while driver's completionConfirmation is pending
    const withPendingCompletion = makeBooking({
      status: 'in_progress',
      startDate: '2026-12-20',
      endDate: '2026-12-20',
      completionConfirmation: {
        status: 'pending',
        requestedAt: '2026-12-20T07:00:00.000Z',
        requestedBy: 'driver',
      } as any,
    });
    expect(canRequestTripExtension(withPendingCompletion)).toBe(true);
    const quoteA = calculateTripExtensionQuote(withPendingCompletion, '2026-12-21', 0);
    expect(quoteA.ok).toBe(true);

    // Case E: back-to-back extension 1d -> 2d -> 3d shifts End-Trip lock & stays active in IST
    const ext2 = makeBooking({
      status: 'in_progress',
      date: '20 Dec 2026',
      startDate: '2026-12-20',
      endDate: '2026-12-22',
      daysCount: 3,
      isMultiDay: true,
    });
    const nowIST = new Date('2026-12-20T19:00:00.000Z'); // 2026-12-21 00:30 IST
    expect(isActiveBooking(ext2, nowIST)).toBe(true);
    expect(isPastBooking(ext2, nowIST)).toBe(false);
    expect(isBookingExpired(ext2, nowIST)).toBe(false);
    expect(canEndTripToday(ext2, nowIST)).toMatchObject({
      allowed: false,
      reason: 'before_end_date',
      effectiveEndDate: '2026-12-22',
    });

    // Accepted booking extended across midnight remains active (not expired by stale date)
    const acceptedExt = makeBooking({
      status: 'accepted',
      date: '19 Dec 2026',
      startDate: '2026-12-19',
      endDate: '2026-12-21',
      daysCount: 3,
      isMultiDay: true,
    });
    expect(isActiveBooking(acceptedExt, nowIST)).toBe(true);
    expect(isBookingExpired(acceptedExt, nowIST)).toBe(false);
  });
});

describe('dates shown on booking cards', () => {
  it('shows the first and last day of a longer trip, from either stored format', () => {
    expect(formatBookingDates({ date: '28 Dec 2026', startDate: '2026-12-28', endDate: '2026-12-30' })).toBe('28 Dec 2026 - 30 Dec 2026');
    expect(formatBookingDates({ date: '31 Dec 2026', endDate: '2 Jan 2027' })).toBe('31 Dec 2026 - 2 Jan 2027');
  });

  it('shows a single day once, and never invents a date', () => {
    expect(formatBookingDates({ date: '28 Dec 2026', startDate: '2026-12-28', endDate: '2026-12-28' })).toBe('28 Dec 2026');
    expect(formatBookingDates({ date: '2026-12-28' })).toBe('28 Dec 2026');
    expect(formatBookingDates({ date: '' })).toBe('');
  });
});
