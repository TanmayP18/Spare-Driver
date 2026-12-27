import { Booking } from '../src/types';
import { buildOfferAcceptanceUpdate, buildStatusUpdate } from '../src/utils/bookingStateMachine';
import { calculateConfirmationDepositBreakdown, resolveBookingDepositBreakdown } from '../src/utils/pricingUtils';
import {
  buildPriorityBackupSearchParams,
  buildSearchParamsFromBooking,
  evaluateCustomerLoyalty,
  getQuickRebookDates,
  isEligibleForPriorityBackupAssist,
  selectRebookCandidate,
} from '../src/utils/retentionAndLoyaltyUtils';

describe('evaluateCustomerLoyalty', () => {
  it.each([
    // completed, waived, trips until waiver, milestone, loyal rider
    [0, false, 4, 5, false],
    [1, false, 3, 5, false],
    [3, false, 1, 5, false],
    [4, true, 0, 5, false],
    [5, false, 4, 10, true],
    [8, false, 1, 10, true],
    [9, true, 0, 10, true],
    [10, false, 4, 15, true],
    [14, true, 0, 15, true],
  ])('%i completed trips', (completed, waived, remaining, milestone, loyal) => {
    const l = evaluateCustomerLoyalty(completed);
    expect(l.nextTripNumber).toBe(completed + 1);
    expect(l.isNextTripFeeWaived).toBe(waived);
    expect(l.tripsUntilNextWaiver).toBe(remaining);
    expect(l.milestoneTripNumber).toBe(milestone);
    expect(l.isLoyalRider).toBe(loyal);
    const deposit = calculateConfirmationDepositBreakdown(1000, { platformFeeWaived: l.isNextTripFeeWaived });
    expect(deposit.driverSettlementAdvance).toBe(200);
    expect(deposit.platformFee).toBe(waived ? 0 : 10);
    expect(deposit.totalDeposit).toBe(waived ? 200 : 210);
    expect(deposit.driverSettlementAdvance + deposit.balanceToDriver).toBe(1000);
  });

  it('treats missing or invalid counts as zero', () => {
    for (const bad of [undefined, null, NaN, -3]) {
      expect(evaluateCustomerLoyalty(bad as number).completedTripsCount).toBe(0);
    }
  });
});

describe('waived fee through the booking lifecycle', () => {
  const request = (extra: Partial<Booking> = {}) =>
    ({
      id: 'b1', customerId: 'c1', driverId: 'd1', status: 'requested', date: '30 Dec 2026',
      estimatedRate: 1000, indicativePrice: 1000, ...extra,
    }) as Booking;
  const now = '2026-12-27T06:00:00.000Z';

  it('shows and stores 200 + 0 on a waived booking, 200 + 10 otherwise', () => {
    expect(resolveBookingDepositBreakdown(request({ platformFeeWaived: true }))).toEqual({
      totalDeposit: 200, driverSettlementAdvance: 200, platformFee: 0,
    });
    expect(buildStatusUpdate(request({ platformFeeWaived: true }), 'awaiting_confirmation_payment', 'driver', now)).toMatchObject({
      confirmationDepositAmount: 200, platformFeeAmount: 0, driverSettlementAmount: 200, collectFromCustomerAmount: 800,
    });
    expect(buildStatusUpdate(request(), 'awaiting_confirmation_payment', 'driver', now)).toMatchObject({
      confirmationDepositAmount: 210, platformFeeAmount: 10, driverSettlementAmount: 200,
    });
  });

  it('keeps the waiver when the price is negotiated', () => {
    const offer = { id: 'o1', bookingId: 'b1', amount: 900, proposedBy: 'driver', status: 'pending', createdAt: now } as any;
    const update = buildOfferAcceptanceUpdate(
      request({ status: 'negotiating', platformFeeWaived: true, currentOffer: offer, negotiationHistory: [offer] }),
      'customer',
      now
    );
    expect(update).toMatchObject({ confirmationDepositAmount: 200, platformFeeAmount: 0, driverSettlementAmount: 200 });
  });
});

describe('selectRebookCandidate', () => {
  const done = (id: string, driverId: string, completedAt: string): Partial<Booking> => ({
    id, driverId, customerId: 'c1', status: 'completed', completedAt,
  });
  const trips = [
    done('1', 'saved', '2026-10-01T00:00:00Z'),
    done('2', 'recent', '2026-12-01T00:00:00Z'),
    done('3', 'saved', '2026-09-01T00:00:00Z'),
  ];

  it('prefers a saved driver, then the most recent one', () => {
    expect(selectRebookCandidate(trips, ['saved'], [])).toMatchObject({ driverId: 'saved', isPreferred: true, tripsTogether: 2, lastBooking: { id: '1' } });
    expect(selectRebookCandidate(trips, ['never_travelled'], [])).toMatchObject({ driverId: 'recent', isPreferred: false });
  });

  it('never returns an avoided driver, even a saved one', () => {
    expect(selectRebookCandidate(trips, ['saved'], new Set(['saved']))?.driverId).toBe('recent');
    expect(selectRebookCandidate(trips, ['saved'], ['saved', 'recent'])).toBeNull();
  });

  it('needs a completed trip', () => {
    expect(selectRebookCandidate([], ['saved'], [])).toBeNull();
    expect(selectRebookCandidate([{ ...trips[0], status: 'accepted' }], [], [])).toBeNull();
  });
});

