import * as fs from 'fs';
import * as path from 'path';
import {
  BookingRuleError,
  MAX_REPLACEMENT_ATTEMPTS,
  buildMidTripCancelConfirmation,
  buildMidTripCancelRequest,
  buildMidTripSafetyEscalationCancel,
  buildTripCompletionRequest,
  calculateCustomerCancellationMetrics,
} from '../src/utils/bookingStateMachine';
import {
  calculateMonthlyEarningsSummary,
  generateHtmlReport,
} from '../src/utils/pdfReportGenerator';
import { BookingService } from '../src/services/bookingService';
import { ReportService } from '../src/services/reportService';
import { Booking } from '../src/types';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: { uid: 'cust_1' } })),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn(() => ({})),
  doc: jest.fn((_db: any, _col: string, id?: string) => ({ id: id || 'doc_1' })),
  getDoc: jest.fn(async () => ({ exists: () => false })),
  getDocs: jest.fn(async () => ({ docs: [] })),
  setDoc: jest.fn(async () => {}),
  updateDoc: jest.fn(async () => {}),
  deleteDoc: jest.fn(async () => {}),
  query: jest.fn((ref: any) => ref),
  where: jest.fn(() => ({})),
  runTransaction: jest.fn(),
}));

describe('Phase 4B: Completion Extras, Monthly PDF Math, Split Mid-Trip Cancel & Replacement Cap', () => {
  const baseInProgressBooking: Booking = {
    id: 'b_4b_1',
    customerId: 'cust_1',
    customerName: 'Ananya Deshmukh',
    driverId: 'drv_1',
    date: '10 Dec 2026',
    startDate: '10 Dec 2026',
    endDate: '10 Dec 2026',
    startTime: '09:00 AM',
    durationHours: 10,
    pickupLocation: 'Pune Station',
    serviceType: 'outstation_daily',
    tripType: 'outstation',
    tripDirection: 'one_way',
    vehicleType: 'suv_muv',
    daysCount: 1,
    baseDriverWage: 1150,
    agreedDriverWage: 1100,
    overtimeAmount: 200,
    nightAllowanceAmount: 0,
    returnTransitAmount: 500,
    distanceSurchargeAmount: 0,
    foodArrangement: 'provided_by_customer',
    foodAllowanceAmount: 0,
    agreedPrice: 1800,
    estimatedRate: 1850,
    status: 'in_progress',
  };

  test('1. Trip completion request persists odometer, tolls/extras & notes, and validates bad inputs', () => {
    const update = buildTripCompletionRequest(
      baseInProgressBooking,
      'drv_1',
      '2026-12-06T12:00:00.000Z',
      {
        odometerReading: 45230,
        tollOrExtraCharges: 320,
        notes: 'Expressway toll + airport parking',
      }
    );

    expect(update.completionConfirmation).toMatchObject({
      status: 'pending',
      requestedBy: 'driver',
      odometerReading: 45230,
      tollOrExtraCharges: 320,
      notes: 'Expressway toll + airport parking',
    });

    const finalPayable =
      (baseInProgressBooking.agreedPrice || 0) +
      (update.completionConfirmation?.tollOrExtraCharges || 0);
    expect(finalPayable).toBe(2120);

    expect(() =>
      buildTripCompletionRequest(baseInProgressBooking, 'drv_1', '2026-12-06T12:00:00.000Z', {
        odometerReading: 10.5,
      })
    ).toThrow(BookingRuleError);

    expect(() =>
      buildTripCompletionRequest(baseInProgressBooking, 'drv_1', '2026-12-06T12:00:00.000Z', {
        tollOrExtraCharges: -50,
      })
    ).toThrow(BookingRuleError);
  });

  test('2. Monthly earnings report honors ₹0 food opt-out, Phase 4A breakdown, and 35-trip non-truncated dataset', () => {
    const completedOptOut: Booking = {
      ...baseInProgressBooking,
      id: 'c_opt_out',
      status: 'completed',
      completionConfirmation: {
        status: 'confirmed',
        requestedBy: 'driver',
        tollOrExtraCharges: 300,
      },
    };

    const completedWithFood: Booking = {
      id: 'c_with_food',
      customerId: 'cust_2',
      customerName: 'Rohan Joshi',
      driverId: 'drv_1',
      date: '12 Dec 2026',
      startTime: '09:00 AM',
      durationHours: 8,
      pickupLocation: 'Mumbai',
      serviceType: 'local_daily',
      tripType: 'local',
      daysCount: 2,
      agreedDriverWage: 1800,
      foodArrangement: 'allowance',
      foodAllowanceAmount: 1000,
      agreedPrice: 2800,
      estimatedRate: 2800,
      status: 'completed',
      completionConfirmation: {
        status: 'confirmed',
        requestedBy: 'driver',
        tollOrExtraCharges: 150,
      },
    };

    const legacyDriverSelf: Booking = {
      id: 'c_legacy_self',
      customerId: 'cust_3',
      driverId: 'drv_1',
      date: '15 Dec 2026',
      startTime: '09:00 AM',
      durationHours: 8,
      pickupLocation: 'Nashik',
      serviceType: 'local_daily',
      tripType: 'local',
      daysCount: 1,
      foodArrangement: 'driver_self',
      agreedPrice: 800,
      estimatedRate: 800,
      status: 'completed',
    };

    const summary = calculateMonthlyEarningsSummary(
      [completedOptOut, completedWithFood, legacyDriverSelf],
      { id: 'drv_1', name: 'Suresh Kale', phone: '+919876543210' },
      2026,
      12
    );

    // c_opt_out: wage 1100 + overtime 200 + return 500 = 1800 earnings, food 0, tolls 300
    // c_with_food: wage 1800 earnings, food 1000, tolls 150
    // c_legacy_self: 800 earnings, food 0, tolls 0
    expect(summary.totalFoodAllowance).toBe(1000);
    expect(summary.totalTollsAndExtras).toBe(450);
    expect(summary.totalCustomerReimbursements).toBe(1450);
    expect(summary.totalDriverEarnings).toBe(1800 + 1800 + 800);
    expect(summary.totalGrossRevenue).toBe(summary.totalDriverEarnings + summary.totalCustomerReimbursements);
    expect(summary.serviceRegion).toBe('Registered Service Region, Maharashtra');

    // Verify 35-trip statement retains all 35 rows and HTML renders cleanly
    const manyTrips: Booking[] = Array.from({ length: 35 }, (_, idx) => ({
      ...completedOptOut,
      id: `bulk_${idx + 1}`,
      date: `${String((idx % 28) + 1).padStart(2, '0')} Dec 2026`,
    }));
    const bulkSummary = calculateMonthlyEarningsSummary(manyTrips, { id: 'drv_1', name: 'Suresh' }, 2026, 12);
    expect(bulkSummary.completedTripCount).toBe(35);
    expect(bulkSummary.items).toHaveLength(35);
    expect(bulkSummary.totalFoodAllowance).toBe(0);
    const html = generateHtmlReport(bulkSummary);
    expect(html).not.toContain('Kolhapur');
    expect(html).not.toContain('₹500/d');

    // Verify Kotlin PdfReportModule implements multi-page pagination and removes Kolhapur hardcoding
    const ktPath = path.resolve(__dirname, '../android/app/src/main/java/com/sparedriver/PdfReportModule.kt');
    const ktSource = fs.readFileSync(ktPath, 'utf8');
    expect(ktSource).not.toContain('Kolhapur');
    expect(ktSource).not.toContain('Math.min(items.length(), 25)');
    expect(ktSource).toContain('Page $pageIndex of $totalPages');
    expect(ktSource).toContain('drawContinuationHeader');
    expect(ktSource).toContain('drawFinalSummaryTotals');
  });

  test('3. Split mid-trip cancellation: Path A awaits driver confirmation; Path B escalates immediately & freezes penalty', async () => {
    // Path A: Routine early end stays in_progress until driver confirms
    const reqUpdate = buildMidTripCancelRequest(
      baseInProgressBooking,
      'cust_1',
      'Meeting finished early, vehicle parked safely',
      '2026-12-06T12:30:00.000Z'
    );
    expect(reqUpdate.status).toBeUndefined();
    expect(reqUpdate.midTripCancelRequest?.status).toBe('pending');

    const pendingBooking: Booking = { ...baseInProgressBooking, ...reqUpdate };
    const confUpdate = buildMidTripCancelConfirmation(
      pendingBooking,
      'drv_1',
      '2026-12-06T12:35:00.000Z'
    );
    expect(confUpdate.status).toBe('cancelled_by_customer');
    expect(confUpdate.midTripCancelRequest?.status).toBe('confirmed');
    expect(confUpdate.cancellationReason).toBe('Meeting finished early, vehicle parked safely');

    // Path B: Safety escalation cancels immediately without driver confirmation and freezes penalty
    const escUpdate = buildMidTripSafetyEscalationCancel(
      baseInProgressBooking,
      'cust_1',
      'Driver drove rashly and shouted when asked to slow down',
      '2026-12-06T13:00:00.000Z'
    );
    expect(escUpdate.status).toBe('cancelled_by_customer');
    expect(escUpdate.safetyEscalation).toBe(true);
    expect(escUpdate.cancellationPenaltyFrozen).toBe(true);

    // Execute full BookingService.escalateAndCancelMidTrip verifying private Admin report creation
    const firestoreMod = require('@react-native-firebase/firestore');
    const mockTxUpdate = jest.fn();
    firestoreMod.runTransaction.mockImplementationOnce(async (_db: any, fn: any) => {
      await fn({
        get: async () => ({ exists: () => true, id: baseInProgressBooking.id, data: () => baseInProgressBooking }),
        update: mockTxUpdate,
      });
    });
    const reportSpy = jest.spyOn(ReportService, 'submitReport').mockResolvedValueOnce(undefined);

    const cancelledBooking = await BookingService.escalateAndCancelMidTrip(
      baseInProgressBooking.id,
      'Driver behaved rudely and refused to stop safely'
    );
    expect(cancelledBooking.status).toBe('cancelled_by_customer');
    expect(cancelledBooking.cancellationPenaltyFrozen).toBe(true);
    expect(reportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        reportedUserId: 'drv_1',
        bookingId: 'b_4b_1',
        safetyEscalation: true,
        penaltyFrozenPendingAdminReview: true,
      })
    );
    reportSpy.mockRestore();

    // Penalty freeze excludes safety-escalated trip from customer cancellation rate penalty
    const metrics = calculateCustomerCancellationMetrics([
      { ...baseInProgressBooking, id: 'm1', status: 'completed' },
      { ...baseInProgressBooking, id: 'm2', status: 'cancelled_by_customer', cancellationPenaltyFrozen: true },
    ]);
    expect(metrics.frozenCancellations).toBe(1);
    expect(metrics.penalizedCancellations).toBe(0);
    expect(metrics.cancellationRatePercent).toBe(0);
  });

  test('4. Replacement cap blocks attempt #3 (replacementAttemptCount >= MAX_REPLACEMENT_ATTEMPTS) & firestore.rules align', async () => {
    expect(MAX_REPLACEMENT_ATTEMPTS).toBe(2);

    await expect(
      BookingService.createBookingRequest({
        customerId: 'cust_1',
        driverId: 'drv_4',
        date: '16 Dec 2026',
        startTime: '09:00 AM',
        durationHours: 8,
        pickupLocation: 'Pune',
        serviceType: 'local_daily',
        estimatedRate: 1300,
        isReplacement: true,
        originalBookingId: 'orig_1',
        replacementAttemptCount: 3,
      })
    ).rejects.toMatchObject({ code: 'replacement_limit_reached' });

    const rulesPath = path.resolve(__dirname, '../firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');
    expect(rules).toContain('b.replacementAttemptCount <= 2');
    expect(rules).toContain('midTripCancelRequest.status');
    expect(rules).toContain('after.safetyEscalation == true');
    expect(rules).toContain('after.cancellationPenaltyFrozen == true');
    expect(rules).toContain('odometerReading');
    expect(rules).toContain('tollOrExtraCharges');
  });
});
