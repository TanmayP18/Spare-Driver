import {
  buildDepositPaymentConfirmationUpdate,
  buildMidTripCancelConfirmation,
  buildMidTripSafetyEscalationCancel,
  buildOfferAcceptanceUpdate,
  buildStandardAcceptanceUpdate,
  buildStatusUpdate,
  buildTripCompletionConfirmation,
  calculateCancellationRefundBreakdown,
  evaluateCancellationRefundPolicy,
  occupiesDriverSchedule,
} from '../src/utils/bookingStateMachine';
import { canViewExactTripLocation } from '../src/utils/locationUtils';
import {
  DEFAULT_STANDARD_RATE_CARD,
  getCanonicalBookingStatus,
  resolveEscrowTerms,
} from '../src/utils/pricingUtils';
import {
  calculateMonthlyEarningsSummary,
  filterCompletedBookingsForMonth,
  generateHtmlReport,
} from '../src/utils/pdfReportGenerator';
import { validateRazorpayTestKey } from '../src/components/RazorpayCheckoutModal';
import {
  DIGILOCKER_ALLOWED_SCOPES,
  DigiLockerService,
  SANDBOX_SAMPLE_DL,
} from '../src/services/digilockerService';
import { isGeminiSummaryConfigured } from '../src/services/aiSummaryService';
import { Booking } from '../src/types';

jest.mock('react-native-webview', () => ({
  WebView: 'WebView',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));

jest.mock('@react-native-firebase/firestore', () => {
  const store = new Map<string, any>();
  return {
    getFirestore: jest.fn(() => ({})),
    collection: jest.fn((_db: any, name: string) => ({ path: name })),
    doc: jest.fn((...args: any[]) => {
      const path = args.length === 3 ? `${args[1]}/${args[2]}` : 'digilocker_sessions/mock-1';
      return { path, id: args[2] || 'mock-1' };
    }),
    getDoc: jest.fn(async (ref: any) => ({
      exists: () => store.has(ref.path),
      data: () => store.get(ref.path),
    })),
    setDoc: jest.fn(async (ref: any, data: any) => {
      store.set(ref.path, data);
    }),
    updateDoc: jest.fn(async (ref: any, data: any) => {
      store.set(ref.path, { ...(store.get(ref.path) || {}), ...data });
    }),
    getDocs: jest.fn(async () => ({ docs: [] })),
    query: jest.fn((c: any) => c),
    where: jest.fn(),
  };
});

const baseBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'bk_6a_1',
  customerId: 'cust_6a',
  driverId: 'drv_6a',
  date: '2026-12-20',
  startDate: '2026-12-20',
  endDate: '2026-12-20',
  startTime: '09:00 AM',
  durationHours: 8,
  pickupLocation: 'Kothrud, Pune',
  serviceType: 'local_daily',
  tripType: 'local',
  daysCount: 1,
  estimatedRate: 1300,
  indicativePrice: 1300,
  foodAllowanceAmount: 500,
  status: 'requested',
  ...overrides,
});