it('getQuickRebookDates offers tomorrow and the coming Saturday', () => {
  expect(getQuickRebookDates(new Date(2026, 11, 28))).toEqual([
    { key: 'tomorrow', iso: '2026-12-29' },
    { key: 'saturday', iso: '2027-01-02' },
  ]);
  // Friday: tomorrow is Saturday. Saturday: the next one is a week away.
  expect(getQuickRebookDates(new Date(2027, 0, 1))).toEqual([{ key: 'tomorrow', iso: '2027-01-02' }]);
  expect(getQuickRebookDates(new Date(2027, 0, 2))[1]).toEqual({ key: 'saturday', iso: '2027-01-09' });
});

describe('priority backup', () => {
  const now = new Date('2026-12-27T06:00:00Z');
  const haltAgreement = { mealsArrangement: 'customer_provides', returnType: 'round_trip', overnightHaltNote: 'Hotel', lockedAtAcceptance: true } as any;
  const cancelled: Partial<Booking> = {
    id: 'b1', driverId: 'd1', customerId: 'c1', status: 'cancelled_by_driver', creditCarryoverEligible: true,
    date: '29 Dec 2026', startDate: '29 Dec 2026', endDate: '31 Dec 2026', daysCount: 3, durationHours: 24,
    startTime: '10:00 AM', tripType: 'outstation', carModel: 'Hyundai Creta', carRegistrationNumber: 'MH 09 AB 1234',
    bookingMode: 'guardian', guardianDetails: { passengerName: 'Aai', passengerPhone: '9876543210' } as any,
    haltAgreement, pickupLocation: 'Shahupuri', destination: 'Goa', distanceKm: 210,
  };

  it('is offered only when the driver cancelled', () => {
    expect(isEligibleForPriorityBackupAssist(cancelled)).toBe(true);
    expect(isEligibleForPriorityBackupAssist({ status: 'cancelled', cancelledBy: 'driver' })).toBe(true);
    expect(isEligibleForPriorityBackupAssist({ status: 'cancelled', cancelledBy: 'customer' })).toBe(false);
    expect(isEligibleForPriorityBackupAssist({ status: 'cancelled_by_customer' })).toBe(false);
    expect(isEligibleForPriorityBackupAssist(null)).toBe(false);
  });

  it('carries over every trip requirement and the paid deposit', () => {
    const pickup = { area: 'Shahupuri', address: '12 Station Rd', lat: 16.7, lng: 74.2 } as any;
    expect(buildPriorityBackupSearchParams(cancelled, { pickup, updatedAt: '' }, 2, now)).toMatchObject({
      date: '29 Dec 2026', endDate: '31 Dec 2026', daysCount: 3, isMultiDay: true, duration: '24', time: '10:00 AM',
      tripType: 'outstation', carModel: 'Hyundai Creta', carRegistrationNumber: 'MH 09 AB 1234', bookingMode: 'guardian',
      guardianDetails: cancelled.guardianDetails, haltAgreement, pickup, destination: 'Goa', distanceKm: 210,
      destinationPlace: { address: 'Goa' }, excludedDriverIds: ['d1'],
      isReplacement: true, originalBookingId: 'b1', replacementAttemptCount: 1, carriedOverFromBookingId: 'b1',
    });
  });

  it('becomes a normal request once the replacement limit is reached', () => {
    const params = buildPriorityBackupSearchParams({ ...cancelled, replacementAttemptCount: 2 }, null, 2, now)!;
    expect(params).toMatchObject({ date: '29 Dec 2026', excludedDriverIds: ['d1'] });
    expect(params).not.toHaveProperty('isReplacement');
    expect(params).not.toHaveProperty('carriedOverFromBookingId');
  });

  it('starts today when the trip had begun, and is not offered once it is over', () => {
    expect(buildSearchParamsFromBooking(cancelled, null, new Date('2026-12-30T06:00:00Z'))).toMatchObject({
      date: '30 Dec 2026', daysCount: 2, duration: '16',
    });
    expect(buildPriorityBackupSearchParams(cancelled, null, 2, new Date('2027-01-03T06:00:00Z'))).toBeNull();
  });
});
