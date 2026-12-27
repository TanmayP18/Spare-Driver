/**
 * White-box suite: full transition matrix, MC/DC condition pairs, boundary values and
 * error/fallback paths of `src/utils`. Expected values come from the business rules.
 */
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    mockStore.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));
const mockPicker = {
  camera: jest.fn(),
  gallery: jest.fn(),
  shoot: jest.fn(),
  choose: jest.fn(),
};
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: () => mockPicker.camera(),
  requestMediaLibraryPermissionsAsync: () => mockPicker.gallery(),
  launchCameraAsync: () => mockPicker.shoot(),
  launchImageLibraryAsync: () => mockPicker.choose(),
  CameraType: { front: 'front' },
  MediaTypeOptions: { Images: 'Images' },
}));
const mockCompress = jest.fn();
jest.mock('../src/utils/photoCompressor', () => ({
  compressPhotoDataUri: (...args: unknown[]) => mockCompress(...args),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import * as SM from '../src/utils/bookingStateMachine';
import * as Pricing from '../src/utils/pricingUtils';
import * as Rates from '../src/utils/rateCardUtils';
import * as Chat from '../src/utils/chatModeUtils';
import * as Safety from '../src/utils/safetySuiteUtils';
import * as Trust from '../src/utils/trustHandoverUtils';
import * as PostTrip from '../src/utils/postTripHandoverUtils';
import * as Gate from '../src/utils/outstationGateUtils';
import * as Progress from '../src/utils/outstationProgressText';
import * as CustomerTrust from '../src/utils/customerTrustUtils';
import * as Loyalty from '../src/utils/retentionAndLoyaltyUtils';
import * as Boost from '../src/utils/driverBoostUtils';
import * as Fleet from '../src/utils/travelCompanyUtils';
import * as Rep from '../src/utils/reputationEngine';
import * as Ratings from '../src/utils/driverReviewRatings';
import * as Ai from '../src/utils/driverRecommendationUtils';
import * as Rec from '../src/utils/recommendationUtils';
import * as Reviews from '../src/utils/twoWayReviewUtils';
import * as Ext from '../src/utils/tripExtensionUtils';
import * as Meter from '../src/utils/liveTripMeterUtils';
import * as Requests from '../src/utils/driverRequestUtils';
import * as Picker from '../src/utils/schedulePickerUtils';
import * as Schedule from '../src/utils/scheduleUtils';
import * as Gates from '../src/utils/tripDateGateUtils';
import * as Mode from '../src/utils/bookingModeUtils';
import * as Halt from '../src/utils/haltAgreementUtils';
import * as Loc from '../src/utils/locationUtils';
import * as Reminders from '../src/utils/tripReminderScheduler';
import * as LocalNotif from '../src/utils/localNotificationService';
import * as Preferred from '../src/utils/preferredDriversUtils';
import * as Badges from '../src/utils/driverSkillBadgesUtils';
import * as Handover from '../src/utils/handoverSafetyUtils';
import * as Photo from '../src/utils/handoverPhotoPicker';
import * as Verify from '../src/utils/verificationRules';
import * as Report from '../src/utils/pdfReportGenerator';
import * as Request from '../src/utils/bookingRequest';
import * as Estimate from '../src/utils/tripEstimate';
import { formatRating } from '../src/utils/formatters';
import { formatNotification } from '../src/utils/notificationLocalization';
import { getCurrentAppDialog, resetAppDialogQueue } from '../src/utils/appDialog';
import { withTimeout } from '../src/utils/async';
import { announceSignOut, onBeforeSignOut } from '../src/utils/signOutSignal';
import { maskUpiId, normalizeUpiId } from '../src/utils/upiUtils';

/** Deliberately loose: these tests feed malformed data that the types forbid. */
const any = (value: unknown): any => value;

const booking = (over: object = {}): any => ({
  id: 'b1',
  customerId: 'c1',
  driverId: 'd1',
  status: 'requested',
  tripType: 'local',
  date: '2026-12-30',
  startDate: '2026-12-30',
  startTime: '09:00 AM',
  ...over,
});
const NOW = '2026-12-29T06:00:00.000Z';
const { DEFAULT_STANDARD_RATE_CARD } = Pricing;
const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}|${Object.values(params).join('|')}` : key;

const codeOf = (run: () => unknown): string => {
  try {
    run();
  } catch (e) {
    return (e as { code: string }).code;
  }
  return 'no_error';
};

beforeEach(() => {
  mockStore.clear();
  jest.clearAllMocks();
  resetAppDialogQueue();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

// --- Booking state machine --------------------------------------------------------------------

describe('bookingStateMachine: complete transition matrix', () => {
  const STATUSES = [
    'requested', 'negotiating', 'awaiting_confirmation_payment', 'accepted', 'in_progress',
    'completed', 'rejected', 'cancelled_by_customer', 'cancelled_by_driver',
  ];
  const BOTH = ['customer', 'driver'];
  const ALLOWED: Record<string, string[]> = {
    'requested>negotiating': BOTH,
    'requested>awaiting_confirmation_payment': ['driver'],
    'requested>accepted': BOTH,
    'requested>rejected': ['driver'],
    'requested>cancelled_by_customer': ['customer'],
    'negotiating>negotiating': BOTH,
    'negotiating>awaiting_confirmation_payment': BOTH,
    'negotiating>accepted': BOTH,
    'negotiating>rejected': ['driver'],
    'negotiating>cancelled_by_customer': ['customer'],
    'awaiting_confirmation_payment>accepted': ['customer'],
    'awaiting_confirmation_payment>cancelled_by_customer': ['customer'],
    'awaiting_confirmation_payment>cancelled_by_driver': ['driver'],
    'accepted>in_progress': BOTH,
    'accepted>cancelled_by_customer': ['customer'],
    'accepted>cancelled_by_driver': ['driver'],
    'in_progress>completed': BOTH,
    'in_progress>cancelled_by_customer': ['customer'],
    'in_progress>cancelled_by_driver': ['driver'],
  };

  // 9 x 9 x 2 = 162 combinations: every legal and every illegal one.
  it.each(STATUSES)('from %s', (from) => {
    for (const to of STATUSES) {
      for (const actor of BOTH) {
        const legal = (ALLOWED[`${from}>${to}`] ?? []).includes(actor);
        expect([from, to, actor, SM.canTransition(any(from), any(to), any(actor))]).toEqual([from, to, actor, legal]);
        expect(codeOf(() => SM.assertTransition(any(from), any(to), any(actor)))).toBe(
          legal ? 'no_error' : 'invalid_transition',
        );
      }
    }
  });

  it('rejects an unknown source status and direct moves into negotiation', () => {
    expect(SM.canTransition(any('unknown'), 'accepted', 'driver')).toBe(false);
    expect(codeOf(() => SM.buildStatusUpdate(booking(), 'negotiating', 'driver', NOW))).toBe('invalid_transition');
  });

  it('resolves the actor or refuses', () => {
    expect(SM.resolveActor(booking(), 'd1')).toBe('driver');
    expect(SM.resolveActor(booking(), 'c1')).toBe('customer');
    expect(codeOf(() => SM.resolveActor(booking(), null))).toBe('unauthenticated');
    expect(codeOf(() => SM.resolveActor(booking(), 'x'))).toBe('not_participant');
  });

  it('occupies the schedule only for confirmed work (MC/DC)', () => {
    const occupied = (o: object) => SM.occupiesDriverSchedule(booking(o));
    expect(occupied({ status: 'accepted' })).toBe(true);
    expect(occupied({ status: 'in_progress' })).toBe(true);
    expect(occupied({ status: 'requested', agreedPrice: 900 })).toBe(false);
    expect(occupied({ status: 'negotiating' })).toBe(false);
    expect(occupied({ status: 'negotiating', agreedPrice: null })).toBe(false);
    expect(occupied({ status: 'negotiating', agreedPrice: 900 })).toBe(true);
    expect(occupied({ status: 'negotiating', agreedPrice: 900, escrowStatus: 'pending_payment' })).toBe(false);
  });
});

describe('bookingStateMachine: trip edits and offers', () => {
  const offer = (over = {}) => ({ id: 'o1', amount: 900, proposedBy: 'driver', status: 'pending', ...over });

  it('guards every trip edit rule', () => {
    const edit = (b: any, actor: any, changes: any) => () => SM.buildTripDetailsUpdate(b, actor, changes, NOW);
    expect(codeOf(edit(booking(), 'driver', {}))).toBe('trip_edit_not_allowed');
    expect(codeOf(edit(booking({ status: 'accepted' }), 'customer', {}))).toBe('trip_locked');
    expect(codeOf(edit(booking(), 'customer', { startDate: '2027-01-01' }))).toBe('invalid_trip_field');
    expect(codeOf(edit(booking(), 'customer', { pickupLocation: null }))).toBe('missing_pickup');
    expect(codeOf(edit(booking(), 'customer', { destination: undefined }))).toBe('no_changes');
  });

  it('supersedes only the pending offer when the trip changes', () => {
    const update = SM.buildTripDetailsUpdate(
      booking({ currentOffer: offer(), negotiationHistory: [offer({ id: 'o0', status: 'countered' }), offer()] }),
      'customer', { destination: 'Satara' }, NOW,
    );
    expect(update.currentOffer?.status).toBe('superseded');
    expect(update.negotiationHistory?.map((o) => o.status)).toEqual(['countered', 'superseded']);
    const noHistory = SM.buildTripDetailsUpdate(booking({ currentOffer: offer() }), 'customer', { destination: 'X' }, NOW);
    expect(noHistory.negotiationHistory).toEqual([]);
  });

  it('refuses amounts that are not at least one whole rupee', () => {
    const propose = (amount: number) =>
      SM.buildProposalUpdate(booking(), { offerId: 'o1', amount, actor: 'driver', actorName: 'R', nowIso: NOW } as any);
    [0, -5, NaN, Infinity, 0.4].forEach((amount) => expect(codeOf(() => propose(amount))).toBe('invalid_amount'));
    expect(propose(899.6).currentOffer?.amount).toBe(900);
    expect(propose(900).negotiationHistory).toHaveLength(1);
  });

  it('settles offers without a stored history and falls back to the current time', () => {
    const b = booking({ status: 'negotiating', currentOffer: offer(), haltAgreement: { lockedAtAcceptance: false } });
    const accepted = SM.buildOfferAcceptanceUpdate(b, 'customer', 'not-a-date');
    expect(accepted.agreedPrice).toBe(900);
    expect(accepted.haltAgreement?.lockedAtAcceptance).toBe(true);
    expect(Date.parse(accepted.paymentDeadlineAt!)).toBeGreaterThan(Date.now());
    expect(SM.buildOfferRejectionUpdate(b, 'customer').negotiationHistory).toHaveLength(1);
    const standard = SM.buildStandardAcceptanceUpdate({ ...b, estimatedRate: 800 }, 'driver', NOW);
    expect(standard.haltAgreement?.lockedAtAcceptance).toBe(true);
    expect(standard.negotiationHistory).toHaveLength(1);
  });

  it('shows 0 rather than NaN when no price exists', () => {
    expect(SM.getEffectivePrice(booking())).toBe(0);
    expect(SM.getEffectivePrice(booking({ indicativePrice: NaN, estimatedRate: 800 }))).toBe(800);
  });
});

describe('bookingStateMachine: deposit confirmation', () => {
  const pay = (b: any, uid = 'c1', over = {}) => () =>
    SM.buildDepositPaymentConfirmationUpdate(b, uid, { paymentMode: any('upi'), paymentId: 'pay_1', nowIso: NOW, ...over });
  const waiting = booking({ status: 'awaiting_confirmation_payment', agreedPrice: 1000, paymentDeadlineAt: NOW });

  it('covers every refusal', () => {
    expect(codeOf(pay(booking()))).toBe('invalid_status');
    expect(codeOf(pay(waiting, 'd1'))).toBe('not_customer');
    expect(codeOf(pay(waiting, 'c1', { paymentId: undefined }))).toBe('missing_payment_id');
    expect(codeOf(pay(waiting, 'c1', { nowIso: '2026-12-29T06:00:00.001Z' }))).toBe('payment_window_expired');
  });

  it('accepts at the exact deadline, or when the deadline is not enforced or not stored', () => {
    expect(pay(waiting)()).toMatchObject({
      status: 'accepted', confirmationDepositAmount: 210, platformFeeAmount: 10,
      driverSettlementAmount: 200, collectFromCustomerAmount: 800,
    });
    const late = { nowIso: '2026-12-30T06:00:00.000Z' };
    expect(pay(waiting, 'c1', { ...late, enforceDeadline: false })().status).toBe('accepted');
    expect(pay({ ...waiting, paymentDeadlineAt: undefined }, 'c1', late)().status).toBe('accepted');
  });

  it('never produces a negative balance', () => {
    expect(pay({ ...waiting, agreedPrice: undefined, indicativePrice: 900 })().collectFromCustomerAmount).toBe(700);
    expect(pay({ ...waiting, agreedPrice: undefined })().collectFromCustomerAmount).toBe(0);
    expect(pay({ ...waiting, agreedPrice: 100 })().collectFromCustomerAmount).toBe(0);
  });
});

describe('bookingStateMachine: cancellation windows', () => {
  const paid = (over = {}) =>
    booking({
      status: 'accepted', escrowStatus: 'held', confirmationDepositAmount: 210, platformFeeAmount: 10,
      driverSettlementAmount: 200, paidAt: '2026-12-20T00:00:00.000Z', ...over,
    });
  const policy = (b: any, now: string, actor: any = 'customer') =>
    SM.calculateCancellationRefundBreakdown(b, actor, new Date(now));
  // 09:00 IST on 30 Dec is 03:30 UTC; eight hours earlier is 19:30 UTC on 29 Dec.
  const EIGHT_HOURS_BEFORE = '2026-12-29T19:30:00.000Z';

  it('measures the 8-hour window in IST, to the second', () => {
    expect(policy(paid(), EIGHT_HOURS_BEFORE)).toEqual({
      customerRefundAmount: 200, retainedPlatformFee: 10, driverPayoutAmount: 0,
      isFreeWindow: true, reasonCode: 'free_cancel_over_8h',
    });
    expect(policy(paid(), '2026-12-29T19:30:01.000Z')).toEqual({
      customerRefundAmount: 0, retainedPlatformFee: 10, driverPayoutAmount: 200,
      isFreeWindow: false, reasonCode: 'late_cancel_forfeited',
    });
  });

  it('keeps the full refund of legacy bookings and the zero fee of waived ones', () => {
    const legacy = paid({ confirmationDepositAmount: 200, driverSettlementAmount: 190 });
    expect(policy(legacy, EIGHT_HOURS_BEFORE)).toMatchObject({ customerRefundAmount: 200, retainedPlatformFee: 0 });
    const waived = paid({ confirmationDepositAmount: 200, platformFeeAmount: 0, platformFeeWaived: true });
    expect(policy(waived, EIGHT_HOURS_BEFORE)).toMatchObject({ customerRefundAmount: 200, retainedPlatformFee: 0 });
  });

  it('applies the 15-minute grace only inside its limits', () => {
    const at = (paidAt: unknown, over = {}) => policy(paid({ paidAt, ...over }), '2026-12-30T03:00:00.000Z').reasonCode;
    expect(at('2026-12-30T02:45:00.000Z')).toBe('same_day_grace_15m');
    expect(at('2026-12-30T02:44:59.000Z')).toBe('late_cancel_forfeited');
    expect(at('2026-12-30T03:01:00.000Z')).toBe('late_cancel_forfeited');
    expect(at(undefined)).toBe('late_cancel_forfeited');
    expect(at('2026-12-30T02:50:00.000Z', { startConfirmation: { status: 'pending' } })).toBe('late_cancel_forfeited');
  });

  it('treats an unreadable date as late and defaults the start time to 09:00', () => {
    expect(policy(paid({ startDate: undefined, date: undefined }), EIGHT_HOURS_BEFORE).reasonCode).toBe('late_cancel_forfeited');
    expect(policy(paid({ startDate: undefined, startTime: undefined }), EIGHT_HOURS_BEFORE).isFreeWindow).toBe(true);
    expect(SM.evaluateCancellationRefundPolicy(paid(), 'customer', 'bad').cancellationPolicyOutcome).toBe('late_cancel_forfeited');
  });

  it('charges nothing until a deposit is really held (MC/DC)', () => {
    const outcome = (over: object) => policy(paid(over), EIGHT_HOURS_BEFORE).reasonCode;
    expect(outcome({ confirmationDepositAmount: undefined })).toBe('no_payment_made');
    expect(outcome({ escrowStatus: 'pending_payment' })).toBe('no_payment_made');
    expect(outcome({ escrowStatus: undefined, paidAt: undefined })).toBe('no_payment_made');
    expect(outcome({ escrowStatus: undefined })).toBe('free_cancel_over_8h');
    ['requested', 'negotiating', 'awaiting_confirmation_payment'].forEach((status) =>
      expect(outcome({ status })).toBe('no_payment_made'));
  });

  it('refunds everything when the driver cancels, at any stage', () => {
    ['accepted', 'in_progress'].forEach((status) =>
      expect(policy(paid({ status }), '2026-12-30T03:29:00.000Z', 'driver')).toMatchObject({
        customerRefundAmount: 210, retainedPlatformFee: 0, driverPayoutAmount: 0, reasonCode: 'driver_cancelled_refund',
      }));
  });

  it('writes escrow fields only when money is involved', () => {
    expect(SM.buildStatusUpdate(booking(), 'cancelled_by_customer', 'customer', NOW)).toEqual({ status: 'cancelled_by_customer' });
    expect(SM.buildStatusUpdate(paid(), 'cancelled_by_driver', 'driver', NOW)).toMatchObject({
      refundAmount: 210, creditCarryoverEligible: true,
    });
    expect(SM.buildStatusUpdate(booking({ escrowStatus: 'not_required' }), 'cancelled_by_customer', 'customer', NOW))
      .toMatchObject({ refundAmount: 0 });
  });
});

describe('bookingStateMachine: trip start, end and safety builders', () => {
  const accepted = booking({ status: 'accepted' });
  const running = booking({ status: 'in_progress' });
  const spot = { lat: 18.5, lng: 73.8 };

  it('guards the start request and confirmation', () => {
    expect(codeOf(() => SM.buildTripStartRequest(running, 'd1', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildTripStartRequest(accepted, 'c1', NOW))).toBe('not_driver');
    expect(codeOf(() => SM.buildTripStartConfirmation(running, 'c1', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildTripStartConfirmation(accepted, 'd1', NOW))).toBe('not_customer');
    expect(codeOf(() => SM.buildTripStartConfirmation(accepted, 'c1', NOW))).toBe('no_start_request');
    const ready = { ...accepted, startConfirmation: { status: 'pending' } };
    expect(SM.buildTripStartConfirmation(ready, 'c1', NOW, spot, { startOdometerKm: 100.4 })).toMatchObject({
      status: 'in_progress', startOdometerKm: 100, startConfirmation: { customerLocation: spot },
    });
    [-1, NaN, undefined].forEach((km) =>
      expect(SM.buildTripStartConfirmation(ready, 'c1', NOW, undefined, { startOdometerKm: km })).not.toHaveProperty('startOdometerKm'));
    const withHandover = { ...ready, preTripHandover: { startOdometerKm: 50 } };
    expect(codeOf(() => SM.buildTripStartConfirmation(withHandover, 'c1', NOW))).toBe('handover_unconfirmed');
    expect(SM.buildTripStartConfirmation(withHandover, 'c1', NOW, undefined, { startOdometerKm: 9, handoverConfirmed: true }).startOdometerKm).toBe(50);
  });

  it('guards the late handover confirmation, check-in and safety report', () => {
    const handed = { ...running, preTripHandover: { startOdometerKm: 1 } };
    expect(codeOf(() => SM.buildPreTripCustomerConfirmation(handed, 'd1', NOW))).toBe('not_customer');
    expect(codeOf(() => SM.buildPreTripCustomerConfirmation(running, 'c1', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildPreTripCustomerConfirmation({ ...handed, preTripCustomerConfirmation: { confirmed: true } }, 'c1', NOW))).toBe('handover_locked');
    expect(codeOf(() => SM.buildDriverSafeArrivalCheckIn(running, 'c1', NOW))).toBe('not_driver');
    expect(codeOf(() => SM.buildDriverSafeArrivalCheckIn(accepted, 'd1', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildDriverSafeArrivalCheckIn({ ...running, driverSafeArrivalCheckIn: {} }, 'd1', NOW))).toBe('already_checked_in');
    expect(SM.buildDriverSafeArrivalCheckIn(running, 'd1', NOW, '  ').driverSafeArrivalCheckIn).not.toHaveProperty('note');
    expect(codeOf(() => SM.buildSafetyConcernReport(accepted, 'd1', 'x', NOW))).toBe('not_customer');
    expect(SM.buildSafetyConcernReport(accepted, 'c1', 'Wrong driver', NOW, spot).startConfirmation).toMatchObject({
      requestedBy: 'driver', status: 'safety_concern', customerLocation: spot,
    });
  });

  it('guards and builds the completion request', () => {
    const complete = (details?: any, b = running, uid = 'd1') => () => SM.buildTripCompletionRequest(b, uid, NOW, details);
    expect(codeOf(complete({}, accepted))).toBe('invalid_status');
    expect(codeOf(complete({}, running, 'c1'))).toBe('not_driver');
    [-1, 1.5, Infinity].forEach((odometerReading) => expect(codeOf(complete({ odometerReading }))).toBe('invalid_odometer'));
    [-1, NaN].forEach((tollOrExtraCharges) => expect(codeOf(complete({ tollOrExtraCharges }))).toBe('invalid_extra_charges'));
    expect(complete()().completionConfirmation).toEqual({ status: 'pending', requestedBy: 'driver', requestedAt: NOW });
    expect(complete({ postTripHandover: { endOdometerKm: 77 }, tollOrExtraCharges: 49.6 })().completionConfirmation)
      .toMatchObject({ odometerReading: 77, tollOrExtraCharges: 50 });
    expect(complete({ odometerReading: 80, postTripHandover: { endOdometerKm: 77 } })().completionConfirmation?.odometerReading).toBe(80);
  });

  it('guards both mid-trip cancellation paths', () => {
    expect(codeOf(() => SM.buildMidTripCancelRequest(accepted, 'c1', 'Plan changed', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildMidTripCancelRequest(running, 'd1', 'Plan changed', NOW))).toBe('not_customer');
    expect(codeOf(() => SM.buildMidTripCancelRequest(running, 'c1', any(null), NOW))).toBe('invalid_reason');
    expect(codeOf(() => SM.buildMidTripCancelRequest(running, 'c1', '1234', NOW))).toBe('invalid_reason');
    expect(SM.buildMidTripCancelRequest(running, 'c1', '12345', NOW).midTripCancelRequest?.status).toBe('pending');

    const asked = { ...running, midTripCancelRequest: { status: 'pending', reason: 'Plan changed' } };
    expect(codeOf(() => SM.buildMidTripCancelConfirmation(accepted, 'd1', NOW))).toBe('invalid_status');
    expect(codeOf(() => SM.buildMidTripCancelConfirmation(asked, 'c1', NOW))).toBe('not_driver');
    expect(codeOf(() => SM.buildMidTripCancelConfirmation(running, 'd1', NOW))).toBe('no_cancel_request');
    expect(codeOf(() => SM.buildMidTripCancelConfirmation({ ...asked, midTripCancelRequest: { status: 'confirmed' } }, 'd1', NOW))).toBe('no_cancel_request');
    expect(SM.buildMidTripCancelConfirmation(asked, 'd1', NOW)).not.toHaveProperty('escrowStatus');
    const money = { escrowStatus: 'held', confirmationDepositAmount: 210, driverSettlementAmount: 200 };
    expect(SM.buildMidTripCancelConfirmation({ ...asked, ...money }, 'd1', NOW)).toMatchObject({
      escrowStatus: 'forfeited_to_driver', driverCompensationAmount: 200,
    });

    const escalate = (b: any, uid: string, reason: any) => () => SM.buildMidTripSafetyEscalationCancel(b, uid, reason, NOW);
    expect(codeOf(escalate(accepted, 'c1', 'Unsafe driving'))).toBe('invalid_status');
    expect(codeOf(escalate(running, 'd1', 'Unsafe driving'))).toBe('not_customer');
    expect(codeOf(escalate(running, 'c1', undefined))).toBe('invalid_escalation_reason');
    expect(codeOf(escalate(running, 'c1', '123456789'))).toBe('invalid_escalation_reason');
    expect(escalate(running, 'c1', '1234567890')()).not.toHaveProperty('escrowStatus');
    expect(escalate({ ...running, ...money }, 'c1', 'Unsafe driving')()).toMatchObject({
      escrowStatus: 'held_under_dispute', cancellationPenaltyFrozen: true, driverCompensationAmount: 0,
    });
  });

  it('confirms completion with and without a sign-off', () => {
    const asked = { ...running, completionConfirmation: { status: 'pending' }, postTripHandover: { endOdometerKm: 9 } };
    const confirm = (b: any, uid: string, options?: any) => () => SM.buildTripCompletionConfirmation(b, uid, NOW, spot, options);
    expect(codeOf(confirm(accepted, 'c1'))).toBe('invalid_status');
    expect(codeOf(confirm(asked, 'd1'))).toBe('not_customer');
    expect(codeOf(confirm(running, 'c1'))).toBe('no_completion_request');
    expect(confirm(asked, 'c1')()).not.toHaveProperty('postTripHandover');
    const plain = confirm(asked, 'c1', { handoverSignOff: { status: 'confirmed_ok', note: ' ' } })();
    expect(plain.postTripHandover).toEqual({ endOdometerKm: 9, customerSignOffStatus: 'confirmed_ok', customerRespondedAt: NOW });
    const issue = confirm({ ...asked, escrowStatus: 'held' }, 'c1', {
      handoverSignOff: { status: 'issue_reported', note: ' Scratch ', photoUri: 'p' }, finalSettlement: { grossTotal: 1 },
    })();
    expect(issue).toMatchObject({
      escrowStatus: 'released_to_driver', driverCompensationAmount: 200, finalSettlement: { grossTotal: 1 },
      postTripHandover: { customerIssueNote: 'Scratch', customerIssuePhotoUri: 'p' },
    });
  });

  it('leaves frozen cancellations out of the rate', () => {
    expect(SM.calculateCustomerCancellationMetrics(any(null))).toEqual({
      totalTrips: 0, penalizedCancellations: 0, frozenCancellations: 0, cancellationRatePercent: 0,
    });
    const trips = [{ status: 'completed' }, { status: 'cancelled_by_customer' }, { status: 'cancelled_by_customer', cancellationPenaltyFrozen: true }];
    expect(SM.calculateCustomerCancellationMetrics(any(trips))).toMatchObject({ cancellationRatePercent: 50, frozenCancellations: 1 });
  });
});

// --- Pricing ----------------------------------------------------------------------------------

describe('pricingUtils', () => {
  it('splits every kind of deposit', () => {
    const split = (b: any) => {
      const d = Pricing.resolveBookingDepositBreakdown(b);
      return [d.totalDeposit, d.driverSettlementAdvance, d.platformFee];
    };
    expect(split(null)).toEqual([210, 200, 10]);
    expect(split({ platformFeeWaived: true })).toEqual([200, 200, 0]);
    expect(split({ confirmationDepositAmount: 200, driverSettlementAmount: 190 })).toEqual([200, 190, 10]);
    expect(split({ confirmationDepositAmount: 200 })).toEqual([200, 190, 10]);
    expect(split({ confirmationDepositAmount: 5, platformFeeAmount: 10 })).toEqual([5, 0, 5]);
    expect(split({ driverSettlementAmount: 200 })).toEqual([210, 200, 10]);
    expect(split({ driverSettlementAmount: 200, platformFeeAmount: 0 })).toEqual([200, 200, 0]);
    expect(split({ confirmationDepositAmount: NaN })).toEqual([210, 200, 10]);
    expect(Pricing.isLegacyDepositBooking({ confirmationDepositAmount: 200, driverSettlementAmount: 190 })).toBe(true);
    [null, {}, { confirmationDepositAmount: 0 }, { confirmationDepositAmount: 210, platformFeeAmount: 10 }].forEach((b) =>
      expect(Pricing.isLegacyDepositBooking(b)).toBe(false));
  });

  it('never lets a malformed rate or duration reach a total', () => {
    const base = { tripType: 'local' as const, daysCount: 1, durationHours: 8, startTime: '09:00 AM' };
    const sane = Pricing.calculateHybridBookingBreakdown(base).totalEstimatedPrice;
    expect(sane).toBeGreaterThan(0);
    for (const bad of [NaN, Infinity, -500]) {
      for (const field of ['dailyRateLocal', 'extraHours', 'durationHours', 'extraHourRate', 'foodAllowancePerDay', 'daysCount']) {
        const total = Pricing.calculateHybridBookingBreakdown({ ...base, [field]: bad }).totalEstimatedPrice;
        expect([field, bad, total]).toEqual([field, bad, sane]);
      }
      const multi = { ...base, daysCount: 3, durationHours: 24 };
      expect(Pricing.calculateHybridBookingBreakdown({ ...multi, multiDayDailyRate: bad }).totalEstimatedPrice)
        .toBe(Pricing.calculateHybridBookingBreakdown(multi).totalEstimatedPrice);
    }
  });

  it('honours an explicit zero food rate and a stored amount', () => {
    const food = (over: object) =>
      Pricing.calculateHybridBookingBreakdown({ tripType: 'local', daysCount: 1, ...over }).foodAllowanceAmount;
    expect(food({ foodAllowancePerDay: 0 })).toBe(0);
    expect(food({ foodAllowanceAmount: 350 })).toBe(350);
    expect(food({ foodArrangement: 'provided_by_customer', foodAllowancePerDay: 500 })).toBe(0);
  });

  it('counts nights at the 22:00 and 06:00 edges', () => {
    expect(Pricing.calculateNightCount('10:00 PM', 1)).toBe(1);
    expect(Pricing.calculateNightCount('02:00 PM', 8)).toBe(0);
    expect(Pricing.calculateNightCount('02:00 PM', 8.1)).toBe(1);
    expect(Pricing.calculateNightCount('12:30 AM', 2)).toBe(1);
    expect(Pricing.calculateNightCount('06:00', 4)).toBe(0);
    ['bad', '25:00', '13:00 PM', '10:75', undefined].forEach((time) =>
      expect(Pricing.calculateNightCount(time, 4, 3)).toBe(2));
    expect(Pricing.calculateNightCount('10:00 PM', undefined, NaN)).toBe(0);
  });

  it('handles direct helpers and their fallbacks', () => {
    expect(Pricing.getVehicleMultiplier('suv_muv')).toBe(1.15);
    expect(Pricing.getVehicleMultiplier('luxury')).toBe(1.3);
    expect(Pricing.getVehicleMultiplier('luxury', any({ luxuryMultiplier: 1.5 }))).toBe(1.5);
    expect(Pricing.calculateOneWayReturnFee({ tripType: 'outstation', tripDirection: 'one_way' })).toBe(500);
    expect(Pricing.calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', distanceKm: 100 })).toBe(200);
    expect(Pricing.calculateOneWayReturnFee({ tripType: 'local', tripDirection: 'one_way', distanceKm: -1 })).toBe(50);
    expect(Pricing.calculateDaysCount('bad', '2026-12-30')).toBe(1);
    expect(Pricing.calculateDaysCount('2026-12-30', '2026-12-29')).toBe(1);
    expect(Pricing.calculateDaysCount('2026-12-31', '2027-01-01')).toBe(2);
    expect(Pricing.calculateAdvanceDeposit(1000)).toBe(200);
    expect(Pricing.calculateAdvanceDeposit(1000, 10)).toBe(100);
    expect(Pricing.calculateAdvanceDeposit(-1)).toBe(0);
    expect(Pricing.calculateOvertimeCost(2, 150)).toBe(300);
    expect(Pricing.calculateOvertimeCost(2)).toBe(200);
    expect(Pricing.calculateFoodAllowance(NaN, 400)).toBe(400);
    expect(Pricing.calculateIndicativePrice({ tripType: 'local', daysCount: 1, startTime: '10:00 PM', durationHours: 4 }))
      .toBe(Pricing.calculateIndicativePrice({ tripType: 'local', daysCount: 1, nightCount: 0 }));
  });

  it('formats money and ratings without NaN, infinity or minus zero', () => {
    [NaN, Infinity, -Infinity, any(null), any(undefined), -0.4].forEach((n) => expect(Pricing.formatCurrency(n)).toBe('₹0'));
    expect(Pricing.formatCurrency(100000)).toBe('₹1,00,000');
    [null, undefined, 'x', Infinity].forEach((n) => expect(formatRating(n)).toBe('0.00'));
    expect(formatRating('4.5')).toBe('4.50');
  });

  it('heals legacy negotiating statuses', () => {
    const status = (o: any) => Pricing.getCanonicalBookingStatus({ status: 'negotiating', ...o });
    expect(status({})).toBe('negotiating');
    expect(status({ agreedPrice: 5 })).toBe('accepted');
    expect(status({ currentOffer: { status: 'accepted' }, escrowStatus: 'pending_payment' })).toBe('awaiting_confirmation_payment');
  });
});

describe('rateCardUtils', () => {
  it('validates typed and numeric rates strictly', () => {
    const check = (local: unknown) => Rates.validateDriverRateCard({ local, multiDay: 2000, outstation: 2000 }, { local: 500, multiDay: 500, outstation: 500 }).ok;
    expect(check(900)).toBe(true);
    expect(check(' 900 ')).toBe(true);
    [900.5, NaN, '900.5', '-9', '9'.repeat(20), null, 499, 5001].forEach((bad) => expect([bad, check(bad)]).toEqual([bad, false]));
    [500, 5000].forEach((edge) => expect(check(edge)).toBe(true));
  });

  it('picks the billed tier, also from dates alone', () => {
    const active = (trip?: any) => Rates.buildDailyRateTiers(null, null, trip).find((x) => x.appliesToTrip)?.tier;
    expect(active()).toBeUndefined();
    expect(active({})).toBe('local');
    expect(active({ tripType: 'outstation' })).toBe('outstation');
    expect(active({ date: '2026-12-30', endDate: '2026-12-31' })).toBe('multiDay');
    const card = any({ local: 900, multiDay: 950, outstation: 1100 });
    expect(Rates.getResolvedDailyRateForTrip(card, null)).toBe(900);
    expect(Rates.getResolvedDailyRateForTrip(card, null, { daysCount: 2 })).toBe(950);
    expect(Rates.getResolvedDailyRateForTrip(card, null, { tripType: 'outstation' })).toBe(1100);
  });

  it('fills missing add-ons and keeps night and extra-km charges at zero', () => {
    expect(Rates.buildDriverRateCardSnapshot(null, any({ extraHourRate: undefined, foodAllowancePerDay: undefined })))
      .toMatchObject({ overtimePerHour: 100, foodAllowancePerDay: 500, nightAllowance: 0, outstationExtraKmRate: 0 });
    expect(Rates.buildDriverRateCardSnapshot().local).toBeGreaterThan(0);
  });
});

describe('tripEstimate', () => {
  it('estimates from an empty search and from a full one', () => {
    const empty = Estimate.estimateTripFromSearchParams(null, DEFAULT_STANDARD_RATE_CARD);
    expect(empty).toMatchObject({ daysCount: 1, durationHours: 8, vehicleType: 'sedan', transmission: 'manual', tripDirection: 'round_trip', isOutstation: false });
    expect(empty.distanceKm).toBeUndefined();
    const full = Estimate.estimateTripFromSearchParams(
      {
        tripType: 'outstation', startDate: '2026-12-30', endDate: '2026-12-31', vehicleType: 'suv_muv', transmission: 'automatic',
        tripDirection: 'one_way', foodArrangement: 'provided_by_customer', duration: '16', time: '08:00 AM', stops: [],
        pickup: { area: 'A', address: 'A', lat: 18.5, lng: 73.8 }, destinationPlace: { area: 'B', address: 'B', lat: 16.7, lng: 74.2 },
      },
      DEFAULT_STANDARD_RATE_CARD, any({ rateCard: { local: 1500, multiDay: 1500, outstation: 1500 } }),
    );
    expect(full).toMatchObject({ daysCount: 2, durationHours: 16, isOutstation: true });
    expect(full.breakdown.foodAllowanceAmount).toBe(0);
    // Coordinates alone give no distance: a straight line is never shown or priced.
    expect(full.distanceKm).toBeUndefined();
    const dated = Estimate.estimateTripFromSearchParams({ date: '2026-12-30', distanceKm: 12, daysCount: 3 }, DEFAULT_STANDARD_RATE_CARD);
    expect(dated).toMatchObject({ distanceKm: 12, durationHours: 24 });
  });

  it('labels estimates', () => {
    expect(Estimate.estimateSubLabel({ isOutstation: true, daysCount: 2 })).toEqual({ key: 'estTotalDays', params: { count: 2 } });
    expect(Estimate.estimateSubLabel({ isOutstation: true, daysCount: 1 }).key).toBe('estTotalOutstation');
    expect(Estimate.estimateSubLabel({ isOutstation: false, daysCount: 1 }).key).toBe('estTotalLocal');
  });
});

// --- Schedule and dates -----------------------------------------------------------------------

describe('scheduleUtils', () => {
  const interval = (o: object) => Schedule.createTimeInterval(any(o));
  const day = (date: string) => interval({ date, startTime: '09:00 AM', durationHours: 8 });

  it('blocks the driver for every day of a multi-day trip', () => {
    // Stored as total duty: 5 days = 40 hours. Start + 40h would have ended on 22 Dec.
    const trip = interval({ startDate: '2026-12-20', endDate: '2026-12-24', startTime: '09:00 AM', durationHours: 40 });
    ['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24'].forEach((d) =>
      expect([d, Schedule.hasIntervalOverlap(trip, day(d))]).toEqual([d, true]));
    ['2026-12-19', '2026-12-25'].forEach((d) => expect([d, Schedule.hasIntervalOverlap(trip, day(d))]).toEqual([d, false]));
    expect(trip.endDate).toBe('2026-12-24');
  });

  it('keeps a single overnight duty at its real length', () => {
    const duty = interval({ startDate: '2026-12-20', endDate: '2026-12-21', startTime: '10:00 PM', durationHours: 8 });
    expect(duty.endMs - duty.startMs).toBe(8 * 3600000);
  });

  it('rolls an overnight block to the next day', () => {
    const block = interval({ date: '2026-12-20', startTime: '10:00 PM', endTime: '02:00 AM' });
    expect(block.endMs - block.startMs).toBe(4 * 3600000);
    expect(block.endDate).toBe('2026-12-21');
    const sameEnd = interval({ startDate: '2026-12-20', endDate: '2026-12-20', startTime: '10:00 PM', endTime: '02:00 AM' });
    expect(sameEnd.endMs).toBeGreaterThan(sameEnd.startMs);
  });

  it('parses awkward times and dates', () => {
    expect(Schedule.parseTimeToMinutes('13:30 PM')).toBe(13 * 60 + 30);
    expect(Schedule.parseTimeToMinutes('12:00 AM')).toBe(0);
    expect(Schedule.parseTimeToMinutes('12:00 PM')).toBe(720);
    expect(Schedule.parseTimeToMinutes(any(null))).toBe(0);
    expect(Schedule.parseTimeToMinutes('soon')).toBe(0);
    expect(Schedule.normalizeDateToIso('December 5, 2026')).toBe('2026-12-05');
    expect(Schedule.normalizeDateToIso('5 Smarch 2026')).toBe('5 Smarch 2026');
    expect(Schedule.normalizeDateToIso('Smarch 5, 2026')).toBe('Smarch 5, 2026');
    expect(Schedule.formatIsoToDisplay('nonsense')).toBe('nonsense');
    expect(interval({ startTime: '09:00 AM' }).startDate).toMatch(/^\d{4}-/);
  });
});

describe('tripDateGateUtils and schedulePickerUtils', () => {
  it('changes the IST day exactly at 18:30 UTC', () => {
    expect(Gates.getTodayIST(new Date('2026-12-31T18:29:59.999Z'))).toBe('2026-12-31');
    expect(Gates.getTodayIST(new Date('2026-12-31T18:30:00.000Z'))).toBe('2027-01-01');
  });

  it('allows a start only on the trip day', () => {
    const trip = { startDate: '2026-12-30', date: '' };
    expect(Gates.canStartTripToday(trip, new Date('2026-12-29T18:29:00Z')).reason).toBe('before_start_date');
    expect(Gates.canStartTripToday(trip, new Date('2026-12-29T18:30:00Z')).allowed).toBe(true);
    expect(Gates.canStartTripToday(trip, new Date('2026-12-30T18:30:00Z')).reason).toBe('after_start_date');
    expect(Gates.canStartTripToday(null).reason).toBe('invalid_date');
    expect(Gates.canEndTripToday(any({ date: 'x' })).reason).toBe('invalid_date');
  });

  it('rejects impossible dates', () => {
    ['2026-02-31', '2026-13-01', '2026-00-10', '', null].forEach((d) => expect(Gates.normalizeBookingDateToIso(d)).toBeNull());
    expect(Gates.addDaysToIsoDate('x', 1)).toBe('x');
    expect(Gates.diffCalendarDaysIso('x', '2026-01-01')).toBe(0);
    expect(Gates.addDaysToIsoDate('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('builds picker values from the IST day', () => {
    // 1 Jan 2027 is a Friday, 2 Jan a Saturday.
    const options = (iso: string) => Picker.getQuickDateOptions(new Date(iso)).map((o) => o.iso);
    expect(options('2026-12-31T18:29:00Z')).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(options('2026-12-31T18:30:00Z')).toEqual(['2027-01-01', '2027-01-02', '2027-01-02']);
    expect(options('2027-01-02T06:00:00Z')[2]).toBe('2027-01-09');
    expect(Picker.formatScheduleCardDate('2026-02-31')).toBeNull();
    expect(Picker.formatScheduleCardDate('x')).toBeNull();
    expect(Picker.pickerDateToIso(Picker.isoToPickerDate('2026-12-30'))).toBe('2026-12-30');
    expect(Number.isNaN(Picker.isoToPickerDate('x').getTime())).toBe(false);
    expect(Picker.getTripDurationDays('2026-12-31', '2027-01-01')).toBe(2);
    expect(Picker.getTripDurationDays('2026-12-31', '2026-12-30')).toBe(1);
    expect(Picker.isTimeSlotSelected('06:00 PM', Picker.timeSlotToDate('06:00 PM'))).toBe(true);
    expect(Picker.isTimeSlotSelected('06:00 PM', null)).toBe(false);
  });
});

// --- Handover, safety and contact privacy ------------------------------------------------------

describe('postTripHandoverUtils', () => {
  it('validates the end odometer', () => {
    const key = (raw: any, start?: any) => {
      const r = PostTrip.validateEndOdometer(raw, start);
      return r.ok ? r.distanceDrivenKm : r.errorKey;
    };
    [null, undefined, ' '].forEach((raw) => expect(key(raw)).toBe('handoverErrOdoRequired'));
    ['1.5', '-1', 'abc', '10000000', '9'.repeat(20)].forEach((raw) => expect(key(raw)).toBe('handoverErrOdoInvalid'));
    expect(key(99, 100)).toBe('handoverErrOdoLessThanStart');
    expect(key(100, 100)).toBe(0);
    expect(key('9999999', NaN)).toBeNull();
  });

  it('closes automatically at exactly two hours', () => {
    const submittedAt = '2026-12-30T10:00:00.000Z';
    const at = (now: string, over = {}) =>
      PostTrip.resolvePostTripHandoverState(any({ customerSignOffStatus: 'pending', submittedAt, ...over }), new Date(now));
    expect(at('2026-12-30T11:59:59.999Z')).toMatchObject({ status: 'pending', remainingMinutes: 1 });
    expect(at('2026-12-30T12:00:00.000Z').status).toBe('auto_closed_ok');
    expect(at(submittedAt, { submittedAt: 'x' })).toMatchObject({ status: 'pending', remainingMinutes: 120 });
    expect(PostTrip.resolvePostTripHandoverState(null)).toMatchObject({ status: 'pending', remainingMinutes: 0 });
  });
});

describe('safetySuiteUtils', () => {
  const photo = (bytes: number) => `data:image/jpeg;base64,${'A'.repeat((bytes / 3) * 4)}`;
  const draft = (over = {}): any => ({
    startOdometerKm: '12000', dashboardFuelPhotoUri: photo(300), driverStartSelfieUri: photo(300),
    conditionStatus: 'no_visible_marks', essentialsCheck: { rcInsurancePucPresent: true }, ...over,
  });
  const result = (over = {}) => {
    const r = Safety.validatePreTripHandoverV25(draft(over));
    return r.ok ? 'ok' : r.errorKey;
  };

  it('reports each missing step in order', () => {
    expect(result()).toBe('ok');
    expect(result({ driverStartSelfieUri: '' })).toBe('ptErrSelfie');
    expect(result({ dashboardFuelPhotoUri: null })).toBe('ptErrDashboard');
    [null, '', '1.5', '10000000'].forEach((startOdometerKm) => expect(result({ startOdometerKm })).toBe('ptErrOdometer'));
    expect(result({ conditionStatus: null })).toBe('ptErrCondition');
    expect(result({ conditionStatus: 'pre_existing_marks' })).toBe('ptErrMarksNote');
    expect(result({ conditionStatus: 'pre_existing_marks', preExistingMarksNote: 'Dent' })).toBe('ok');
    expect(result({ essentialsCheck: null })).toBe('ptErrEssentials');
    expect(result({ essentialsCheck: { rcInsurancePucPresent: false } })).toBe('ptErrDocuments');
  });

  it('enforces the 75 KB photo cap to the byte', () => {
    expect(result({ driverStartSelfieUri: photo(75 * 1024) })).toBe('ok');
    expect(result({ driverStartSelfieUri: photo(75 * 1024 + 3) })).toBe('ptErrPhotoSize');
    expect(result({ conditionStatus: 'pre_existing_marks', preExistingMarksNote: 'Dent', preExistingMarksPhotoUri: photo(90000) })).toBe('ptErrPhotoSize');
  });

  it('lists what is missing', () => {
    expect(Safety.getMissingPreTripItems(any({ startOdometerKm: null }))).toEqual([
      'hoMissSelfie', 'hoMissDashboard', 'hoMissOdometer', 'hoMissCondition', 'hoMissDocuments']);
    expect(Safety.getMissingPreTripItems(draft({ conditionStatus: 'pre_existing_marks' }))).toEqual(['hoMissMarksNote']);
    expect(Safety.getMissingPreTripItems(draft())).toEqual([]);
  });

  it('opens the late-night window at 21:00 IST and closes it at 06:00 IST', () => {
    const highlight = (iso: string, over = {}) =>
      Safety.shouldHighlightSafeArrivalPrompt(any({ status: 'in_progress', tripType: 'local', ...over }), new Date(iso));
    expect(highlight('2026-12-30T15:29:59Z')).toBe(false);
    expect(highlight('2026-12-30T15:30:00Z')).toBe(true);
    expect(highlight('2026-12-31T00:29:59Z')).toBe(true);
    expect(highlight('2026-12-31T00:30:00Z')).toBe(false);
    expect(highlight('2026-12-30T08:00:00Z', { tripType: 'outstation' })).toBe(true);
    expect(highlight('2026-12-30T08:00:00Z', { bookingMode: 'car_drop' })).toBe(true);
    expect(highlight('2026-12-30T16:00:00Z', { driverSafeArrivalCheckIn: {} })).toBe(false);
    expect(Safety.shouldHighlightSafeArrivalPrompt(null)).toBe(false);
  });

  it('builds an emergency message without a car, and in an unknown language', () => {
    const url = Safety.buildEmergencyContactWhatsAppUrl(any({
      emergencyContact: { name: 'Asha', phone: '9876543210' }, driverName: 'Ravi', carSummary: '', language: 'xx',
    }));
    expect(decodeURIComponent(url!)).toContain('Asha');
    expect(url).not.toContain('undefined');
  });
});

describe('trustHandoverUtils', () => {
  const parse = Trust.parseBookingTimestamp;

  it('reads every timestamp shape', () => {
    [null, 0, -1, NaN, 'x', new Date('x'), {}, true, { seconds: NaN }].forEach((v) => expect(parse(v)).toBeNull());
    expect(parse(5)).toBe(5);
    expect(parse(new Date(7))).toBe(7);
    expect(parse({ seconds: 2 })).toBe(2000);
    expect(parse({ seconds: 2, nanoseconds: 5e6 })).toBe(2005);
    expect(parse({ toMillis: () => 9 })).toBe(9);
    expect(parse({ toMillis: () => NaN })).toBeNull();
    expect(parse({ toMillis: () => { throw new Error('x'); } })).toBeNull();
  });

  it('hides phone numbers exactly 24 hours after completion', () => {
    const show = (over: object, now: number) => Trust.evaluateContactPrivacy(any({ status: 'completed', ...over }), now);
    const DAY = Trust.CONTACT_PRIVACY_WINDOW_MS;
    expect(show({ completedAt: 1000 }, 1000 + DAY - 1)).toMatchObject({ canShowDirectPhone: true, hoursRemaining: 1 });
    expect(show({ completedAt: 1000 }, 1000 + DAY)).toMatchObject({ canShowDirectPhone: false, isExpiredAfterCompletion: true });
    expect(show({ updatedAt: 1000 }, 1000).hoursRemaining).toBe(24);
    expect(show({}, 1)).toMatchObject({ canShowDirectPhone: false, isExpiredAfterCompletion: true });
    expect(show({ status: 'requested' }, 1).canShowDirectPhone).toBe(false);
    expect(Trust.evaluateContactPrivacy(any({ status: 'accepted' })).canShowDirectPhone).toBe(true);
    expect(Trust.evaluateContactPrivacy(null).canShowDirectPhone).toBe(false);
  });

  it('stores and restores handover records, and survives bad storage', async () => {
    expect(await Trust.loadCarHandover('')).toBeNull();
    expect(await Trust.saveCarHandover('', any({}))).toBeNull();
    expect(await Trust.loadCompletionProof('')).toBeNull();
    expect(await Trust.saveCompletionProof('', {})).toBeNull();
    expect((await Trust.saveCarHandover('b1', any({})))?.photos).toEqual({});
    mockStore.set(Trust.carHandoverCacheKey('b1'), '{"bookingId":"b1"}');
    expect((await Trust.loadCarHandover('b1'))?.photos).toEqual({});
    for (const raw of ['5', '{bad']) {
      mockStore.set(Trust.carHandoverCacheKey('b1'), raw);
      expect(await Trust.loadCarHandover('b1')).toBeNull();
    }
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('full'));
    expect(await Trust.saveCarHandover('b1', { photos: {} })).toBeNull();
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('full'));
    expect(await Trust.saveCompletionProof('b1', {})).toBeNull();
    expect(Trust.hasCompletionProof(any({ endOdometerPhotoUri: 'x' }))).toBe(true);
    expect(Trust.hasCompletionProof(any({}))).toBe(false);
    expect(Trust.hasCompletionProof(null)).toBe(false);
  });
});

describe('handoverSafetyUtils', () => {
  it('derives a stable OTP and compares defensively', () => {
    const otp = Handover.getExpectedStartTripOtp(any({}));
    expect(otp).toMatch(/^\d{4}$/);
    expect(Handover.getExpectedStartTripOtp(any({}))).toBe(otp);
    expect(Handover.verifyStartTripOtp(any(null), '1234')).toBe(false);
    expect(Handover.verifyStartTripOtp('1234', any(null))).toBe(false);
    expect(Handover.verifyStartTripOtp(' 1234 ', '1234')).toBe(true);
  });

  it('expects a multi-day trip to end after the last day of duty', () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
    const end = (o: object) => Handover.getExpectedTripEndTime(any(o));
    const trip = { startDate: '2026-12-20', endDate: '2026-12-24', startTime: '09:00 AM', durationHours: 40 };
    expect(end(trip)).toBe(at(24, 17));
    expect(end({ ...trip, startConfirmation: { confirmedAt: new Date(at(20, 9)).toISOString() } })).toBe(at(24, 17));
    expect(end({ ...trip, startConfirmation: { confirmedAt: 'x' } })).toBe(at(24, 17));
    expect(end({ date: '20 Dec 2026', startTime: '12:00 AM', durationHours: 3 })).toBe(at(20, 3));
    expect(end({ date: '2026-12-20' })).toBe(at(20, 4));
  });

  it('ignores missing ids and corrupt check-ins', async () => {
    expect(await Handover.loadLastCheckInTimestamp('')).toBeNull();
    await Handover.saveLastCheckInTimestamp('', 5);
    expect(mockStore.size).toBe(0);
    mockStore.set(Handover.safetyCheckInCacheKey('b1'), 'abc');
    expect(await Handover.loadLastCheckInTimestamp('b1')).toBeNull();
  });
});

describe('handoverPhotoPicker', () => {
  const pick = (button: number) => {
    resetAppDialogQueue();
    const result = Photo.promptForHandoverDataUri(t);
    any(getCurrentAppDialog()).buttons[button].onPress();
    resetAppDialogQueue();
    return result;
  };
  const shot = { canceled: false, assets: [{ base64: 'AAAA' }] };
  const title = () => getCurrentAppDialog()?.title;

  beforeEach(() => {
    mockPicker.camera.mockResolvedValue({ status: 'granted' });
    mockPicker.gallery.mockResolvedValue({ status: 'granted' });
    mockPicker.shoot.mockResolvedValue(shot);
    mockPicker.choose.mockResolvedValue(shot);
    mockCompress.mockImplementation(async (uri: string) => uri);
  });

  it('returns a photo from either source, or nothing when cancelled', async () => {
    expect(await pick(0)).toBe('data:image/jpeg;base64,AAAA');
    expect(await pick(1)).toBe('data:image/jpeg;base64,AAAA');
    expect(await pick(2)).toBeNull();
    mockPicker.choose.mockResolvedValue({ canceled: true });
    expect(await pick(1)).toBeNull();
    mockPicker.choose.mockResolvedValue({ canceled: false, assets: [] });
    expect(await pick(1)).toBeNull();
  });

  it('explains refused permissions', async () => {
    mockPicker.camera.mockResolvedValue({ status: 'denied' });
    mockPicker.gallery.mockResolvedValue({ status: 'denied' });
    expect(await pick(0)).toBeNull();
    expect(title()).toBe('permissionRequiredTitle');
    expect(await pick(1)).toBeNull();
    expect(await Photo.captureLiveDriverSelfie(t)).toBeNull();
  });

  it('never returns an uncompressed photo and reports failures', async () => {
    mockCompress.mockResolvedValue(null);
    expect(await pick(0)).toBeNull();
    expect(title()).toBe('photoPrepareFailedTitle');
    mockPicker.shoot.mockResolvedValue({ canceled: false, assets: [{}] });
    expect(await Photo.captureLiveDriverSelfie(t)).toBeNull();
    resetAppDialogQueue();
    mockPicker.shoot.mockRejectedValueOnce(new Error('Camera busy'));
    expect(await Photo.captureLiveDriverSelfie(t)).toBeNull();
    // The native text never reaches the user; the translated message says how to recover.
    expect(getCurrentAppDialog()?.message).toBe('couldNotOpenPhotoPicker');
    resetAppDialogQueue();
    mockPicker.choose.mockRejectedValueOnce(null);
    expect(await pick(1)).toBeNull();
    expect(getCurrentAppDialog()?.message).toBe('couldNotOpenPhotoPicker');
  });
});

// --- Trust, loyalty and gates -------------------------------------------------------------------

describe('outstation gate and progress text', () => {
  it('unlocks only when all three rules hold (MC/DC)', () => {
    const gate = (completedLocalTrips: number, averageRating: number, reviewCount: number, outstationFastTrackApproved = false) =>
      Gate.evaluateOutstationEligibility({ completedLocalTrips, averageRating, reviewCount, outstationFastTrackApproved });
    const unlocked = (...args: [number, number, number]) => {
      const e = gate(...args);
      const needs = Progress.outstationNeedsText(e, t);
      expect(e.unlocked).toBe(needs === '');
      return needs;
    };
    expect(gate(0, 0, 0, true)).toMatchObject({ unlocked: true, unlockedByFastTrack: true });
    expect(gate(5, 4.3, 3, true).unlockedByFastTrack).toBe(false);
    expect(unlocked(5, 4.3, 3)).toBe('');
    expect(unlocked(4, 4.3, 3)).toBe('ogNeedTrip');
    expect(unlocked(3, 4.3, 3)).toBe('ogNeedTrips|2');
    expect(unlocked(5, 4.3, 2)).toBe('ogNeedReview');
    expect(unlocked(5, 4.3, 0)).toBe('ogNeedReviews|3');
    expect(unlocked(5, 4.29, 3)).toBe('ogNeedRating|4.3');
    const progress = (rating: number) => Progress.outstationProgressText(any({ localTripsCount: 1, localTripsRequired: 5, reviewCount: 1, reviewsRequired: 3, rating }), t);
    expect(progress(4.29)).toContain('4.2/5');
    expect(progress(4.3)).toContain('4.3/5');
    expect(progress(0)).toContain('ogNoRating');
    expect(Gate.countEligibleCompletedLocalTrips(any(null), 'd1', 6)).toBe(6);
  });
});

describe('customerTrustUtils', () => {
  it('needs both trips and rating for Trusted Regular', () => {
    const level = (completedTripsCount: any, averageRating: any, customerOwnerVerified = false) =>
      CustomerTrust.evaluateCustomerTrustTiers({ completedTripsCount, averageRating, customerOwnerVerified }).highestLevel;
    expect(level(2, 4)).toBe(3);
    expect(level(1, 4)).toBe(1);
    expect(level(2, 3.9)).toBe(1);
    expect(level(2, null)).toBe(1);
    expect(level(0, 0, true)).toBe(2);
  });

  it('normalizes plates and garage entries', () => {
    expect(CustomerTrust.formatIndianRegistrationNumber('mh-09 ab 1234')).toBe('MH 09 AB 1234');
    expect(CustomerTrust.formatIndianRegistrationNumber('22bh1234aa')).toBe('22 BH 1234 AA');
    expect(CustomerTrust.formatIndianRegistrationNumber('???x')).toBe('X');
    expect(CustomerTrust.isCustomerPhoneVerified({})).toBe(false);
    const car = any({ carModel: 'Swift', registrationNumber: 'MH09AB1234', fuelType: 'petrol', transmission: 'manual', vehicleType: 'sedan', defaultPickupArea: 'Baner' });
    const check = CustomerTrust.validateGarageCar(car);
    expect(check).toMatchObject({ ok: true, car: { id: '', defaultPickupArea: 'Baner', isDefault: false } });
    const saved = { ...any(check).car, id: 'a', isDefault: true };
    const other = { ...saved, id: 'b', registrationNumber: 'MH 12 AB 9999', isDefault: false };
    const updated = any(CustomerTrust.upsertGarageCar([saved, other], { ...other, isDefault: true }));
    expect(updated.cars.map((c: any) => [c.id, c.isDefault])).toEqual([['b', true], ['a', false]]);
    expect(CustomerTrust.upsertGarageCar([saved], { ...other, registrationNumber: saved.registrationNumber })).toEqual({ ok: false, errorKey: 'garageErrDuplicate' });
  });
});

describe('retentionAndLoyaltyUtils', () => {
  it('waives the fee on every fifth trip only', () => {
    const waived = [0, 3, 4, 5, 9, 14].map((n) => Loyalty.evaluateCustomerLoyalty(n).isNextTripFeeWaived);
    expect(waived).toEqual([false, false, true, false, true, true]);
  });

  it('offers rebook dates from the IST day', () => {
    // 1 Jan 2027 is a Friday in India from 18:30 UTC on 31 December.
    expect(Loyalty.getQuickRebookDates(new Date('2026-12-31T18:29:00Z'))).toEqual([
      { key: 'tomorrow', iso: '2027-01-01' }, { key: 'saturday', iso: '2027-01-02' }]);
    expect(Loyalty.getQuickRebookDates(new Date('2026-12-31T18:30:00Z'))).toEqual([{ key: 'tomorrow', iso: '2027-01-02' }]);
    expect(Loyalty.getQuickRebookDates(new Date('2027-01-02T06:00:00Z'))[1].iso).toBe('2027-01-09');
  });

  it('ranks rebook candidates by any available date', () => {
    const done = (driverId: string, over: object) => ({ status: 'completed', customerId: 'c1', driverId, ...over });
    const list = [done('d1', { date: '2026-01-01' }), done('d2', { endDate: '2026-02-01' }), done('d3', { updatedAt: '2026-03-01' }), done('d4', {})];
    expect(Loyalty.selectRebookCandidate(list as any)?.driverId).toBe('d3');
    expect(Loyalty.selectRebookCandidate(list as any, ['d1'])).toMatchObject({ driverId: 'd1', isPreferred: true });
    expect(Loyalty.selectRebookCandidate(list as any, [], ['d3'])?.driverId).toBe('d2');
    expect(Loyalty.selectRebookCandidate(any(null))).toBeNull();
  });

  it('rebuilds a search, shortening a trip that already began', () => {
    const trip = booking({ startDate: '2026-12-28', endDate: '2026-12-31', daysCount: 4, driverId: undefined });
    const now = new Date('2026-12-30T06:00:00Z');
    expect(Loyalty.buildSearchParamsFromBooking(trip, null, now)).toMatchObject({ daysCount: 2, duration: '16', tripType: 'local', pickup: undefined, stops: [] });
    expect(Loyalty.buildSearchParamsFromBooking(booking({ startDate: '2026-12-01', date: '2026-12-01' }), null, now)).toBeNull();
    const single = booking({ startDate: undefined, tripType: undefined, pickupLocation: 'FC Road', foodArrangement: 'provided_by_customer', stopAreas: ['Wai'] });
    expect(Loyalty.buildSearchParamsFromBooking(single, null, now)).toMatchObject({
      daysCount: 1, duration: '8', tripType: 'local', foodArrangement: 'provided_by_customer', location: 'FC Road',
    });
    const cancelled = { ...trip, status: 'cancelled_by_driver' };
    expect(Loyalty.buildPriorityBackupSearchParams(cancelled, null, 2, now)).toMatchObject({ excludedDriverIds: [], replacementAttemptCount: 1 });
    const fleet = { ...cancelled, driverId: 'd1', creditCarryoverEligible: true, isTravelCompanyBooking: true, companyName: 'ACME', fleetVehicleId: 'v1' };
    expect(Loyalty.buildPriorityBackupSearchParams(fleet, null, 2, now)).toMatchObject({ carriedOverFromBookingId: 'b1', fleetVehicleId: 'v1', excludedDriverIds: ['d1'] });
    expect(Loyalty.buildPriorityBackupSearchParams({ ...fleet, replacementAttemptCount: 2 }, null, 2, now)).not.toHaveProperty('isReplacement');
    expect(Loyalty.buildPriorityBackupSearchParams(trip, null, 2, now)).toBeNull();
  });
});

describe('driverBoostUtils', () => {
  const boost = (over: object = {}, driver: object = {}) =>
    Boost.evaluateDriverBoostStatus(any({
      driver: { id: 'd1', isVerified: true, completedTrips: 40, ...driver }, outstationEligibility: { unlocked: true },
      ratingSummary: { averageRating: 4.9, uniqueReviewCount: 20 }, completionRatePercent: 100, recentTripsLast30Days: 10,
      uniqueCustomerCount: 20, ...over,
    }));

  it('names exactly the unmet spotlight rule', () => {
    expect(boost().aiSpotlight).toMatchObject({ eligible: true, gapReasons: [] });
    expect(boost({}, { isVerified: false }).aiSpotlight.gapReasons).toContain('verification');
    expect(boost({}, { isAvailable: false }).aiSpotlight.gapReasons).toEqual(['availability']);
    expect(boost({}, { status: 'suspended' }).aiSpotlight.gapReasons).toEqual(['availability']);
    expect(boost({ uniqueCustomerCount: 0 }).aiSpotlight.gapReasons).toContain('unique_customers');
    [{ averageRating: null, uniqueReviewCount: 3 }, { averageRating: 5, uniqueReviewCount: 0 }].forEach((ratingSummary) =>
      expect(boost({ ratingSummary }).aiSpotlight.gapReasons).toContain('rating'));
  });

  it('needs verification, outstation clearance and reliability for the agency pool (MC/DC)', () => {
    const pool = (isVerified: boolean, outstationCleared: boolean, completionRatePercent: any) =>
      Boost.evaluateTravelPoolEligibility({ isVerified, outstationCleared, completionRatePercent });
    expect(pool(true, true, 100).eligible).toBe(true);
    expect(pool(false, true, 100).eligible).toBe(false);
    expect(pool(true, false, 100).eligible).toBe(false);
    expect(pool(true, true, Boost.TRAVEL_POOL_MIN_COMPLETION_RATE).eligible).toBe(true);
    expect(pool(true, true, Boost.TRAVEL_POOL_MIN_COMPLETION_RATE - 1).eligible).toBe(false);
    expect(pool(true, true, NaN)).toMatchObject({ eligible: false, completionRatePercent: 0 });
  });
});

describe('travelCompanyUtils', () => {
  const trip = (over = {}) => booking({ status: 'completed', customerId: 'co', completedAt: '2026-12-15T06:00:00Z', ...over });

  it('puts instants and plain dates in the right IST month', () => {
    expect(Fleet.getISTMonthKey('2026-12-31T18:29:59Z')).toBe('2026-12');
    expect(Fleet.getISTMonthKey('2026-12-31T18:30:00Z')).toBe('2027-01');
    expect(Fleet.getISTMonthKey('31 Dec 2026')).toBe('2026-12');
    ['x', new Date('x')].forEach((d) => expect(Fleet.getISTMonthKey(d)).toBe(''));
    expect(Fleet.getISTMonthKey()).toMatch(/^\d{4}-\d{2}$/);
    expect(Fleet.shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(Fleet.shiftMonthKey('2026-01', -1)).toBe('2025-12');
  });

  it('waives at ten trips and restarts with the IST month', () => {
    const ten = Array.from({ length: 10 }, (_, i) => trip({ id: `t${i}` }));
    const at = (list: any, now: string) => Fleet.evaluateTravelVolumeWaiver(list, 'co', new Date(now));
    expect(at(ten.slice(1), '2026-12-31T18:29:00Z')).toMatchObject({ feeWaived: false, remainingForWaiver: 1 });
    expect(at(ten, '2026-12-31T18:29:00Z').feeWaived).toBe(true);
    expect(at(ten, '2026-12-31T18:30:00Z')).toMatchObject({ feeWaived: false, completedThisMonth: 0 });
    expect(at(null, NOW).completedThisMonth).toBe(0);
  });

  it.each([
    ['ends the day before', '2026-12-08', '2026-12-09', false],
    ['touches the first day', '2026-12-08', '2026-12-10', true],
    ['sits inside', '2026-12-11', '2026-12-11', true],
    ['surrounds', '2026-12-01', '2026-12-31', true],
    ['touches the last day', '2026-12-12', '2026-12-14', true],
    ['starts the day after', '2026-12-13', '2026-12-14', false],
  ])('overlap matrix: a trip that %s', (_name, from, to, expected) => {
    const live = [booking({ status: 'accepted', fleetVehicleId: 'v1', startDate: '2026-12-10', endDate: '2026-12-12' })];
    expect(Fleet.hasOverlappingFleetVehicleBooking(live, 'v1', from, to)).toBe(expected);
    expect(Fleet.hasOverlappingFleetVehicleBooking(live, 'v2', from, to)).toBe(false);
  });

  it('ignores unusable overlap data', () => {
    const overlap = (over: any, start = '2026-12-10', id = 'v1', end = '') =>
      Fleet.hasOverlappingFleetVehicleBooking(any(over && [booking({ status: 'accepted', fleetVehicleId: 'v1', ...over })]), id, start, end);
    expect(overlap({}, 'x')).toBe(false);
    expect(overlap({}, '2026-12-30', '')).toBe(false);
    expect(overlap(null)).toBe(false);
    expect(overlap({ status: undefined }, '2026-12-30')).toBe(false);
    expect(overlap({ startDate: undefined, date: 'x' }, '2026-12-30')).toBe(false);
    expect(overlap({ startDate: undefined }, '2026-12-30')).toBe(true);
  });

  it('balances the monthly ledger', () => {
    const { rows, totals } = Fleet.computeMonthlySettlementLedger([
      trip({ id: 'a', agreedPrice: 3000, endDate: '2026-12-31', confirmationDepositAmount: 210, platformFeeAmount: 10, completedAt: '2026-12-10T06:00:00Z' }),
      trip({ id: undefined, agreedPrice: 100, startDate: undefined, date: undefined, platformFeeWaived: true, completedAt: undefined, updatedAt: undefined, endDate: '20 Dec 2026' }),
      trip({ id: 'c', date: 'soon', startDate: undefined, completedAt: '2026-11-30T00:00:00Z' }),
    ], 'co', '2026-12');
    expect(rows.map((r) => r.bookingId)).toEqual(['', 'a']);
    expect(rows[1]).toMatchObject({ tripFare: 3000, advancePaid: 200, platformFee: 10, driverBalance: 2800 });
    expect(rows[1].dateLabel).toContain('–');
    expect(rows[0]).toMatchObject({ dateLabel: '', driverName: '', driverBalance: 0, platformFee: 0 });
    expect(totals.totalAgencyOutlay).toBe(totals.totalAdvancesPaid + totals.totalPlatformFees + totals.totalDriverBalances);
    expect(totals).toMatchObject({ tripCount: 2, totalFeeSavings: 10 });
  });

  it('validates cars, onboarding and pool membership', () => {
    const car = { carModel: 'Innova', registrationNumber: 'MH09AB1234', fuelType: 'diesel', transmission: 'manual', vehicleType: 'suv' } as any;
    expect(Fleet.validateFleetVehicle({})).toEqual({ ok: false, errorKey: 'garageErrModel' });
    expect(any(Fleet.validateFleetVehicle(car)).vehicle).not.toHaveProperty('nickname');
    expect(any(Fleet.validateFleetVehicle({ ...car, nickname: ' Van ' })).vehicle.nickname).toBe('Van');
    expect(Fleet.validateTravelCompanyOnboarding({})).toEqual({ valid: false, errorKey: 'tcErrCompanyName' });
    const pool = (o: any) => Fleet.isTravelPoolDriver({ verificationStatus: 'verified', outstationCleared: true, ...o });
    expect(pool({})).toBe(true);
    expect(pool({ completionRate: 1 })).toBe(pool({ completionRate: 100 }));
    expect(pool({ completionRate: 0.2 })).toBe(false);
    expect(pool({ completedTrips: 1, cancelledTrips: 9 })).toBe(false);
  });

  it('shows broadcasts only to drivers who may answer', () => {
    const cast = (over = {}) => any({ id: 'x', companyId: 'co', status: 'open', endDate: '2026-12-31', audience: 'pool', tripType: 'local', targetDriverIds: ['d1'], ...over });
    const visible = (b: any, over = {}) =>
      Fleet.filterBroadcastsForDriver([b], { id: 'd1', isVerified: true, outstationCleared: true, ...over }, new Date(NOW)).length;
    expect(visible(cast())).toBe(1);
    expect(visible(cast(), { isVerified: false })).toBe(0);
    expect(visible(cast({ status: 'closed' }))).toBe(0);
    expect(visible(cast({ endDate: '2026-12-28' }))).toBe(0);
    expect(visible(cast(), { avoidedCompanyIds: new Set(['co']) })).toBe(0);
    expect(visible(cast(), { outstationCleared: false })).toBe(0);
    expect(visible(cast({ audience: 'preferred' }), { outstationCleared: false })).toBe(1);
    expect(visible(cast({ audience: 'preferred', tripType: 'outstation' }), { outstationCleared: false })).toBe(0);
    expect(visible(cast({ audience: 'preferred', targetDriverIds: [] }))).toBe(0);
  });
});

// --- Reputation, reviews and ranking ------------------------------------------------------------

describe('reputationEngine', () => {
  it('drops a tier when unique customers are missing or malformed', () => {
    const tier = (score: any, n: any) => Rep.applyUniqueCustomerTierFloor(score, n);
    expect(tier('elite', 15)).toBe('elite');
    expect(tier('elite', 14)).toBe('pro');
    expect(tier('elite', 3)).toBe('trusted');
    expect(tier('elite', NaN)).toBe('rising');
    expect(tier('elite', undefined)).toBe('elite');
    expect(Rep.getTierLabelKey(any('none'))).toBe('tierRising');
  });

  it('counts recent and unique activity safely', () => {
    expect(Rep.computeReputation(any(null)).score).toBeGreaterThanOrEqual(0);
    expect(Rep.countRecentCompletedTrips()).toBe(0);
    expect(Rep.countRecentCompletedTrips(any('x'))).toBe(0);
    expect(Rep.summarizeDriverTripActivity()).toMatchObject({ completedTrips: 0, completionRatePercent: 100 });
    expect(Rep.summarizeDriverTripActivity(any(null)).completedTrips).toBe(0);
    const list = [booking({ status: 'completed' }), booking({ status: 'completed', customerId: 'd1' }), booking({ status: 'cancelled_by_driver' })];
    expect(Rep.summarizeDriverTripActivity(list, Date.parse(NOW))).toMatchObject({ completedTrips: 1, completionRatePercent: 50, uniqueCustomerCount: 1 });
  });
});

describe('driverReviewRatings', () => {
  it('reads every date shape and rejects unusable reviews', () => {
    const iso = '2026-12-01T00:00:00.000Z';
    const ms = Date.parse(iso);
    [iso, ms, new Date(ms), { toMillis: () => ms }, { seconds: ms / 1000 }, { _seconds: ms / 1000 }].forEach((v) =>
      expect(Ratings.toIsoDate(v)).toBe(iso));
    ['x', null, {}, Infinity].forEach((v) => expect(Ratings.toIsoDate(v)).toBe(''));
    [null, 'x', { rating: 0 }, { rating: 6 }, { rating: 'x' }].forEach((v) => expect(Ratings.normalizeReview(v)).toBeNull());
    expect(Ratings.normalizeReview({ rating: 5, tripCompletedAt: iso, skillTags: ['a'], etiquetteFlags: [] }, 'r1')).toMatchObject({
      id: 'r1', reviewerUid: 'r1', createdAt: iso, skillTags: ['a'],
    });
    expect(Ratings.computeSmoothedRating(10, NaN)).toBe(4);
    expect(Ratings.computeSmoothedRating(15, 3)).toBe(4.5);
  });
});

describe('twoWayReviewUtils', () => {
  const timed = (minutes: number, over = {}) =>
    booking({ status: 'completed', tripStartedAt: '2026-12-01T00:00:00Z', completedAt: new Date(Date.UTC(2026, 11, 1) + minutes * 60000).toISOString(), ...over });
  const customerReview = (over = {}) =>
    any({ customerId: 'c1', driverId: 'd1', bookingId: 'b1', rating: 4, createdAt: '2026-12-01T00:00:00Z', ...over });

  it('opens reviews at exactly four hours', () => {
    expect(Reviews.isTripEligibleForReviewAndReputation(timed(239))).toBe(false);
    expect(Reviews.isTripEligibleForReviewAndReputation(timed(240))).toBe(true);
    expect(Reviews.isTripEligibleForReviewAndReputation(timed(240), NaN)).toBe(true);
    expect(Reviews.isTripEligibleForReviewAndReputation(timed(400), 9999)).toBe(true);
    expect(Reviews.isTripEligibleForReviewAndReputation(null)).toBe(false);
    expect(Reviews.getActiveTripDurationMinutes(null)).toBeNull();
    expect(Reviews.getActiveTripDurationMinutes(timed(-5))).toBeNull();
    expect(Reviews.getActiveTripDurationMinutes({ tripStartedAt: 'x', completedAt: 'y' })).toBeNull();
  });

  it('detects self-bookings by id, phone or email', () => {
    const self = (d?: any, c?: any, b: any = {}) => Reviews.isSelfBooking(b, d, c);
    expect(Reviews.isSelfBooking(null)).toBe(false);
    expect(self(null, null, { customerId: 'x', driverId: 'x' })).toBe(true);
    expect(self({ uid: 'u' }, { id: 'u' })).toBe(true);
    expect(self({ uid: 'u' }, { id: 'v' })).toBe(false);
    expect(self({ phone: '+91 98765 43210' }, { phone: '9876543210' })).toBe(true);
    expect(self({ email: 'A@x.in ' }, { email: 'a@x.in' })).toBe(true);
    expect(self({ email: 'a@x.in' }, {})).toBe(false);
  });

  it('reveals blind reviews at exactly 48 hours', () => {
    const shown = (now: string, tripCompletedAt: any = '2026-12-01T00:00:00Z') =>
      Reviews.isBlindReviewRevealed({ hasCustomerReview: false, hasDriverReview: true, tripCompletedAt, now: new Date(now) });
    expect(shown('2026-12-02T23:59:59Z')).toBe(false);
    expect(shown('2026-12-03T00:00:00Z')).toBe(true);
    expect(shown(NOW, 'x')).toBe(true);
    expect(Reviews.isBlindReviewRevealed({ hasCustomerReview: false, hasDriverReview: true, tripCompletedAt: '2020-01-01' })).toBe(true);
  });

  it('keeps one vote per customer', () => {
    const vote = (id: string, over = {}) => any({ bookingId: id, reviewerUid: 'c1', createdAt: '2026-12-01', ...over });
    const kept = (list: any, options?: any) => Reviews.collapseReviewsToOnePerCustomer(list, options).map((r: any) => r.bookingId);
    expect(kept(null)).toEqual([]);
    expect(kept([null, vote('x', { reviewerUid: '' })])).toEqual([]);
    expect(kept([vote('a'), vote('b', { createdAt: '2026-12-02' }), vote('c', { createdAt: '2026-11-01' })])).toEqual(['b']);
    expect(kept([vote('a', { createdAt: undefined }), vote('b', { createdAt: undefined })])).toEqual(['b']);
    expect(kept([vote('a')], { selfBookingIds: new Set(['a']) })).toEqual([]);
    expect(kept([vote('a', { tripDurationMinutes: 239 })])).toEqual([]);
  });

  it('caps repeat and same-day trips', () => {
    const filter = (list: any, options?: any) => Reviews.filterAntiFraudCompletedBookings(list, options);
    expect(filter(null).eligibleBookings).toEqual([]);
    const on = (d: number, customerId = 'c1') => booking({ status: 'completed', customerId, updatedAt: `2026-12-0${d}T06:00:00Z` });
    expect(filter([on(1), on(2), on(3), on(4)])).toMatchObject({ cappedRepeatTrips: 1, uniqueCustomerCount: 1 });
    expect(filter([on(1, 'a'), on(1, 'b'), on(1, 'c')])).toMatchObject({ cappedDailyTrips: 1, uniqueCustomerCount: 2 });
    const undated = (over = {}) => booking({ status: 'completed', startDate: undefined, ...over });
    expect(filter([undated({ endDate: '2026-12-01' }), undated({ startDate: '2026-12-01' }), undated({ updatedAt: 'x' })]).eligibleBookings).toHaveLength(3);
    expect(filter([undated({ completionConfirmation: { confirmedAt: '2026-12-01T00:00:00Z' } }), undated({ createdAt: '2026-12-01' })]).eligibleBookings).toHaveLength(2);
    expect(filter([on(1), timed(10)], { driverProfile: { uid: 'c1' }, customerProfilesById: { c1: { uid: 'c1' } } }).excludedSelfBookings).toBe(2);
    expect(filter([timed(10)]).excludedShortTrips).toBe(1);
  });

  it('summarises a customer without fake or malformed ratings', () => {
    const summary = (list: any, bookings?: any, options?: any) =>
      Reviews.computeCustomerReputationSummary('c1', list, bookings, new Date('2026-12-02T00:00:00Z'), options);
    expect(summary(null, null).averageRating).toBeNull();
    expect(Reviews.computeCustomerReputationSummary('c1', []).averageRating).toBeNull();
    const skipped = [
      null, customerReview({ customerId: 'z' }), customerReview({ driverId: '' }), customerReview({ driverId: 'c1' }),
      customerReview({ rating: NaN }), customerReview({ tripDurationMinutes: 100 }), customerReview({ tripCompletedAt: '2026-12-01T12:00:00Z' }),
    ];
    expect(summary(skipped).averageRating).toBeNull();
    const list = [
      customerReview({ rating: 5, positiveTags: ['respectful'], cautionTags: ['rude_behavior'] }),
      customerReview({ rating: 1, createdAt: '2026-11-01T00:00:00Z' }),
      customerReview({ driverId: 'd2', rating: 4, createdAt: 'x', positiveTags: ['respectful', 'paid_on_time'], cautionTags: ['rude_behavior', 'unsafe_car'] }),
    ];
    const result = summary(list, [booking({ status: 'completed' }), booking(), null, { customerId: 'z', status: 'completed' }]);
    expect(result.averageRating).toBe(4.5);
    expect(JSON.stringify(result)).toContain('rude_behavior');
    expect(JSON.stringify(result)).not.toContain('unsafe_car');
  });
});

describe('driver ranking', () => {
  const driver = (over = {}): any => ({ id: 'd', verificationStatus: 'verified', avgRating: 4.8, reviewCount: 10, completedTrips: 30, experienceYears: 5, ...over });

  it('breaks AI ranking ties by distance and never invents a badge', () => {
    const order = (list: any) => Ai.rankDriversWithAiRecommendation(list).map((d: any) => d.id);
    expect(order(null)).toEqual([]);
    const blank = (id: string, distanceKm?: number) => ({ id, distanceKm });
    expect(order([blank('far', 200), blank('near', 100)])).toEqual(['near', 'far']);
    expect(order([blank('a', 100), blank('b', 200)])).toEqual(['a', 'b']);
    expect(order([blank('a'), blank('b')])).toEqual(['a', 'b']);
    expect(Ai.isEligibleForAiBadge(any(null))).toBe(false);
    expect(Ai.isEligibleForAiBadge(driver({ uniqueCustomerCount: 0 }))).toBe(false);
    expect(Ai.isEligibleForAiBadge(driver({ avgRating: undefined, rating: 4.5 }))).toBe(true);
    expect(Ai.computeDriverRecommendation(any(null))).toMatchObject({ isAiRecommended: false, reasonKey: 'aiReasonNew' });
    expect(Ai.computeDriverRecommendation({ completedTrips: 2 } as any).reasonKey).toBe('aiReasonTrips');
    expect(Ai.computeDriverRecommendation({ completedTrips: 2, avgRating: 4, reviewCount: 1 } as any).reasonKey).toBe('aiReasonTripsRating');
  });

  it.each([
    [undefined, 'sedan', true], [[' '], 'sedan', true], [['MCWG', '2w'], 'sedan', false], [['mcwg', 'LMV'], 'sedan', true],
    [['sedan'], 'sedan', true], [['sedan'], 'luxury', false], [['suv'], 'suv_muv', true], [['muv'], 'suv_muv', true],
    [['luxury'], 'suv_muv', true], [['sedan'], 'suv_muv', false], [['sedan'], 'hatchback', true],
  ])('licence %j for %s is %s', (classes, vehicle, ok) => {
    expect(Rec.isVehicleClassCompatible(any(classes), any(vehicle))).toBe(ok);
  });

  it('scores with every optional input missing', () => {
    expect(Rec.evaluateDriverEligibility(driver())).toEqual({ eligible: true });
    expect(Rec.evaluateDriverEligibility(driver({ distanceKm: 10 })).eligible).toBe(true);
    expect(Rec.evaluateDriverEligibility(driver({ distanceKm: 10.1 })).reason).toBe('out_of_radius');
    expect(Rec.evaluateDriverEligibility(driver({ verificationStatus: 'suspended' })).reason).toBe('suspended');
    const rate = (completionRate?: number) => Rec.computeCompletionScore(driver({ completedTrips: 0, completionRate }));
    expect([rate(), rate(90), rate(0.9), rate(NaN)]).toEqual([0.8, 0.9, 0.9, 0.8]);
    expect(Rec.computeBudgetFitScore(driver({ dailyRateLocal: 1000 }), 800)).toBe(0.75);
    expect(Rec.computeBudgetFitScore(driver(), 800)).toBe(1);
    expect(Rec.computeBudgetFitScore(driver(), 500, 'outstation')).toBe(0);
    expect(Rec.computeBudgetFitScore(driver({ dailyRateOutstation: 900 }), 1000, 'outstation')).toBe(1);
    expect(Rec.computeWeightedRecommendationScore(driver()).factors).not.toHaveProperty('P');
    expect(Rec.computeWeightedRecommendationScore(driver(), { maxBudget: 900 }).factors.P).toBe(1);
  });

  it('builds at most three honest reasons', () => {
    const reasons = (over: object, context?: any) => Rec.buildRecommendationReasons(driver(over), 0.9, context).descriptors.map((d) => d.key);
    expect(reasons({ distanceKm: 2 })).toEqual(['reasonVerifiedDriver', 'reasonDistanceAway', 'reasonRatingSummary']);
    const plain = { verificationStatus: 'pending', reviewCount: 0, experienceYears: 0 };
    expect(reasons({ ...plain, completedTrips: 4 }, { maxBudget: 900 })).toEqual(['reasonCompletionRate', 'reasonWithinBudget']);
    expect(reasons({ ...plain, completedTrips: 0 }, { maxBudget: 100, tripType: 'outstation' })).toEqual(['reasonNewDriver']);
    expect(Rec.buildRecommendationReasons(driver({ avgRating: undefined }), 1).reasons).toContain('0.0/5 (10 reviews)');
  });

  it('recommends three drivers at most, verified first on ties', () => {
    expect(Rec.rankAndRecommendDrivers(any(null))).toEqual([]);
    const ranked = Rec.rankAndRecommendDrivers([driver({ id: 'u', verificationStatus: 'pending' }), ...['a', 'b', 'c'].map((id) => driver({ id }))]);
    expect(ranked.map((d) => [d.id, d.isRecommended])).toEqual([['a', true], ['b', true], ['c', true], ['u', false]]);
  });
});

// --- Extensions and live meter -------------------------------------------------------------------

describe('tripExtensionUtils', () => {
  const live = (over = {}) => booking({ status: 'accepted', agreedPrice: 1000, ...over });
  const quote = (b: any, end = '2026-12-31', bonus?: unknown, options?: any) => Ext.calculateTripExtensionQuote(b, end, bonus, options);
  const error = (...args: Parameters<typeof quote>) => any(quote(...args)).error;

  it('returns every error code', () => {
    expect(error(booking())).toBe('ineligible_status');
    const waiting = live({ pendingExtension: { status: 'pending' } });
    expect(error(waiting)).toBe('extension_already_pending');
    expect(quote(waiting, '2026-12-31', 0, { ignorePendingCheck: true }).ok).toBe(true);
    expect(error(live({ startDate: undefined, date: 'x' }))).toBe('invalid_date');
    expect(error(live(), 'x')).toBe('invalid_date');
    expect(error(live(), '2026-12-30')).toBe('date_not_later');
    expect(quote(live(), '2027-01-29').ok).toBe(true);
    expect(error(live(), '2027-01-30')).toBe('too_many_days');
    [-1, 1.5, NaN, 'abc', '-5', '9'.repeat(20), {}].forEach((bonus) => expect(error(live(), '2026-12-31', bonus)).toBe('invalid_bonus'));
    [50001, '50001'].forEach((bonus) => expect(error(live(), '2026-12-31', bonus)).toBe('bonus_too_high'));
    [null, '', ' ', 0].forEach((bonus) => expect(any(quote(live(), '2026-12-31', bonus)).quote.extraBonusAmount).toBe(0));
    expect(any(quote(live(), '2026-12-31', ' 50000 ')).quote.extraBonusAmount).toBe(50000);
    expect(Ext.canRequestTripExtension(null)).toBe(false);
    expect(Ext.canRequestTripExtension(waiting)).toBe(false);
  });

  it('quotes from the snapshot, ignoring malformed rates, with no new deposit', () => {
    const snap = { local: 800, multiDay: 900, outstation: 1100, foodAllowancePerDay: 400 };
    const q = any(quote(live({ rateCardSnapshot: snap, foodArrangement: 'allowance', escrowStatus: 'held' }))).quote;
    expect(q).toMatchObject({ dailyRateUsed: 900, foodAllowanceAdded: 400, proposedTotalAmount: 2300, depositTotal: 210, newBalanceDue: 2100 });
    const broken = any(quote(live({ rateCardSnapshot: { multiDay: NaN } }))).quote;
    expect(Number.isFinite(broken.proposedTotalAmount)).toBe(true);
    const bare = any(quote(live({ agreedPrice: undefined, foodAllowanceAmount: 500 }))).quote;
    expect(bare).toMatchObject({ currentTotalAmount: 0, foodAllowancePerDayUsed: 500, depositTotal: 0 });
    expect(Ext.buildTripExtensionRequest(q, NOW)).not.toHaveProperty('note');
    expect(Ext.buildTripExtensionRequest(q, NOW, ' Longer ').note).toBe('Longer');
  });

  it('checks only the added days for conflicts', () => {
    const conflict = (block: any, end = '2027-01-02') => Ext.hasDriverDateConflict([block], 'b1', '2026-12-30', end).conflict;
    expect(conflict({ startDate: '2026-12-29', endDate: '2026-12-30' })).toBe(false);
    expect(conflict({ date: '2026-12-31' })).toBe(true);
    expect(conflict({ startDate: '2027-01-02', endDate: '2026-01-01' })).toBe(true);
    expect(conflict({ startDate: '2027-01-03' })).toBe(false);
    expect(conflict({ date: 'x' })).toBe(false);
    expect(conflict({ bookingId: 'b1', date: '2026-12-31' })).toBe(false);
    expect(conflict({ date: '2026-12-31' }, '2026-12-30')).toBe(false);
  });

  it('adds up extensions and skips malformed history', () => {
    const price = (over: object) => Ext.getEffectiveBookingPricing(booking(over));
    expect(Ext.getEffectiveBookingPricing(null).effectiveTotal).toBe(0);
    expect(price({ agreedPrice: 2500, extensionHistory: [{ addedAmount: 500, addedDays: 1 }, { addedAmount: NaN, addedDays: NaN }, null] }))
      .toMatchObject({ effectiveTotal: 2500, baseTotal: 2000, extensionExtraTotal: 500, extensionAddedDays: 1 });
    expect(price({ estimatedRate: 700 })).toMatchObject({ effectiveTotal: 700, isAgreed: false });
  });
});

describe('liveTripMeterUtils', () => {
  const start = '2026-12-30T03:30:00.000Z';
  const meter = (minutes: number, over: object = {}) =>
    Meter.calculateLiveTripMeter(booking({ status: 'in_progress', agreedPrice: 1000, tripStartedAt: start, ...over }), new Date(Date.parse(start) + minutes * 60000));

  it('starts overtime one minute after the grace period', () => {
    expect(meter(495).overtimeAmount).toBe(0);
    expect(meter(496).overtimeAmount).toBe(100);
    expect(meter(555).overtimeAmount).toBe(100);
    expect(meter(556).overtimeAmount).toBe(200);
    expect(meter(1440 + 495, { daysCount: 2 }).overtimeAmount).toBe(0);
    expect(meter(496, { rateCardSnapshot: { overtimePerHour: 150 } }).overtimeAmount).toBe(150);
    expect(meter(5000, { tripStartedAt: 'x' }).elapsedMinutes).toBe(0);
  });

  it('estimates food inside old extension records without counting it twice', () => {
    const food = (over: object) => meter(0, { agreedPrice: 5000, ...over }).foodAllowanceAmount;
    expect(food({ foodAllowanceAmount: 500, extensionHistory: [{ foodAllowanceAdded: 400 }] })).toBe(900);
    expect(food({ foodAllowanceAmount: 500, extensionHistory: [{ addedDays: 2, addedAmount: 1800, extraBonusAmount: 100 }] })).toBe(1500);
    expect(food({ foodArrangement: 'allowance', extensionHistory: [{ addedDays: 2, addedAmount: 300 }] })).toBe(300);
    expect(food({ extensionHistory: [{ addedDays: 1, addedAmount: 900 }] })).toBe(0);
    expect(food({ foodArrangement: 'allowance', extensionHistory: [{}] })).toBe(0);
    expect(food({ foodAllowanceAmount: 500, foodArrangement: 'provided_by_customer' })).toBe(0);
    expect(food({ foodAllowanceAmount: 500, haltAgreement: { mealsArrangement: 'customer_provides' } })).toBe(0);
  });

  it('falls back safely', () => {
    expect(Meter.resolveTripStartedAt(null)).toBeNull();
    expect(Meter.resolveTripStartedAt({ startConfirmation: { confirmedAt: start } } as any)).toBe(start);
    expect(Meter.resolveTripStartedAt({ startConfirmation: { confirmedAt: ' ' } } as any)).toBeNull();
    expect(Meter.resolveStartOdometerKm(null)).toBeNull();
    expect(Meter.formatElapsedDuration(125)).toBe('2h 05m');
    [NaN, Infinity, -5].forEach((n) => expect(Meter.formatElapsedDuration(n)).toBe('0h 00m'));
    expect(Meter.buildFinalSettlementSnapshot(booking({ agreedPrice: 900 }), 'x').grossTotal).toBe(900);
  });
});

// --- Modes, halts, locations, requests ------------------------------------------------------------

describe('bookingModeUtils', () => {
  const guardian = { passengerName: 'Asha', passengerPhone: '9876543210' };
  const drop = {
    senderType: 'self', dropoffHandoverType: 'receiver', receiverName: 'Ravi', receiverPhone: '9876543210',
    returnTravelAllowanceNote: 'Bus fare', documentsAndValuablesConfirmed: true, nonBaileeAcknowledged: true,
  };
  const guardianError = (over: any) => Mode.validateGuardianDetails(over && { ...guardian, ...over }).errorKey;
  const dropError = (over: any) => Mode.validateCarDropDetails(any(over && { ...drop, ...over })).errorKey;

  it('validates guardian and car drop details', () => {
    expect(guardianError(null)).toBe('modeErrPassengerNameReq');
    expect(guardianError({ passengerName: undefined })).toBe('modeErrPassengerNameReq');
    expect(guardianError({ passengerPhone: '1234567890' })).toBe('modeErrPassengerPhoneInvalid');
    expect(guardianError({ pickupNote: 'x'.repeat(120) })).toBeUndefined();
    expect(guardianError({ pickupNote: 'x'.repeat(121) })).toBe('modeErrNoteTooLong');
    expect(dropError(null)).toBe('modeErrDropReceiverReq');
    expect(dropError({})).toBeUndefined();
    expect(dropError({ senderType: 'other' })).toBe('modeErrSenderNameReq');
    expect(dropError({ senderType: 'other', senderName: 'Om' })).toBe('modeErrSenderPhoneInvalid');
    expect(dropError({ senderType: 'other', senderName: 'Om', senderPhone: '9876543210' })).toBeUndefined();
    expect(dropError({ receiverName: undefined })).toBe('modeErrDropReceiverReq');
    expect(dropError({ receiverPhone: '1' })).toBe('modeErrDropReceiverPhoneInvalid');
    expect(dropError({ dropoffHandoverType: 'park_at_drop' })).toBe('modeErrParkingInstReq');
    expect(dropError({ dropoffHandoverType: 'other' })).toBe('modeErrDropReceiverReq');
    [0, 5000, null].forEach((returnAllowanceAmount) => expect(dropError({ returnAllowanceAmount })).toBeUndefined());
    [-1, 5001, NaN].forEach((returnAllowanceAmount) => expect(dropError({ returnAllowanceAmount })).toBe('modeErrReturnAmtInvalid'));
    expect(Mode.canDriverAcceptBookingMode(null, 'self')).toBe(false);
  });

  it('never repeats the start OTP, even when it carries spaces', () => {
    const random = jest.spyOn(Math, 'random').mockReturnValue((9427 - 1000) / 9000 + 1e-9);
    expect(Mode.generateDropoffOtp(' 9427 ')).toBe('8316');
    expect(Mode.generateDropoffOtp()).toBe('9427');
    random.mockReturnValue(0);
    expect(Mode.generateDropoffOtp('1000')).toBe('9427');
  });

  it('validates the drop-off submission', () => {
    const submit = (over: any) =>
      Mode.validateCarDropPostTripSubmission({ carDropDetails: { dropoffHandoverType: 'receiver' }, odometerPhotoUri: 'o', enteredDropoffOtp: '1234', expectedDropoffOtp: '1234', exteriorPhotoUris: ['a', 'b'], ...over }).errorKey;
    const park = { carDropDetails: { dropoffHandoverType: 'park_at_drop' } };
    expect(submit({})).toBeUndefined();
    expect(submit({ odometerPhotoUri: null })).toBe('handoverErrPhotoRequired');
    expect(submit({ enteredDropoffOtp: null, expectedDropoffOtp: null })).toBe('modeErrDropoffOtpInvalid');
    expect(submit({ exteriorPhotoUris: null })).toBe('modeErrCarDropReceiverPhotosReq');
    expect(submit(park)).toBe('modeErrParkingProofReq');
    expect(submit({ ...park, parkingProofPhotoUri: 'p', exteriorPhotoUris: [] })).toBe('modeErrCarDropParkPhotosReq');
    expect(submit({ ...park, parkingProofPhotoUri: 'p', exteriorPhotoUris: ['a'] })).toBeUndefined();
    const missing = (type: string, otp: string, count: number, parking?: string) =>
      Mode.getMissingCarDropItems(any({ carDropDetails: { dropoffHandoverType: type }, enteredDropoffOtp: otp, exteriorPhotoCount: count, parkingProofPhotoUri: parking }));
    expect(missing('receiver', '1234', 2)).toEqual([]);
    expect(missing('receiver', '', 0)).toEqual([{ key: 'hoMissDropOtp' }, { key: 'hoMissArrivalPhotos', count: 2 }]);
    expect(missing('park_at_drop', '', 0)).toEqual([{ key: 'hoMissParking' }, { key: 'hoMissArrivalPhotos', count: 1 }]);
    expect(missing('park_at_drop', '', 1, 'p')).toEqual([]);
  });

  it('shares each OTP only in its own mode', () => {
    const text = (mode: any, extra = {}) => Mode.buildWhatsAppShareText({ mode, startOtp: '1111', dropoffOtp: '2222', ...extra });
    expect(text('guardian')).toContain('1111');
    expect(text('guardian')).not.toContain('2222');
    expect(text('car_drop')).toContain('2222');
    expect(text('self')).toBe('Spare Driver Trip Details');
    expect(text('guardian', { startOtp: undefined })).not.toContain('OTP');
    expect(Mode.buildWhatsAppDeepLink('12', 'hi')).toBe('https://wa.me/?text=hi');
  });
});

describe('haltAgreementUtils', () => {
  it('maps values both ways', () => {
    (['customer_provides', 'allowance_500'] as const).forEach((m) => expect(Halt.foodArrangementToHaltMeals(Halt.haltMealsToFoodArrangement(m))).toBe(m));
    (['one_way', 'round_trip'] as const).forEach((d) => expect(Halt.haltReturnToTripDirection(Halt.tripDirectionToHaltReturn(d))).toBe(d));
    expect(Halt.createInitialHaltAgreement({})).not.toHaveProperty('overnightStay');
    expect(Halt.createInitialHaltAgreement({ daysCount: 2 }).overnightStay).toBe('customer_arranges');
  });

  it('normalizes, validates and locks', () => {
    const base = any({ mealsArrangement: 'x', returnType: 'x', returnTravelNote: 'Bus', overnightHaltNote: ' Lodge ', overnightStay: 'driver_arranges' });
    expect(Halt.normalizeHaltAgreement(base)).toEqual({
      mealsArrangement: 'allowance_500', returnType: 'round_trip', lockedAtAcceptance: false, overnightStay: 'driver_arranges', overnightHaltNote: 'Lodge',
    });
    const oneWay = any({ mealsArrangement: 'customer_provides', returnType: 'one_way_drop' });
    expect(Halt.normalizeHaltAgreement(oneWay)).not.toHaveProperty('overnightStay');
    expect(Halt.normalizeHaltAgreement({ ...oneWay, returnTravelNote: 'Bus' }, { daysCount: 2, lockedAtAcceptance: true })).toMatchObject({
      overnightStay: 'customer_arranges', returnTravelNote: 'Bus', lockedAtAcceptance: true,
    });
    expect(Halt.validateHaltAgreement(null).valid).toBe(true);
    expect(Halt.validateHaltAgreement({ ...oneWay, returnTravelNote: 'Bus' }).valid).toBe(true);
    expect(Halt.validateHaltAgreement(oneWay).errorKey).toBe('haltErrReturnNoteRequired');
    [{ isMultiDay: true }, { daysCount: 2 }].forEach((o) => expect(Halt.validateHaltAgreement(oneWay, o).errorKey).toBe('haltErrOvernightRequired'));
    expect(Halt.isHaltAgreementLocked(null)).toBe(false);
    expect(Halt.isHaltAgreementLocked(any({ haltAgreement: { lockedAtAcceptance: true } }))).toBe(true);
    ['awaiting_confirmation_payment', 'accepted', 'in_progress', 'completed'].forEach((status) => expect(Halt.isHaltAgreementLocked(any({ status }))).toBe(true));
    expect(Halt.isHaltAgreementLocked(booking())).toBe(false);
  });
});

describe('locationUtils', () => {
  const place = (over = {}): any => ({ area: 'Baner', address: 'Baner Road', lat: 18.5, lng: 73.8, source: 'manual', ...over });

  it('normalizes places', () => {
    expect(Loc.manualLocation(any(null))).toMatchObject({ area: '', address: '' });
    expect(codeOf(() => Loc.normalizeTripLocation(any({})))).toBe('invalid_location');
    expect(Loc.normalizeTripLocation(place({ address: undefined, lat: 0, lng: 0, placeId: 'p' }))).toEqual({ area: 'Baner', address: 'Baner', source: 'manual', placeId: 'p' });
    expect(codeOf(() => Loc.normalizeStops(Array(6).fill(place())))).toBe('too_many_stops');
    expect(Loc.normalizeStops(Array(5).fill(place()))).toHaveLength(5);
  });

  it('keeps exact addresses private unless disabled', () => {
    const trip = { pickup: place(), stops: [place({ area: 'Wai' })] };
    expect(Loc.bookingLocationFields(trip, true)).toMatchObject({ pickupLocation: 'Baner', stopAreas: ['Wai'], hasPrivateTripDetails: true });
    expect(Loc.bookingLocationFields(trip, true)).not.toHaveProperty('stops');
    expect(Loc.bookingLocationFields(trip, false).stops).toHaveLength(1);
    expect(Loc.privateTripDocument({}, NOW)).toEqual({ updatedAt: NOW });
  });

  it('finds the most specific area and builds map links', () => {
    const parts = [{ longText: 'Pune', types: ['locality'] }, { longText: ' Aundh ', types: ['sublocality'] }, {}, { types: ['neighborhood'] }];
    expect(Loc.areaFromAddressComponents(parts)).toBe('Aundh');
    expect(Loc.areaFromAddressComponents([])).toBe('');
    expect(Loc.areaFromAddressComponents(undefined)).toBe('');
    expect(Loc.formatMapWaypoint(any({ area: 'Wai' }))).toBe('Wai');
    expect(Loc.formatMapWaypoint(any({}))).toBe('');
    expect(Loc.mapsUrlFor(place({ placeId: 'p 1' }))).toContain('query_place_id=p%201');
    expect(Loc.buildMultiStopRouteUrl(' Pune ')).toContain('destination=Pune');
    expect(Loc.buildMultiStopRouteUrl('Pune', ['Wai', 'Satara'])).toMatch(/destination=Satara.*waypoints=Wai/);
    expect(Loc.buildMultiStopRouteUrl('Pune', any(null), 'Goa', false)).toContain('origin=Pune');
    expect(Loc.calculateMultiStopDistanceKm(place(), undefined, place())).toBe(0);
    expect(Loc.isWithinRadiusKm(place(), place())).toBe(true);
    expect(Loc.isWithinRadiusKm(place(), undefined)).toBe(false);
  });
});

describe('requests, preferred drivers and skills', () => {
  it('maps every submit error to a message', () => {
    const codes: Record<string, string> = {
      duplicate_request: 'duplicateRequestMessage', replacement_limit_reached: 'replacementLimitReachedMessage',
      outstation_unlock_required: 'ogDriverLocked', booking_not_saved: 'bookingNotSavedMessage',
      booking_outcome_unknown: 'bookingOutcomeUnknownMessage', loyalty_changed: 'loyaltyChangedMessage',
      fleet_vehicle_busy: 'fdCarBusyMessage', missing_driver: 'bookingDetailsIncomplete', invalid_driver: 'bookingDetailsIncomplete',
      missing_date: 'bookingDetailsIncomplete', 'permission-denied': 'bookingPermissionDenied', other: 'bookingFailedMessage',
    };
    Object.entries(codes).forEach(([code, key]) => expect(Request.bookingSubmitErrorKey({ code })).toBe(key));
    expect(Request.bookingSubmitErrorKey(null)).toBe('bookingFailedMessage');
    const same = booking({ id: 'x', durationHours: 4 });
    expect(Request.findDuplicateRequest(booking({ durationHours: 4 }), [{ ...same, status: 'rejected' }, { ...same, date: '2027-01-05', startDate: '2027-01-05' }])).toBeUndefined();
    expect(Request.findDuplicateRequest(booking({ durationHours: 4 }), [same])?.id).toBe('x');
  });

  it('hides requests the driver may not take', () => {
    const access = (over = {}): any => ({ avoidedCustomerIds: new Set(), driver: { verificationStatus: 'pending' }, outstationUnlocked: false, ...over });
    const count = (b: any, a: any) => Requests.filterVisibleRequests([b], a).length;
    const drop = booking({ bookingMode: 'car_drop' });
    expect(count(booking(), access())).toBe(1);
    expect(count(drop, access())).toBe(0);
    expect(count(drop, access({ driver: null }))).toBe(1);
    expect(count(drop, access({ driver: { isVerified: true } }))).toBe(1);
    expect(count(booking({ tripType: 'outstation' }), access())).toBe(0);
    expect(count(booking(), access({ avoidedCustomerIds: new Set(['c1']) }))).toBe(0);
  });

  it('resolves preferred driver availability', () => {
    const state = (driver: any, over = {}) => Preferred.resolvePreferredDriverAvailability({ driver, ...over });
    expect(state(null)).toBe('unavailable');
    expect(state({ status: 'suspended' })).toBe('unavailable');
    expect(state({ isAvailable: false })).toBe('unavailable');
    const on = (block: any, tripDateIso = '2026-12-30') => state({ id: 'd1' }, { tripDateIso, driverBlocks: [block] });
    expect(on({ date: '2026-12-30' })).toBe('busy');
    expect(on({ startDate: '2026-12-29', endDate: '2026-12-31' })).toBe('busy');
    expect(on({ startDate: '2026-12-31' })).toBe('available');
    expect(on({ date: 'x' })).toBe('available');
    expect(on({ date: '2026-12-30' }, 'x')).toBe('available');
    expect(Preferred.filterVisibleDriversExcludingAvoided(any(null))).toEqual([]);
    expect(Preferred.filterVisibleDriversExcludingAvoided([{ id: 'a' }])).toHaveLength(1);
    expect(Preferred.getPriorityRequestState(null).isPriority).toBe(false);
    const priority = (expires?: string) => Preferred.getPriorityRequestState(booking({ isPriorityPreferredRequest: true, priorityRequestExpiresAt: expires }), new Date(NOW));
    expect(priority()).toMatchObject({ isExpired: false, remainingMinutes: 0 });
    expect(priority('x').isExpired).toBe(false);
    expect(priority(NOW).isExpired).toBe(true);
  });

  it('suspends the non-smoker badge after two different customers', () => {
    const flag = (reviewerUid: string, over = {}): any => ({ reviewerUid, createdAt: NOW, etiquetteFlags: ['smoking_or_tobacco'], ...over });
    const state = (list: any, cleared?: string) => Badges.isNonSmokerBadgeSuspended(list, cleared).suspended;
    expect(state(null)).toBe(false);
    expect(state([flag('a'), flag('a'), flag(''), flag('b', { etiquetteFlags: undefined })])).toBe(false);
    expect(state([flag('a'), flag('b')])).toBe(true);
    expect(state([flag('a'), flag('b')], NOW)).toBe(false);
    expect(state([flag('a'), flag('b', { createdAt: undefined })], '2026-01-01')).toBe(false);
    expect(state([flag('a'), flag('b')], '2026-01-01')).toBe(true);
    expect(Badges.sanitizeEditableSkillProfile(null)).toEqual({ drivetrain: [], routes: [], nonSmokerDeclared: false });
    expect(Badges.evaluateCarDriverMatch({ transmission: 'manual' }, any({ drivetrain: ['ev'] })).matchLevel).toBe('neutral');
    expect(Badges.evaluateCarDriverMatch({ carModel: 'Tata Nexon EV' }, any({ drivetrain: ['manual'] })).matchLevel).toBe('mismatch_warning');
    expect(Badges.getVisibleDriverBadgeIds(any({ nonSmokerDeclared: true }))).toEqual(['non_smoker']);
  });
});

describe('verificationRules', () => {
  it('refuses Aadhaar in any form and checks documents', () => {
    expect(Verify.containsForbiddenAadhaarInput(any(null), '1234 5678 9012')).toBe(true);
    expect(Verify.containsForbiddenAadhaarInput('Aadhar')).toBe(true);
    expect(Verify.containsForbiddenAadhaarInput('pan')).toBe(false);
    const expiry = (date: string) => Verify.validateDlExpiryDate(date, new Date(2026, 11, 30));
    expect(expiry('30/12/2026').errorReason).toBe('format');
    expect(expiry('2026-02-31').errorReason).toBe('format');
    expect(expiry('2026-12-29').errorReason).toBe('expired');
    expect(expiry('2026-12-30')).toMatchObject({ valid: true, daysRemaining: 0, isExpiringSoon: true });
    expect(expiry('2027-01-29').isExpiringSoon).toBe(true);
    expect(expiry('2027-01-30').isExpiringSoon).toBe(false);
    expect(Verify.getBase64PayloadBytes('')).toBe(0);
    expect(Verify.getBase64PayloadBytes('data:,')).toBe(0);
    expect(Verify.getBase64PayloadBytes('QUI=')).toBe(2);
    expect(Verify.validateSparkBase64Size('https://x').valid).toBe(true);
  });
});

// --- Chat and notifications ------------------------------------------------------------------------

describe('chatModeUtils', () => {
  it.each([
    ['pending', 'negotiation'], ['requested', 'negotiation'], ['negotiating', 'negotiation'],
    ['awaiting_payment', 'coordination'], ['awaiting_confirmation_payment', 'coordination'], ['accepted', 'coordination'],
    ['confirmed', 'coordination'], ['in_progress', 'coordination'], ['completed', 'closed'], ['rejected', 'closed'],
    ['cancelled_by_customer', 'closed'], ['cancelled_by_driver', 'closed'], ['expired', 'closed'], ['unknown', 'closed'],
    [undefined, 'closed'],
  ])('%s is in the %s phase and offers follow it', (status, phase) => {
    expect(Chat.getChatPhase(status)).toBe(phase);
    expect(Chat.canSendFareOffer(status)).toBe(phase === 'negotiation');
    expect(Chat.canRespondToFareOffer(status)).toBe(phase === 'negotiation');
  });

  it('recognises offers and closes chats without a usable status', () => {
    const isOffer = (message: object) => Chat.isFareOfferMessage(any(message));
    expect(isOffer({ type: 'offer_accepted', offerAmount: 900 })).toBe(false);
    ['price_offer', 'offer_countered', 'offer_rejected'].forEach((type) => expect(isOffer({ type })).toBe(true));
    expect(isOffer({ type: 'text' })).toBe(false);
    expect(isOffer({ type: 'text', offerAmount: null })).toBe(false);
    expect(isOffer({ type: 'text', offerAmount: 5 })).toBe(true);
    expect(Chat.resolveChatStatus({})).toBe('expired');
    expect(Chat.resolveChatStatus(booking({ status: 'negotiating', agreedPrice: 900 }), new Date(NOW))).toBe('accepted');
  });

  it('summarises legacy, extended, unpaid and undated terms', () => {
    const terms = (over: object) => Chat.buildConfirmedTermsSummary(booking({ status: 'accepted', agreedPrice: 1000, ...over }), new Date(NOW));
    const paid = { escrowStatus: 'held', confirmationDepositAmount: 210, platformFeeAmount: 10 };
    expect(terms(paid)).toMatchObject({ advancePaid: 200, isAdvancePaid: true, remainingBalance: 800, isExtended: false, canExtendTrip: true });
    expect(terms({ ...paid, confirmationDepositAmount: 200 })).toMatchObject({ advancePaid: 190, remainingBalance: 810 });
    expect(terms({ ...paid, agreedPrice: 1500, extensionHistory: [{ addedAmount: 500, addedDays: 1 }] })).toMatchObject({ isExtended: true, confirmedFare: 1500 });
    expect(terms({ ...paid, escrowStatus: 'pending_payment' }).isAdvancePaid).toBe(false);
    expect(terms({ ...paid, status: 'awaiting_confirmation_payment' })).toMatchObject({ isAdvancePaid: false, canExtendTrip: false });
    expect(terms({ ...paid, status: 'completed', finalSettlement: { balancePayableToDriver: 900 } }).remainingBalance).toBe(900);
    expect(terms({ status: 'rejected', agreedPrice: undefined })).toMatchObject({ hasAgreedTerms: false, showPaymentSplit: false });
    expect(Chat.buildConfirmedTermsSummary({ status: 'accepted' }).formattedDateRange).toBe('');
  });
});

describe('notificationLocalization', () => {
  const D = '2026-12-30';
  const CASES: [string, string, string, string, string][] = [
    ['new_booking', 'New Booking', `request for ${D}`, 'notif_new_booking_title', `notif_new_booking_body|${D}`],
    ['price_proposal', 'Counteroffer', `Asha countered with ₹900 for the trip on ${D}.`, 'notif_counteroffer_title', `notif_counteroffer_body|Asha|900|${D}`],
    ['price_proposal', 'Proposal', `Asha proposed Rs.900 for the trip on ${D}`, 'notif_price_proposal_title', `notif_price_proposal_body|Asha|900|${D}`],
    ['offer_accepted', 'Yes', `Asha accepted ₹900 for the trip on ${D}`, 'notif_offer_accepted_title', `notif_offer_accepted_body|Asha|900|${D}`],
    ['offer_rejected', 'No', `Asha declined for the trip on ${D}`, 'notif_offer_rejected_title', `notif_offer_rejected_body|Asha|${D}`],
    ['status_change', 'Booking Accepted', `trip on ${D}`, 'notif_booking_accepted_title', `notif_booking_accepted_body|${D}`],
    ['status_change', 'Booking Unavailable', `time on ${D}`, 'notif_booking_unavailable_title', `notif_booking_unavailable_body|${D}`],
    ['status_change', 'Booking Rejected', `trip on ${D}`, 'notif_booking_rejected_title', `notif_booking_rejected_body|${D}`],
    ['status_change', 'Cancelled by driver', `trip on ${D}`, 'notif_booking_cancelled_by_driver_title', `notif_booking_cancelled_driver_body|${D}`],
    ['status_change', 'Booking Cancelled', `trip on ${D}`, 'notif_booking_cancelled_title', `notif_booking_cancelled_cust_body|${D}`],
    ['status_change', 'Trip Started', `trip on ${D}`, 'notif_trip_started_title', `notif_trip_started_body|${D}`],
    ['status_change', 'Trip Completed', `trip on ${D}`, 'notif_trip_completed_title', `notif_trip_completed_body|${D}`],
    ['status_change', 'Booking Update', `trip on ${D} is now expired`, 'notif_booking_update_title', `notif_booking_update_body|${D}|expired`],
    ['verification', 'Verification', 'Your status is now verified', 'notif_verification_title', 'notif_verification_body|verified'],
  ];

  it.each(CASES)('%s "%s"', (type, title, message, titleKey, body) => {
    const show = (over: object) => formatNotification(any({ type, title, message, ...over }), t);
    expect(show({})).toEqual({ title: titleKey, message: body });
    // Unrecognised text stays exactly as it was written.
    expect(show({ message: 'free text' })).toEqual({ title: titleKey, message: 'free text' });
    // Explicit keys win over pattern matching, separately for the title and the message.
    expect(show({ titleKey: 'k', params: { a: 1 } })).toEqual({ title: 'k|1', message: body });
    expect(show({ messageKey: 'm', params: { a: 1 } })).toEqual({ title: titleKey, message: 'm|1' });
  });

  it('keeps user text and unknown types', () => {
    const show = (n: object) => formatNotification(any(n), t);
    expect(show({ type: 'chat_message', title: 'Message from Asha', message: 'hi' })).toEqual({ title: 'notif_chat_message_title|Asha', message: 'hi' });
    expect(show({ type: 'chat_message', title: 'Chat', message: 'hi' })).toEqual({ title: 'Chat', message: 'hi' });
    expect(show({ type: 'chat_message', titleKey: 'k', messageKey: 'missing', params: undefined, title: 'A', message: 'hi' })).toEqual({ title: 'A', message: 'hi' });
    expect(show({ type: 'chat_message', messageKey: 'm', params: { a: 1 }, title: 'A' })).toEqual({ title: 'A', message: 'm|1' });
    expect(show({ type: 'status_change', title: 'x', message: 'now in_progress' }).title).toBe('notif_trip_started_title');
    expect(show({ type: 'status_change', title: 'x', message: 'now completed' }).title).toBe('notif_trip_completed_title');
    expect(show({ type: 'status_change', title: 'x', message: 'y' })).toEqual({ title: 'x', message: 'y' });
    expect(show({})).toEqual({ title: '', message: '' });
  });
});

describe('localNotificationService', () => {
  const N = any(Notifications);
  const input = (over = {}) => ({ id: 'n1', title: 'Trip', body: 'Body', ...over });
  const lastRequest = () => N.scheduleNotificationAsync.mock.calls.slice(-1)[0][0];

  beforeEach(() => LocalNotif.__resetLocalNotificationStateForTests());

  it('shows each alert once, on the right channel', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    expect(await LocalNotif.presentHeadsUpNotification(input({ type: 'sos_alert', bookingId: 'b1', role: 'driver' }))).toBeTruthy();
    expect(lastRequest()).toMatchObject({ trigger: { channelId: 'safety-alerts' }, content: { data: { bookingId: 'b1', role: 'driver' } } });
    expect(await LocalNotif.presentHeadsUpNotification(input())).toBeNull();
    expect(await LocalNotif.presentHeadsUpNotification(input({ id: 'n2', title: '\u{1F697}' }))).toBeTruthy();
    expect(lastRequest()).toMatchObject({ trigger: { channelId: 'trip-updates' }, content: { title: 'Spare Driver', data: { type: 'general' } } });
    expect(await LocalNotif.presentHeadsUpNotification(any(null))).toBeNull();
  });

  it('remembers ids from storage, survives corrupt storage and stays capped', async () => {
    const key = '@spare_driver_presented_notifications';
    mockStore.set(key, '["n1","n1",5]');
    expect(await LocalNotif.presentHeadsUpNotification(input())).toBeNull();
    for (const raw of ['{}', '{bad']) {
      LocalNotif.__resetLocalNotificationStateForTests();
      mockStore.set(key, raw);
      expect(await LocalNotif.presentHeadsUpNotification(input())).toBeTruthy();
      expect(lastRequest().trigger).toBeNull();
    }
    LocalNotif.markNotificationsSeen(['', ...Array.from({ length: 205 }, (_, i) => `s${i}`)]);
    expect(await LocalNotif.presentHeadsUpNotification(input({ id: 's204' }))).toBeNull();
    expect(await LocalNotif.presentHeadsUpNotification(input({ id: 's0' }))).toBeTruthy();
    expect(JSON.parse(mockStore.get(key)!)).toHaveLength(200);
  });

  it('never throws when the system refuses', async () => {
    N.scheduleNotificationAsync.mockRejectedValueOnce(new Error('x'));
    expect(await LocalNotif.presentHeadsUpNotification(input())).toBeNull();
    const state = async (value: any) => {
      N.getPermissionsAsync.mockResolvedValueOnce(value);
      return LocalNotif.getNotificationPermissionState();
    };
    expect(await state({ granted: true })).toBe('granted');
    expect(await state({ status: 'granted' })).toBe('granted');
    expect(await state({ status: 'denied', canAskAgain: false })).toBe('denied');
    expect(await state({ status: 'denied', canAskAgain: true })).toBe('denied');
    expect(await state({ status: 'undetermined' })).toBe('undetermined');
    N.getPermissionsAsync.mockRejectedValueOnce(new Error('x'));
    expect(await LocalNotif.getNotificationPermissionState()).toBe('undetermined');
    expect(LocalNotif.stripEmojis(null)).toBe('');
    expect(LocalNotif.isSafetyNotificationType(null)).toBe(false);
  });
});

describe('tripReminderScheduler', () => {
  const now = new Date(2026, 11, 28, 10);
  const trip = (over = {}): any => ({ id: 'b1', status: 'accepted', startDate: '2026-12-30', startTime: '09:00 AM', ...over });
  const sync = (list: any, uid = 'u1') => Reminders.syncUserTripReminders(uid, 'customer', list, t, now);

  it('parses pickup times strictly', () => {
    expect(Reminders.parsePickupTime('9 PM')).toEqual({ hours: 21, minutes: 0 });
    expect(Reminders.parsePickupTime('12:15 am')).toEqual({ hours: 0, minutes: 15 });
    ['13:00 PM', '0:30 AM', '24:00', '9:75 AM', 'x', null].forEach((v) => expect(Reminders.parsePickupTime(v)).toBeNull());
  });

  it('keeps a pre-dawn reminder before the pickup', () => {
    const at = (over: object, when = now) => Reminders.computeReminderTriggers({ id: 'b1', status: 'accepted', startDate: '2026-12-30', pickupTime: '05:00 AM', ...over }, when);
    expect(at({}).dayOfAt).toEqual(new Date(2026, 11, 30, 3));
    expect(at({ startDate: 'x' })).toEqual({ dayBeforeAt: null, dayOfAt: null });
    expect(at({}, new Date(2026, 11, 30, 4))).toEqual({ dayBeforeAt: null, dayOfAt: null });
  });

  it('writes reminders with every fallback', () => {
    const text = (b: any, role: any = 'customer') => Reminders.buildReminderContent(b, role, 'dayOf', t).body;
    expect(text({ id: 'x' })).toBe('reminder_customer_dayOf_body|reminder_driverFallback|reminder_timeFallback|reminder_routeFallback');
    expect(text({ id: 'x', driverName: 'Ravi', pickupLocation: 'Pune', startTime: '9 AM' })).toContain('Ravi|9 AM|Pune');
    expect(text({ id: 'x', destination: 'Goa', customerName: 'Asha' }, 'driver')).toContain('Asha|reminder_timeFallback|Goa');
    expect(text({ id: 'x', pickupArea: 'A', destinationArea: 'B' })).toContain('A → B');
    expect(Reminders.toReminderInput({ id: 'x' })).toMatchObject({ startDate: null, pickupTime: null });
    expect(Reminders.toReminderInput({ id: 'x', date: 'd', estimatedPickupTime: 'e' })).toMatchObject({ startDate: 'd', pickupTime: 'e' });
  });

  it('skips unusable bookings and corrupt storage', async () => {
    expect(await sync([trip()], '')).toEqual({});
    expect(await sync(null)).toEqual({});
    mockStore.set(Reminders.reminderStorageKey('u1'), '[]');
    const map = await sync([null, {}, trip(), trip({ id: 'today', startDate: '2026-12-28', startTime: '08:00 PM' }), trip({ id: 'eve', startDate: '2026-12-28', startTime: '10:05 AM' })]);
    expect(Object.keys(map)).toEqual(['b1', 'today']);
    expect(map.today.dayBeforeNotificationId).toBeUndefined();
    expect(map.b1.dayBeforeNotificationId).toBeTruthy();
  });
});

// --- Earnings report --------------------------------------------------------------------------------

describe('pdfReportGenerator', () => {
  const done = (over = {}) => booking({ status: 'completed', ...over });
  const ids = (list: any, month = 12) => Report.filterCompletedBookingsForMonth(list, 2026, month).map((b) => b.id);

  it('files a trip under its IST month and sorts by date', () => {
    const undated = { date: undefined, startDate: undefined };
    const justAfterMidnight = '2026-11-30T18:30:00.000Z';
    expect(ids([done({ ...undated, completionConfirmation: { confirmedAt: justAfterMidnight } })])).toEqual(['b1']);
    expect(ids([done({ ...undated, updatedAt: justAfterMidnight })])).toEqual(['b1']);
    expect(ids([done(undated)])).toEqual([]);
    expect(ids([null, done(), done()])).toEqual(['b1']);
    expect(ids(null)).toEqual([]);
    expect(ids([done({ id: 'late', date: '10 Dec 2026' }), done({ id: 'early', date: '2 Dec 2026' }), done({ id: 'mid', date: undefined, startDate: '2026-12-05' })]))
      .toEqual(['early', 'mid', 'late']);
  });

  it('derives fares from whatever the booking stored', () => {
    const item = (over: object) => Report.calculateMonthlyEarningsSummary([done(over)], {}, 2026, 12).items[0];
    expect(item({ estimatedRate: 1500 })).toMatchObject({ baseFare: 1000, foodAllowance: 500 });
    expect(item({ indicativePrice: 900, foodAllowanceAmount: 0, tripType: undefined })).toMatchObject({ baseFare: 900, tripType: 'local' });
    expect(item({ startDate: '2026-12-30', endDate: '2026-12-31', agreedPrice: 100 })).toMatchObject({ daysCount: 2, baseFare: 0, foodAllowance: 1000 });
    expect(item({ baseDriverWage: 800, overtimeAmount: 100, foodAllowanceAmount: 300 }).tripTotal).toBe(1200);
    expect(item({ agreedDriverWage: null, foodArrangement: 'driver_self' }).tripTotal).toBe(0);
    expect(item({ status: 'cancelled_by_customer', escrowStatus: 'forfeited_to_driver', tripType: undefined })).toMatchObject({ baseFare: 200, isLateCancelCompensation: true });
    expect(item({ agreedPrice: 1000, foodAllowanceAmount: 0, confirmationDepositAmount: 210, platformFeeAmount: 10 }).directCashUpiAmount).toBe(800);
  });

  it('uses the native module on Android and a harmless fallback elsewhere', async () => {
    const summary = Report.calculateMonthlyEarningsSummary([done({ agreedPrice: 1000 })], { name: 'Ravi K' }, 2026, 12);
    expect(await Report.printMonthlyReport(summary)).toBe(true);
    expect(await Report.shareMonthlyReportPdf(summary)).toBe('/cache/SpareDriver_Revenue_December_2026.pdf');
    expect(Report.generateHtmlReport({ ...summary, serviceRegion: '' })).toContain('Maharashtra');
    const native = { printHtml: jest.fn(async () => true), generateAndShareReport: jest.fn(async () => 'file.pdf') };
    let isolated: typeof Report;
    jest.isolateModules(() => {
      jest.doMock('react-native', () => ({ NativeModules: { PdfReportModule: native }, Platform: { OS: 'android' } }));
      isolated = require('../src/utils/pdfReportGenerator');
    });
    jest.dontMock('react-native');
    expect(await isolated!.printMonthlyReport(summary)).toBe(true);
    expect(native.printHtml).toHaveBeenCalledWith(expect.any(String), 'SpareDriver_December_2026_Ravi_K');
    expect(await isolated!.shareMonthlyReportPdf(summary)).toBe('file.pdf');
  });
});

// --- Small helpers -----------------------------------------------------------------------------------

describe('small helpers', () => {
  it('times out, or passes the result through', async () => {
    await expect(withTimeout(Promise.resolve(5), 1000, 'late', 'Too late')).resolves.toBe(5);
    await expect(withTimeout(new Promise(() => undefined), 1, 'late', 'Too late')).rejects.toMatchObject({ code: 'late', message: 'Too late' });
  });

  it('tells signed-in screens to close before sign-out', async () => {
    await announceSignOut();
    const listener = jest.fn();
    const off = onBeforeSignOut(listener);
    await announceSignOut();
    off();
    await announceSignOut();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('masks malformed UPI ids too', () => {
    expect(normalizeUpiId(any(5))).toBe('');
    expect(maskUpiId('ab')).toBe('ab');
    expect(maskUpiId('abcd')).toBe('ab**');
    expect(maskUpiId('ab@upi')).toBe('a*@upi');
  });
});