describe('Phase 6A — ₹210 Escrow Deposit, Policy Matrix, Monthly Split, Razorpay Guard & DigiLocker Sandbox', () => {
  describe('1. Escrow Terms Resolution & Deposit Split Defaults', () => {
    it('resolves ₹210 deposit, ₹10 fee, ₹200 driver settlement, 8h/15m/30m defaults', () => {
      const terms = resolveEscrowTerms(DEFAULT_STANDARD_RATE_CARD);
      expect(terms.confirmationDepositAmount).toBe(210);
      expect(terms.platformFeeAmount).toBe(10);
      expect(terms.driverSettlementAmount).toBe(200);
      expect(terms.freeCancellationHours).toBe(8);
      expect(terms.sameDayGraceMinutes).toBe(15);
      expect(terms.paymentWindowMinutes).toBe(30);
    });

    it('honors Admin window overrides but keeps the deposit split fixed', () => {
      const custom = resolveEscrowTerms({
        ...DEFAULT_STANDARD_RATE_CARD,
        confirmationDepositAmount: 300,
        platformBookingFee: 25,
        freeCancellationHours: 12,
        sameDayGraceMinutes: 20,
        paymentWindowMinutes: 45,
      });
      expect(custom.confirmationDepositAmount).toBe(210);
      expect(custom.platformFeeAmount).toBe(10);
      expect(custom.driverSettlementAmount).toBe(200);
      expect(custom.freeCancellationHours).toBe(12);
      expect(custom.sameDayGraceMinutes).toBe(20);
      expect(custom.paymentWindowMinutes).toBe(45);
    });
  });

  describe('2. Two-Step Acceptance -> Deposit Payment -> Accepted State Machine', () => {
    it('moves to awaiting_confirmation_payment without locking schedule or unlocking pickup', () => {
      const acceptTime = '2026-12-18T10:00:00.000Z';
      const update = buildStandardAcceptanceUpdate(baseBooking(), 'driver', acceptTime);

      expect(update.status).toBe('awaiting_confirmation_payment');
      expect(update.escrowStatus).toBe('pending_payment');
      expect(update.confirmationDepositAmount).toBe(210);
      expect(update.platformFeeAmount).toBe(10);
      expect(update.driverSettlementAmount).toBe(200);
      expect(update.collectFromCustomerAmount).toBe(1100);
      expect(update.paymentDeadlineAt).toBe('2026-12-18T10:30:00.000Z');

      expect(occupiesDriverSchedule({ status: 'awaiting_confirmation_payment', agreedPrice: 1300, escrowStatus: 'pending_payment' })).toBe(false);
      expect(canViewExactTripLocation({ status: 'awaiting_confirmation_payment' }, 'driver')).toBe(false);
      expect(getCanonicalBookingStatus(baseBooking({ status: 'awaiting_confirmation_payment', escrowStatus: 'pending_payment', agreedPrice: 1300 }))).toBe('awaiting_confirmation_payment');
    });

    it('confirms deposit payment inside 30-min window, locks schedule, and unlocks pickup', () => {
      const acceptTime = '2026-12-18T10:00:00.000Z';
      const pending = {
        ...baseBooking(),
        ...buildStandardAcceptanceUpdate(baseBooking(), 'driver', acceptTime),
      } as Booking;

      const paidUpdate = buildDepositPaymentConfirmationUpdate(pending, 'cust_6a', {
        paymentMode: 'razorpay_test_demo',
        paymentId: 'pay_test_rzp_123',
        nowIso: '2026-12-18T10:12:00.000Z',
      });

      expect(paidUpdate.status).toBe('accepted');
      expect(paidUpdate.escrowStatus).toBe('held');
      expect(paidUpdate.paymentMode).toBe('razorpay_test_demo');
      expect(paidUpdate.paymentId).toBe('pay_test_rzp_123');
      expect(paidUpdate.paidAt).toBe('2026-12-18T10:12:00.000Z');

      expect(occupiesDriverSchedule({ status: 'accepted', agreedPrice: 1300, escrowStatus: 'held' })).toBe(true);
      expect(canViewExactTripLocation({ status: 'accepted' }, 'driver')).toBe(true);
    });

    it('supports replacement credit carryover confirmation mode cleanly', () => {
      const pending = baseBooking({
        status: 'awaiting_confirmation_payment',
        escrowStatus: 'pending_payment',
        agreedPrice: 1300,
        paymentDeadlineAt: '2026-12-18T10:30:00.000Z',
        carriedOverFromBookingId: 'bk_old_drv_cancel',
      });

      const paidUpdate = buildDepositPaymentConfirmationUpdate(pending, 'cust_6a', {
        paymentMode: 'replacement_credit_carryover',
        paymentId: 'credit_bk_old_drv_cancel',
        nowIso: '2026-12-18T10:05:00.000Z',
      });

      expect(paidUpdate.status).toBe('accepted');
      expect(paidUpdate.escrowStatus).toBe('held');
      expect(paidUpdate.paymentMode).toBe('replacement_credit_carryover');
    });

    it('rejects deposit payment after the 30-minute deadline expires', () => {
      const pending = baseBooking({
        status: 'awaiting_confirmation_payment',
        escrowStatus: 'pending_payment',
        agreedPrice: 1300,
        paymentDeadlineAt: '2026-12-18T10:30:00.000Z',
      });

      expect(() =>
        buildDepositPaymentConfirmationUpdate(pending, 'cust_6a', {
          paymentMode: 'razorpay_test_demo',
          paymentId: 'pay_late',
          nowIso: '2026-12-18T10:31:00.000Z',
        })
      ).toThrow(/30-minute confirmation payment window has expired/i);
    });

    it('transitions negotiated offer acceptance to awaiting_confirmation_payment', () => {
      const negotiated = baseBooking({
        status: 'negotiating',
        currentOffer: {
          id: 'off_6a',
          bookingId: 'bk_6a_1',
          amount: 1100,
          proposedBy: 'driver',
          status: 'pending',
          createdAt: '2026-12-18T09:50:00.000Z',
        },
        negotiationHistory: [],
      });

      const update = buildOfferAcceptanceUpdate(negotiated, 'customer', '2026-12-18T09:55:00.000Z', 'off_6a');
      expect(update.status).toBe('awaiting_confirmation_payment');
      expect(update.escrowStatus).toBe('pending_payment');
      expect(update.agreedPrice).toBe(1600); // 1100 wage + 500 food
      expect(update.collectFromCustomerAmount).toBe(1400); // 1600 - 200 driver advance
    });
  });

  describe('V2.5 cancellation refunds (₹210 = ₹200 + ₹10)', () => {
    const startMs = new Date(2026, 11, 20, 9, 0, 0).getTime();
    const HOUR = 60 * 60 * 1000;
    const at = (hoursBeforeStart: number) => new Date(startMs - hoursBeforeStart * HOUR);
    const held = (overrides: Partial<Booking> = {}): Booking =>
      baseBooking({
        status: 'accepted',
        escrowStatus: 'held',
        confirmationDepositAmount: 210,
        platformFeeAmount: 10,
        driverSettlementAmount: 200,
        agreedPrice: 1000,
        startDate: '2026-12-20',
        date: '2026-12-20',
        startTime: '09:00 AM',
        paidAt: at(48).toISOString(),
        ...overrides,
      });

    it.each([24, 8])('customer cancels %ih before start: ₹200 back, ₹10 kept', (hours) => {
      expect(calculateCancellationRefundBreakdown(held(), 'customer', at(hours))).toEqual({
        customerRefundAmount: 200,
        retainedPlatformFee: 10,
        driverPayoutAmount: 0,
        isFreeWindow: true,
        reasonCode: 'free_cancel_over_8h',
      });
    });

    it('customer cancels a same-day booking inside the 15m grace: ₹200 back, ₹10 kept', () => {
      const b = held({ paidAt: at(4).toISOString() });
      const tenMinutesLater = new Date(at(4).getTime() + 10 * 60 * 1000);
      expect(calculateCancellationRefundBreakdown(b, 'customer', tenMinutesLater)).toEqual({
        customerRefundAmount: 200,
        retainedPlatformFee: 10,
        driverPayoutAmount: 0,
        isFreeWindow: true,
        reasonCode: 'same_day_grace_15m',
      });
    });

    it('customer cancels late: ₹200 goes to the driver, ₹10 kept', () => {
      expect(calculateCancellationRefundBreakdown(held(), 'customer', at(7.9))).toEqual({
        customerRefundAmount: 0,
        retainedPlatformFee: 10,
        driverPayoutAmount: 200,
        isFreeWindow: false,
        reasonCode: 'late_cancel_forfeited',
      });
    });

    it.each([24, 1])('driver cancels %ih before start: full ₹210 back', (hours) => {
      expect(calculateCancellationRefundBreakdown(held(), 'driver', at(hours))).toEqual({
        customerRefundAmount: 210,
        retainedPlatformFee: 0,
        driverPayoutAmount: 0,
        isFreeWindow: false,
        reasonCode: 'driver_cancelled_refund',
      });
    });

    it('writes the previewed amounts to the booking', () => {
      const byCustomer = buildStatusUpdate(held(), 'cancelled_by_customer', 'customer', at(24).toISOString());
      expect(byCustomer).toMatchObject({ escrowStatus: 'refunded_to_customer', refundAmount: 200, driverCompensationAmount: 0 });
      const byDriver = buildStatusUpdate(held(), 'cancelled_by_driver', 'driver', at(1).toISOString());
      expect(byDriver).toMatchObject({ escrowStatus: 'refunded_to_customer', refundAmount: 210 });
    });

    it('monthly statement gives the driver 100% of the fare', () => {
      const done = held({ id: 'bk_v25', status: 'completed', escrowStatus: 'released_to_driver', foodAllowanceAmount: 0 });
      const summary = calculateMonthlyEarningsSummary([done], { id: 'drv_6a' }, 2026, 12);
      expect(summary.totalDirectCashUpiCollected).toBe(800);
      expect(summary.totalPlatformSettlements).toBe(200);
      expect(summary.totalGrossRevenue).toBe(1000);
    });
  });

  describe('3. Full Cancellation, Refund & Forfeiture Policy Matrix', () => {
    const heldAccepted = (overrides: Partial<Booking> = {}): Booking =>
      baseBooking({
        status: 'accepted',
        escrowStatus: 'held',
        confirmationDepositAmount: 200,
        platformFeeAmount: 10,
        driverSettlementAmount: 190,
        agreedPrice: 1300,
        startDate: '2026-12-20',
        date: '2026-12-20',
        startTime: '09:00 AM',
        paidAt: '2026-12-19T08:00:00.000Z',
        ...overrides,
      });

    it('pre-payment cancel on awaiting_confirmation_payment requires no refund', () => {
      const b = baseBooking({ status: 'awaiting_confirmation_payment', escrowStatus: 'pending_payment' });
      const res = evaluateCancellationRefundPolicy(b, 'customer', '2026-12-18T10:10:00.000Z');
      expect(res.escrowStatus).toBe('not_required');
      expect(res.refundAmount).toBe(0);
    });

    it('customer cancel >8 hours before start yields 100% ₹200 refund on a pre-V2.5 booking', () => {
      const b = heldAccepted(); // starts 2026-12-20 09:00 IST (03:30 UTC)
      const cancelTime = '2026-12-19T10:00:00.000Z'; // > 17h before start
      const policy = evaluateCancellationRefundPolicy(b, 'customer', cancelTime);
      expect(policy.escrowStatus).toBe('refunded_to_customer');
      expect(policy.refundAmount).toBe(200);
      expect(policy.cancellationPolicyOutcome).toBe('free_cancel_over_8h');

      const update = buildStatusUpdate(b, 'cancelled_by_customer', 'customer', cancelTime);
      expect(update.escrowStatus).toBe('refunded_to_customer');
      expect(update.refundAmount).toBe(200);
    });

    it('customer cancel <=8h before start within 15m same-day grace before driver arrival grants free refund', () => {
      // Trip starts 2026-12-20 09:00 local; paid 5 mins ago; driver hasn't arrived
      const startMs = new Date(2026, 11, 20, 9, 0, 0).getTime();
      const paidIso = new Date(startMs - 4 * 60 * 60 * 1000).toISOString();
      const cancelIso = new Date(startMs - 4 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString();

      const b = heldAccepted({ paidAt: paidIso });
      const policy = evaluateCancellationRefundPolicy(b, 'customer', cancelIso);
      expect(policy.escrowStatus).toBe('refunded_to_customer');
      expect(policy.refundAmount).toBe(200);
      expect(policy.cancellationPolicyOutcome).toBe('same_day_grace_15m');
    });

    it('customer cancel <=8h before start after driver arrived forfeits ₹200 (₹190 driver + ₹10 fee)', () => {
      const startMs = new Date(2026, 11, 20, 9, 0, 0).getTime();
      const paidIso = new Date(startMs - 4 * 60 * 60 * 1000).toISOString();
      const cancelIso = new Date(startMs - 4 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString();

      const b = heldAccepted({
        paidAt: paidIso,
        startConfirmation: { status: 'pending', requestedBy: 'driver' },
      });
      const policy = evaluateCancellationRefundPolicy(b, 'customer', cancelIso);
      expect(policy.escrowStatus).toBe('forfeited_to_driver');
      expect(policy.refundAmount).toBe(0);
      expect(policy.driverCompensationAmount).toBe(190);
      expect(policy.platformFeeRetained).toBe(10);
      expect(policy.cancellationPolicyOutcome).toBe('late_cancel_forfeited');
    });

    it('driver cancel refunds 100% and marks creditCarryoverEligible: true', () => {
      const b = heldAccepted();
      const update = buildStatusUpdate(b, 'cancelled_by_driver', 'driver', '2026-12-20T01:00:00.000Z');
      expect(update.escrowStatus).toBe('refunded_to_customer');
      expect(update.refundAmount).toBe(200);
      expect(update.creditCarryoverEligible).toBe(true);
      expect(update.cancellationPolicyOutcome).toBe('driver_cancelled_refund');
    });

    it('mid-trip Path A early end settles ₹190 to driver & Path B safety escalation holds dispute', () => {
      const activeA = heldAccepted({
        status: 'in_progress',
        midTripCancelRequest: {
          status: 'pending',
          reason: 'Meeting postponed early',
          requestedBy: 'customer',
          requestedAt: '2026-12-20T05:00:00.000Z',
        },
      });
      const pathAUpdate = buildMidTripCancelConfirmation(activeA, 'drv_6a', '2026-12-20T05:05:00.000Z');
      expect(pathAUpdate.status).toBe('cancelled_by_customer');
      expect(pathAUpdate.escrowStatus).toBe('forfeited_to_driver');
      expect(pathAUpdate.driverCompensationAmount).toBe(190);

      const activeB = heldAccepted({ status: 'in_progress' });
      const pathBUpdate = buildMidTripSafetyEscalationCancel(
        activeB,
        'cust_6a',
        'Driver drove recklessly and refused to slow down',
        '2026-12-20T05:05:00.000Z'
      );
      expect(pathBUpdate.status).toBe('cancelled_by_customer');
      expect(pathBUpdate.escrowStatus).toBe('held_under_dispute');
      expect(pathBUpdate.refundAmount).toBe(0);
      expect(pathBUpdate.driverCompensationAmount).toBe(0);
    });

    it('trip completion releases escrow to driver (released_to_driver)', () => {
      const inProg = heldAccepted({
        status: 'in_progress',
        completionConfirmation: { status: 'pending', requestedBy: 'driver' },
      });
      const compUpdate = buildTripCompletionConfirmation(inProg, 'cust_6a', '2026-12-20T12:00:00.000Z');
      expect(compUpdate.status).toBe('completed');
      expect(compUpdate.escrowStatus).toBe('released_to_driver');
      expect(compUpdate.driverCompensationAmount).toBe(190);
    });
  });

  describe('4. Monthly PDF Earnings Statement Settlement Split', () => {
    it('splits Direct Cash/UPI vs Platform Settlements vs Platform Fees and includes late-cancel forfeitures', () => {
      const bookings: Booking[] = [
        // Completed Phase 6A trip: ₹1,300 total + ₹100 tolls = ₹1,400 total; ₹200 deposit (₹190 net + ₹10 fee)
        baseBooking({
          id: 'bk_m1',
          date: '2026-12-05',
          customerName: 'Aarav Kulkarni',
          status: 'completed',
          agreedPrice: 1300,
          foodAllowanceAmount: 500,
          confirmationDepositAmount: 200,
          platformFeeAmount: 10,
          driverSettlementAmount: 190,
          escrowStatus: 'released_to_driver',
          completionConfirmation: { status: 'confirmed', requestedBy: 'driver', tollOrExtraCharges: 100 },
        }),
        // Late cancel forfeited booking in Dec: driver earns ₹190 compensation, ₹10 fee
        baseBooking({
          id: 'bk_m2',
          date: '2026-12-10',
          customerName: 'Neha Joshi',
          status: 'cancelled_by_customer',
          escrowStatus: 'forfeited_to_driver',
          confirmationDepositAmount: 200,
          driverCompensationAmount: 190,
          platformFeeAmount: 10,
        }),
        // Free-cancelled customer booking (excluded)
        baseBooking({
          id: 'bk_m3',
          date: '2026-12-11',
          customerName: 'Free Cancel',
          status: 'cancelled_by_customer',
          escrowStatus: 'refunded_to_customer',
        }),
      ];

      const filtered = filterCompletedBookingsForMonth(bookings, 2026, 12);
      expect(filtered.map((b) => b.id)).toEqual(['bk_m1', 'bk_m2']);

      const summary = calculateMonthlyEarningsSummary(bookings, { id: 'drv_6a', name: 'Suresh' }, 2026, 12);
      expect(summary.completedTripCount).toBe(2);
      expect(summary.totalDirectCashUpiCollected).toBe(1200); // 1400 - 200
      expect(summary.totalPlatformSettlements).toBe(380); // 190 + 190
      expect(summary.totalPlatformFeesDeducted).toBe(20); // 10 + 10
      expect(summary.items[1].isLateCancelCompensation).toBe(true);

      const html = generateHtmlReport(summary);
      expect(html).toContain('Direct Cash / UPI Collected');
      expect(html).toContain('Platform Settlements');
      expect(html).toContain('Late Cancel Comp.');
    });
  });

  describe('5. Razorpay Key Guard, DigiLocker Sandbox & Gemini Env Check', () => {
    it('rejects rzp_live_ keys and blank keys; permits only rzp_test_ keys', () => {
      expect(validateRazorpayTestKey('rzp_live_123456')).toEqual({ valid: false, reason: 'live_key_rejected' });
      expect(validateRazorpayTestKey('')).toEqual({ valid: false, reason: 'missing_key' });
      expect(validateRazorpayTestKey('rzp_test_demo123')).toEqual({ valid: true });
    });

    it('builds DigiLocker OAuth2 sandbox preview strictly without Aadhaar and enforces Admin review', async () => {
      expect(DIGILOCKER_ALLOWED_SCOPES).toEqual(['driving_licence']);
      const preview = DigiLockerService.buildSandboxAuthorizePreview('drv_6a', 'state_test');
      expect(preview.authorizeUrl).toContain('scope=driving_licence');
      expect(preview.authorizeUrl.toLowerCase()).not.toContain('aadhaar');
      expect(preview.codeChallengeMethod).toBe('S256');

      await expect(
        DigiLockerService.runOAuth2SandboxDemo('drv_6a', 'Suresh K', false)
      ).rejects.toThrow(/consent is mandatory/i);

      const session = await DigiLockerService.runOAuth2SandboxDemo('drv_6a', 'Suresh K', true);
      expect(session.status).toBe('verified_pending_admin');
      expect(session.requiresAdminReview).toBe(true);
      expect(session.sandboxMode).toBe(true);
      expect(session.authScopes).toEqual(['driving_licence']);
      expect(session.fetchedDocuments?.[0].documentNumberMasked).toBe(SANDBOX_SAMPLE_DL.documentNumberMasked);
    });

    it('checks Gemini API key safely via static EXPO_PUBLIC member access without throwing', () => {
      expect(typeof isGeminiSummaryConfigured()).toBe('boolean');
    });
  });
});
