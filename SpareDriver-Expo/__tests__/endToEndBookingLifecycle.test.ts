import {
  buildDepositPaymentConfirmationUpdate,
  buildTripStartRequest,
  buildTripStartConfirmation,
  buildSafetyConcernReport,
  buildTripCompletionRequest,
  buildTripCompletionConfirmation,
  buildStatusUpdate,
  resolveActor,
  BookingRuleError,
} from '../src/utils/bookingStateMachine';
import {
  calculateDaysCount,
  calculateIndicativePrice,
  calculateAdvanceDeposit,
  calculateOvertimeCost,
  calculateNightAllowance,
  calculateFoodAllowance,
  formatCurrency,
  DEFAULT_STANDARD_RATE_CARD,
} from '../src/utils/pricingUtils';
import {
  createTimeInterval,
  hasIntervalOverlap,
  bookingToInterval,
} from '../src/utils/scheduleUtils';
import { Booking, ScheduleBlock, Review } from '../src/types';

describe('End-to-End Booking Lifecycle & Pricing Verification', () => {
  // Synthetic test accounts
  const SYNTHETIC_CUSTOMER = {
    uid: 'stIz1hiH0We0nddIH2AwU1uudtP2',
    name: 'Customer Demo',
    email: 'customer_demo@sparedriver.com',
    role: 'customer' as const,
  };

  const SYNTHETIC_DRIVER = {
    uid: 'flp0eEJ0fbaku2QiCmX0c58sDQf1',
    name: 'Driver Demo',
    email: 'driver_demo@sparedriver.com',
    role: 'driver' as const,
    dailyRateLocal: 800,
    dailyRateOutstation: 1000,
    rating: 5.0,
    reviewCount: 4,
    completedTrips: 4,
  };

  // ==========================================================================
  // PART 1: PRICING MATRIX VERIFICATION
  // ==========================================================================
  describe('1. Comprehensive Pricing Matrix Verification', () => {
    test('Local Single-Day: Base ₹800 + Mandatory Food ₹500 = ₹1,300, 20% advance = ₹260', () => {
      const days = calculateDaysCount('2026-10-25', '2026-10-25');
      expect(days).toBe(1);

      const food = calculateFoodAllowance(days);
      expect(food).toBe(500);

      const total = calculateIndicativePrice({
        tripType: 'local',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
      });
      // 1 day @ 800 + 500 food = 1300
      expect(total).toBe(1300);

      const advance = calculateAdvanceDeposit(total, undefined, DEFAULT_STANDARD_RATE_CARD);
      expect(advance).toBe(260); // 20% of 1300
    });

    test('Outstation Single-Day: Base ₹1,000 + Mandatory Food ₹500 = ₹1,500, 20% advance = ₹300', () => {
      const days = calculateDaysCount('2026-10-25', '2026-10-25');
      expect(days).toBe(1);

      const food = calculateFoodAllowance(days);
      expect(food).toBe(500);

      const total = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
      });
      // 1 day @ 1000 + 500 food = 1500
      expect(total).toBe(1500);

      const advance = calculateAdvanceDeposit(total, undefined, DEFAULT_STANDARD_RATE_CARD);
      expect(advance).toBe(300); // 20% of 1500
    });

    test('Outstation Multi-Day (3 Days): 3×₹900 (discounted) + 3×₹500 food + 2 nights (₹0) + 2 hrs overtime', () => {
      const days = calculateDaysCount('2026-10-25', '2026-10-27');
      expect(days).toBe(3);

      const food = calculateFoodAllowance(days);
      expect(food).toBe(1500); // 3 * 500

      const nights = calculateNightAllowance(2);
      expect(nights).toBe(0); // night allowance no longer charged

      const overtime = calculateOvertimeCost(2);
      expect(overtime).toBe(200); // 2 * 100

      const total = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
        nightCount: 2,
        extraHours: 2,
      });
      // 3 * 900 = 2700 + 1500 food + 0 night + 200 overtime = 4400
      expect(total).toBe(4400);

      const advance = calculateAdvanceDeposit(total, undefined, DEFAULT_STANDARD_RATE_CARD);
      expect(advance).toBe(880); // 20% of 4400
    });

    test('Zero Double-Counting: Ensuring food allowance is added exactly once', () => {
      const days = 3;
      const baseDaysCost = days * (DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate || 900); // 2700
      const foodTotal = calculateFoodAllowance(days); // 1500 (3 * 500)

      // When passing daily food allowance rate explicitly (₹500/day), total is 3*900 + 3*500 = 4200
      const totalExplicit = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
        foodAllowanceAmount: 500,
      });
      expect(totalExplicit).toBe(baseDaysCost + foodTotal);
      expect(totalExplicit).toBe(4200);

      // Without passing foodAllowanceAmount, it resolves from rateCard.foodAllowancePerDay (500)
      const totalImplicit = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
      });
      expect(totalImplicit).toBe(4200);
      expect(totalImplicit).toBe(totalExplicit);
    });

    test('Local Multi-Day with Rate Card (2 Days): 2×₹900 (multi-day rate) + 2×₹500 food = ₹2,800, advance = ₹560', () => {
      const days = 2;
      const total = calculateIndicativePrice({
        tripType: 'local',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
      });
      // 2 * 900 = 1800 + 2 * 500 food = 2800
      expect(total).toBe(2800);
      expect(calculateAdvanceDeposit(total, undefined, DEFAULT_STANDARD_RATE_CARD)).toBe(560);
    });

    test('Local Multi-Day without multi-day discount (2 Days): 2×₹800 + 2×₹500 food = ₹2,600, advance = ₹520', () => {
      const days = 2;
      const total = calculateIndicativePrice({
        tripType: 'local',
        daysCount: days,
        dailyRateLocal: 800,
        multiDayDailyRate: 0,
        foodArrangement: 'allowance',
      });
      // 2 * 800 = 1600 + 2 * 500 food = 2600
      expect(total).toBe(2600);
      expect(calculateAdvanceDeposit(total)).toBe(520);
    });
  });

  // ==========================================================================
  // PART 2: END-TO-END BOOKING LIFECYCLE SIMULATION
  // ==========================================================================
  describe('2. Synthetic Customer <-> Driver Full Booking Lifecycle', () => {
    let booking: Booking;
    let scheduleBlocks: ScheduleBlock[] = [];

    test('Step 1: Customer creates booking request with standard Kolhapur rates & ₹500/day food', () => {
      const days = calculateDaysCount('2026-10-25', '2026-10-25');
      const estimatedRate = calculateIndicativePrice({
        tripType: 'local',
        daysCount: days,
        rateCard: DEFAULT_STANDARD_RATE_CARD,
        foodArrangement: 'allowance',
      });
      const foodAllowance = calculateFoodAllowance(days);
      const advanceDeposit = calculateAdvanceDeposit(estimatedRate, undefined, DEFAULT_STANDARD_RATE_CARD);

      booking = {
        id: 'book-e2e-synthetic-001',
        customerId: SYNTHETIC_CUSTOMER.uid,
        customerName: SYNTHETIC_CUSTOMER.name,
        driverId: SYNTHETIC_DRIVER.uid,
        driverSummary: {
          id: SYNTHETIC_DRIVER.uid,
          name: SYNTHETIC_DRIVER.name,
          dailyRateLocal: SYNTHETIC_DRIVER.dailyRateLocal,
          dailyRateOutstation: SYNTHETIC_DRIVER.dailyRateOutstation,
          avgRating: SYNTHETIC_DRIVER.rating,
          reviewCount: SYNTHETIC_DRIVER.reviewCount,
          completedTrips: SYNTHETIC_DRIVER.completedTrips,
          advanceDepositRequired: advanceDeposit,
        } as any,
        date: '2026-10-25',
        startDate: '2026-10-25',
        endDate: '2026-10-25',
        daysCount: 1,
        startTime: '09:00 AM',
        durationHours: 8,
        serviceType: 'local_daily',
        tripType: 'local',
        pickupLocation: 'Mahalaxmi Temple, Kolhapur',
        pickupArea: 'Kolhapur City',
        foodArrangement: 'allowance',
        foodAllowanceAmount: foodAllowance,
        estimatedRate,
        indicativePrice: estimatedRate,
        status: 'requested',
        createdAt: '2026-10-25T08:00:00.000Z',
      };

      expect(booking.status).toBe('requested');
      expect(booking.estimatedRate).toBe(1300);
      expect(booking.foodAllowanceAmount).toBe(500);
      expect(advanceDeposit).toBe(260);
      expect(booking.customerId).toBe(SYNTHETIC_CUSTOMER.uid);
      expect(booking.driverId).toBe(SYNTHETIC_DRIVER.uid);
    });

    test('Step 2: Driver accepts booking (-> awaiting payment) and Customer confirms deposit -> accepted + schedule block', () => {
      const actor = resolveActor(booking, SYNTHETIC_DRIVER.uid);
      expect(actor).toBe('driver');

      const nowIso = '2026-10-25T08:30:00.000Z';
      const statusUpdate = buildStatusUpdate(booking, 'accepted', actor, nowIso);
      booking = {
        ...booking,
        ...statusUpdate,
      };

      expect(booking.status).toBe('awaiting_confirmation_payment');
      expect(booking.escrowStatus).toBe('pending_payment');
      expect(booking.agreedPrice).toBe(1300);
      expect(booking.agreedVia).toBe('standard');

      const paymentUpdate = buildDepositPaymentConfirmationUpdate(booking, SYNTHETIC_CUSTOMER.uid, {
        paymentMode: 'razorpay_test_demo',
        paymentId: 'pay_e2e_test_001',
        nowIso: '2026-10-25T08:35:00.000Z',
      });
      booking = {
        ...booking,
        ...paymentUpdate,
      };

      expect(booking.status).toBe('accepted');
      expect(booking.escrowStatus).toBe('held');

      // Create driver's schedule block
      const newBlock: ScheduleBlock = {
        id: `block-${booking.id}`,
        driverId: booking.driverId,
        date: booking.date,
        startTime: '09:00',
        endTime: '17:00',
        type: 'BOOKED',
        bookingId: booking.id,
      };
      scheduleBlocks.push(newBlock);

      expect(scheduleBlocks).toHaveLength(1);
      expect(scheduleBlocks[0].bookingId).toBe(booking.id);
    });

    test('Step 3: Schedule conflict prevention rejects overlapping booking request for same driver and date', () => {
      const conflictingBooking: Booking = {
        id: 'book-conflict-999',
        customerId: 'another-customer-uid',
        driverId: SYNTHETIC_DRIVER.uid,
        date: '2026-10-25',
        startDate: '2026-10-25',
        endDate: '2026-10-25',
        startTime: '10:00 AM',
        durationHours: 6,
        status: 'requested',
      } as any;

      const requestedInterval = bookingToInterval(conflictingBooking);
      const existingInterval = bookingToInterval(booking);

      const hasConflict = hasIntervalOverlap(requestedInterval, existingInterval);
      expect(hasConflict).toBe(true);
    });

    test('Step 4: Driver requests trip start ("Driver has arrived")', () => {
      const now = '2026-10-25T09:00:00.000Z';
      const driverCoords = { lat: 16.6946, lng: 74.2250 }; // Near Mahalaxmi Temple, Kolhapur

      const startReq = buildTripStartRequest(booking, SYNTHETIC_DRIVER.uid, now, driverCoords);
      booking = { ...booking, ...startReq };

      expect(booking.startConfirmation).toBeDefined();
      expect(booking.startConfirmation?.status).toBe('pending');
      expect(booking.startConfirmation?.requestedBy).toBe('driver');
      expect(booking.startConfirmation?.requestedAt).toBe(now);
      expect(booking.startConfirmation?.driverLocation).toEqual(driverCoords);
      // Status remains 'accepted' until customer confirms
      expect(booking.status).toBe('accepted');
    });

    test('Step 5: Customer safety concern halts trip start and logs concern', () => {
      const reportTime = '2026-10-25T09:02:00.000Z';
      const concernReason = 'Driver vehicle licence plate does not match profile.';

      const safetyReport = buildSafetyConcernReport(booking, SYNTHETIC_CUSTOMER.uid, concernReason, reportTime);
      const pausedBooking = { ...booking, ...safetyReport };

      expect(pausedBooking.startConfirmation?.status).toBe('safety_concern');
      expect(pausedBooking.safetyConcernReported).toBe(true);
      expect(pausedBooking.safetyConcernDetails).toBe(concernReason);
      expect(pausedBooking.status).toBe('accepted'); // Does NOT advance to in_progress
    });

    test('Step 6: Customer confirms driver arrival and begins trip -> status transitions to in_progress', () => {
      // Re-issue clean pending arrival
      booking.startConfirmation = {
        status: 'pending',
        requestedBy: 'driver',
        requestedAt: '2026-10-25T09:05:00.000Z',
      };

      const confirmTime = '2026-10-25T09:07:00.000Z';
      const customerCoords = { lat: 16.6947, lng: 74.2251 };

      const startConfirm = buildTripStartConfirmation(booking, SYNTHETIC_CUSTOMER.uid, confirmTime, customerCoords);
      booking = { ...booking, ...startConfirm };

      expect(booking.status).toBe('in_progress');
      expect(booking.startConfirmation?.status).toBe('confirmed');
      expect(booking.startConfirmation?.confirmedBy).toBe('customer');
      expect(booking.startConfirmation?.confirmedAt).toBe(confirmTime);
      expect(booking.startConfirmation?.customerLocation).toEqual(customerCoords);
    });

    test('Step 7: Driver requests trip completion with final details', () => {
      const compTime = '2026-10-25T17:00:00.000Z';
      const completionDetails = {
        odometerReading: 45820,
        tollOrExtraCharges: 150,
        location: { lat: 16.7050, lng: 74.2433 },
      };

      const compReq = buildTripCompletionRequest(booking, SYNTHETIC_DRIVER.uid, compTime, completionDetails);
      booking = { ...booking, ...compReq };

      expect(booking.completionConfirmation).toBeDefined();
      expect(booking.completionConfirmation?.status).toBe('pending');
      expect(booking.completionConfirmation?.requestedBy).toBe('driver');
      expect(booking.completionConfirmation?.requestedAt).toBe(compTime);
      expect(booking.completionConfirmation?.odometerReading).toBe(45820);
      expect(booking.completionConfirmation?.tollOrExtraCharges).toBe(150);
      // Status remains in_progress until customer confirms
      expect(booking.status).toBe('in_progress');
    });

    test('Step 8: Customer confirms trip completion -> status transitions to completed, blocks released', () => {
      const confirmTime = '2026-10-25T17:05:00.000Z';
      const custEndCoords = { lat: 16.7051, lng: 74.2434 };

      const compConfirm = buildTripCompletionConfirmation(booking, SYNTHETIC_CUSTOMER.uid, confirmTime, custEndCoords);
      booking = { ...booking, ...compConfirm };

      expect(booking.status).toBe('completed');
      expect(booking.completionConfirmation?.status).toBe('confirmed');
      expect(booking.completionConfirmation?.confirmedBy).toBe('customer');
      expect(booking.completionConfirmation?.confirmedAt).toBe(confirmTime);
      expect(booking.completionConfirmation?.customerLocation).toEqual(custEndCoords);

      // Clean up schedule blocks
      scheduleBlocks = scheduleBlocks.filter((b) => b.bookingId !== booking.id);
      expect(scheduleBlocks).toHaveLength(0);
    });

    test('Step 9: Customer submits verified review -> verified badge set, rating updated, duplicate blocked', () => {
      // Simulate ReviewService logic on completed booking
      expect(booking.status).toBe('completed');

      const existingReviews: Review[] = [];

      // Review submission simulation
      const submitReview = (reviewerUid: string, rating: number, text: string, consent: boolean = false): Review => {
        if (booking.status !== 'completed') throw new Error('Only completed bookings can be reviewed.');
        if (booking.customerId !== reviewerUid && booking.driverId !== reviewerUid) {
          throw new Error('You did not participate in this booking.');
        }
        if (existingReviews.some((r) => r.bookingId === booking.id && r.reviewerUid === reviewerUid)) {
          throw new Error('You have already reviewed this booking.');
        }

        const newReview: Review = {
          id: `rev-${Date.now()}`,
          bookingId: booking.id,
          reviewerUid,
          reviewerName: SYNTHETIC_CUSTOMER.name,
          revieweeUid: SYNTHETIC_DRIVER.uid,
          rating,
          reviewText: text,
          createdAt: new Date().toISOString(),
          isVerifiedTrip: true,
          customerReferenceConsent: consent,
        };
        existingReviews.push(newReview);

        // Update driver stats
        const currentRating = SYNTHETIC_DRIVER.rating;
        const currentCount = SYNTHETIC_DRIVER.completedTrips;
        const newCount = currentCount + 1;
        const newAvg = ((currentRating * currentCount) + rating) / newCount;
        SYNTHETIC_DRIVER.rating = Math.round(newAvg * 10) / 10;
        SYNTHETIC_DRIVER.completedTrips = newCount;
        SYNTHETIC_DRIVER.reviewCount = newCount;

        return newReview;
      };

      const review = submitReview(
        SYNTHETIC_CUSTOMER.uid,
        5,
        'Excellent safe driving through Kolhapur traffic! Highly recommended.',
        true
      );

      expect(review.isVerifiedTrip).toBe(true);
      expect(review.rating).toBe(5);
      expect(review.customerReferenceConsent).toBe(true);
      expect(review.revieweeUid).toBe(SYNTHETIC_DRIVER.uid);

      // Verification of driver stat update: (5.0 * 4 + 5) / 5 = 5.0, count = 5
      expect(SYNTHETIC_DRIVER.completedTrips).toBe(5);
      expect(SYNTHETIC_DRIVER.rating).toBe(5.0);

      // Attempt duplicate review from same customer -> must throw
      expect(() => {
        submitReview(SYNTHETIC_CUSTOMER.uid, 4, 'Trying duplicate review');
      }).toThrow('You have already reviewed this booking.');

      // Attempt review from unauthorized outsider -> must throw
      expect(() => {
        submitReview('unauthorized-user-uid', 5, 'Spam review');
      }).toThrow('You did not participate in this booking.');
    });
  });
});
