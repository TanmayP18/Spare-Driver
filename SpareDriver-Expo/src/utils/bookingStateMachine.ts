import type { ValidPreTripHandover } from './safetySuiteUtils';
import {
  Booking,
  BookingStatus,
  CancellationPolicyOutcome,
  EscrowStatus,
  FinalSettlementSnapshot,
  PaymentMode,
  PostTripHandover,
  PriceOffer,
} from '../types';
import {
  DEFAULT_STANDARD_RATE_CARD,
  calculateConfirmationDepositBreakdown,
  computeNegotiatedBookingTotal,
  isLegacyDepositBooking,
  resolveBookingDepositBreakdown,
  resolveEscrowTerms,
} from './pricingUtils';
import { parseDateToParts, parseTimeToMinutes } from './scheduleUtils';
import { IST_OFFSET_MS } from './tripDateGateUtils';

/**
 * Pure booking lifecycle and price-integrity rules.
 *
 * Services call these with the FRESH booking read inside a Firestore transaction and an actor
 * derived from Firebase Auth (never from a client-supplied role). Every builder returns the exact
 * partial update to write, or throws a BookingRuleError. Nothing here touches Firebase.
 *
 * Price rules:
 * - Negotiation is open only while status is `requested`/`negotiating` and no agreedPrice exists.
 * - agreedPrice is set exactly once, in the same write that moves the booking to `accepted`.
 * - estimatedRate, indicativePrice and rateCardSnapshot are never modified after creation.
 * - Offer history is append-only; offers only change status.
 */

export type BookingActor = 'customer' | 'driver';

export class BookingRuleError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'BookingRuleError';
    this.code = code;
  }
}

export const FINAL_STATUSES: BookingStatus[] = [
  'completed',
  'rejected',
  'cancelled_by_customer',
  'cancelled_by_driver',
];

export const MAX_REPLACEMENT_ATTEMPTS = 2;

const NEGOTIABLE_STATUSES: BookingStatus[] = ['requested', 'negotiating'];

/**
 * Allowed transitions: from → to → actors permitted to trigger it.
 * `requested|negotiating → accepted` is further restricted by the acceptance builders
 * (standard-rate acceptance: driver only; offer acceptance: the offer's counter-party only).
 */
const TRANSITIONS: Partial<Record<BookingStatus, Partial<Record<BookingStatus, BookingActor[]>>>> = {
  requested: {
    negotiating: ['customer', 'driver'],
    awaiting_confirmation_payment: ['driver'],
    accepted: ['customer', 'driver'],
    rejected: ['driver'],
    cancelled_by_customer: ['customer'],
  },
  negotiating: {
    negotiating: ['customer', 'driver'],
    awaiting_confirmation_payment: ['customer', 'driver'],
    accepted: ['customer', 'driver'],
    rejected: ['driver'],
    cancelled_by_customer: ['customer'],
  },
  awaiting_confirmation_payment: {
    accepted: ['customer'],
    cancelled_by_customer: ['customer'],
    cancelled_by_driver: ['driver'],
  },
  accepted: {
    in_progress: ['driver', 'customer'],
    cancelled_by_customer: ['customer'],
    cancelled_by_driver: ['driver'],
  },
  in_progress: {
    completed: ['driver', 'customer'],
    cancelled_by_customer: ['customer'],
    cancelled_by_driver: ['driver'],
  },
};

export function isFinalStatus(status: string): boolean {
  return (FINAL_STATUSES as string[]).includes(status);
}

export function canTransition(from: BookingStatus, to: BookingStatus, actor: BookingActor): boolean {
  const actors = TRANSITIONS[from]?.[to];
  return !!actors && actors.includes(actor);
}

export function assertTransition(from: BookingStatus, to: BookingStatus, actor: BookingActor): void {
  if (!canTransition(from, to, actor)) {
    throw new BookingRuleError(
      'invalid_transition',
      `A ${actor} cannot move a booking from "${from}" to "${to}".`
    );
  }
}

/** Resolves the acting party from the authenticated uid and the booking's participant ids. */
export function resolveActor(
  booking: Pick<Booking, 'customerId' | 'driverId'>,
  uid: string | null | undefined
): BookingActor {
  if (!uid) {
    throw new BookingRuleError('unauthenticated', 'You must be signed in to update this booking.');
  }
  if (uid === booking.driverId) return 'driver';
  if (uid === booking.customerId) return 'customer';
  throw new BookingRuleError('not_participant', 'You are not a participant in this booking.');
}

function hasAgreedPrice(b: Partial<Booking>): boolean {
  return b.agreedPrice !== undefined && b.agreedPrice !== null;
}

/** True while price proposals, counters and offer acceptance are still permitted. */
export function isNegotiationOpen(b: Partial<Booking>): boolean {
  return (
    !!b.status &&
    NEGOTIABLE_STATUSES.includes(b.status) &&
    !hasAgreedPrice(b) &&
    b.currentOffer?.status !== 'accepted'
  );
}

/**
 * True when the booking holds the driver's time: accepted or in progress, plus legacy
 * `negotiating` records that already have an agreedPrice (they count as accepted).
 */
export function occupiesDriverSchedule(
  b: Pick<Booking, 'status' | 'agreedPrice' | 'escrowStatus'>
): boolean {
  return (
    b.status === 'accepted' ||
    b.status === 'in_progress' ||
    (b.status === 'negotiating' &&
      b.agreedPrice !== undefined &&
      b.agreedPrice !== null &&
      b.escrowStatus !== 'pending_payment')
  );
}

function markPending(history: PriceOffer[], status: PriceOffer['status']): PriceOffer[] {
  return history.map((o) => (o.status === 'pending' ? { ...o, status } : o));
}

/**
 * Trip details the customer may change before the driver accepts.
 * Schedule, trip type and duration are not editable: they define the price and the conflict
 * interval, so changing them means cancelling and sending a new request.
 */
export const EDITABLE_TRIP_FIELDS = [
  'pickupLocation',
  'pickupArea',
  'destination',
  'destinationArea',
  'stopAreas',
  'stopsCount',
  'stops',
  'additionalRequirements',
  'distanceKm',
] as const;
export type EditableTripField = typeof EDITABLE_TRIP_FIELDS[number];

/**
 * Customer edits trip details while the request is still open (requested/negotiating, no agreed
 * price). After acceptance the agreed trip is locked; only cancellation remains.
 * If trip edit affects a pending offer, cancel/supersede the offer and require a new one.
 */
export function buildTripDetailsUpdate(
  b: Booking,
  actor: BookingActor,
  changes: Partial<Pick<Booking, EditableTripField>>,
  nowIso: string
): Partial<Booking> {
  if (actor !== 'customer') {
    throw new BookingRuleError('trip_edit_not_allowed', 'Only the customer can edit the trip details.');
  }
  if (!isNegotiationOpen(b)) {
    throw new BookingRuleError(
      'trip_locked',
      'Trip details are locked once the driver has accepted. Cancel the booking to change them.'
    );
  }
  const update: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(changes)) {
    if (!(EDITABLE_TRIP_FIELDS as readonly string[]).includes(key)) {
      throw new BookingRuleError('invalid_trip_field', `"${key}" cannot be edited.`);
    }
    if (value !== undefined) update[key] = value;
  }
  if ('pickupLocation' in update && !String(update.pickupLocation ?? '').trim()) {
    throw new BookingRuleError('missing_pickup', 'Pickup location is required.');
  }
  if (Object.keys(update).length === 0) {
    throw new BookingRuleError('no_changes', 'There are no trip details to update.');
  }

  // If trip edit affects a pending offer, cancel/supersede offer and require a new one
  if (b.currentOffer?.status === 'pending') {
    update.currentOffer = {
      ...b.currentOffer,
      status: 'superseded',
    };
    update.negotiationHistory = markPending(b.negotiationHistory || [], 'superseded');
  }

  return { ...(update as Partial<Booking>), tripDetailsUpdatedAt: nowIso };
}

/** Messages may be sent only while a booking is active; final bookings are read-only. */
export function isChatWritable(status: string | undefined): boolean {
  return !!status && !isFinalStatus(status);
}

/**
 * Price used when a driver accepts without negotiating: the booking's saved indicativePrice,
 * falling back to estimatedRate for legacy records.
 */
export function getStandardAcceptancePrice(b: Partial<Booking>): number | undefined {
  const candidates = [b.indicativePrice, b.estimatedRate];
  for (const value of candidates) {
    if (typeof value === 'number' && isFinite(value) && value > 0) return value;
  }
  return undefined;
}

/** Display price: agreed price if one exists, otherwise the original estimate. Never written back. */
export function getEffectivePrice(b: Partial<Booking>): number {
  if (hasAgreedPrice(b)) return b.agreedPrice as number;
  return getStandardAcceptancePrice(b) ?? 0;
}

function assertNegotiationOpen(b: Partial<Booking>): void {
  if (!isNegotiationOpen(b)) {
    throw new BookingRuleError(
      'negotiation_closed',
      'Price negotiation is closed for this booking.'
    );
  }
}

export interface ProposalInput {
  offerId: string;
  amount: number;
  actor: BookingActor;
  actorName: string;
  note?: string;
  nowIso: string;
}

/** New proposal or counter-offer. Any pending offer becomes `countered`. */
export function buildProposalUpdate(b: Booking, input: ProposalInput): Partial<Booking> {
  assertNegotiationOpen(b);
  assertTransition(b.status, 'negotiating', input.actor);
  // Checked after rounding, so an amount such as 0.4 cannot become a zero-rupee offer.
  const amount = Math.round(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new BookingRuleError('invalid_amount', 'Offer amount must be a positive number.');
  }

  const offer: PriceOffer = {
    id: input.offerId,
    bookingId: b.id,
    amount,
    proposedBy: input.actor,
    proposedByName: input.actorName,
    status: 'pending',
    createdAt: input.nowIso,
  };
  if (input.note && input.note.trim()) offer.note = input.note.trim();

  return {
    status: 'negotiating',
    currentOffer: offer,
    negotiationHistory: [...markPending(b.negotiationHistory || [], 'countered'), offer],
  };
}

function assertRespondableOffer(b: Booking, actor: BookingActor, expectedOfferId?: string): PriceOffer {
  assertNegotiationOpen(b);
  const offer = b.currentOffer;
  if (!offer || offer.status !== 'pending') {
    throw new BookingRuleError('no_pending_offer', 'There is no active pending offer to respond to.');
  }
  if (expectedOfferId && offer.id !== expectedOfferId) {
    throw new BookingRuleError('stale_offer', 'This offer has been replaced. Please review the latest offer.');
  }
  if (offer.proposedBy === actor) {
    throw new BookingRuleError('own_offer', 'You cannot respond to your own proposed offer.');
  }
  return offer;
}

function replaceInHistory(history: PriceOffer[], updated: PriceOffer): PriceOffer[] {
  const found = history.some((o) => o.id === updated.id);
  return found ? history.map((o) => (o.id === updated.id ? updated : o)) : [...history, updated];
}

function buildEscrowPendingFields(
  b: Pick<Booking, 'rateCardSnapshot' | 'platformFeeWaived'>,
  agreedPrice: number,
  nowIso: string
) {
  const terms = resolveEscrowTerms(b.rateCardSnapshot ?? DEFAULT_STANDARD_RATE_CARD);
  const deposit = calculateConfirmationDepositBreakdown(agreedPrice, {
    platformFeeWaived: b.platformFeeWaived === true,
  });
  const nowMs = Date.parse(nowIso);
  const baseMs = isNaN(nowMs) ? Date.now() : nowMs;
  const paymentDeadlineAt = new Date(
    baseMs + terms.paymentWindowMinutes * 60 * 1000
  ).toISOString();

  return {
    escrowStatus: 'pending_payment' as EscrowStatus,
    confirmationDepositAmount: deposit.totalDeposit,
    platformFeeAmount: deposit.platformFee,
    driverSettlementAmount: deposit.driverSettlementAdvance,
    collectFromCustomerAmount: deposit.balanceToDriver,
    paymentDeadlineAt,
  };
}

/**
 * Counter-party accepts the pending offer: sets agreedDriverWage & agreedPrice
 * and moves booking to `awaiting_confirmation_payment` (escrowStatus: `pending_payment`).
 */
export function buildOfferAcceptanceUpdate(
  b: Booking,
  actor: BookingActor,
  nowIso: string,
  expectedOfferId?: string
): Partial<Booking> & { agreedAt: string; agreedVia: 'negotiated' } {
  const offer = assertRespondableOffer(b, actor, expectedOfferId);
  assertTransition(b.status, 'awaiting_confirmation_payment', actor);
  const accepted: PriceOffer = { ...offer, status: 'accepted' };
  const agreedDriverWage = offer.amount;
  const agreedPrice = computeNegotiatedBookingTotal(b, agreedDriverWage);
  const escrowFields = buildEscrowPendingFields(b, agreedPrice, nowIso);
  return {
    status: 'awaiting_confirmation_payment',
    agreedDriverWage,
    agreedPrice,
    agreedAt: nowIso,
    agreedVia: 'negotiated',
    ...escrowFields,
    ...(b.haltAgreement ? { haltAgreement: { ...b.haltAgreement, lockedAtAcceptance: true } } : {}),
    currentOffer: accepted,
    negotiationHistory: replaceInHistory(b.negotiationHistory || [], accepted),
  };
}

/** Counter-party declines the pending offer. Status is unchanged; negotiation stays open. */
export function buildOfferRejectionUpdate(
  b: Booking,
  actor: BookingActor,
  expectedOfferId?: string
): Partial<Booking> {
  const offer = assertRespondableOffer(b, actor, expectedOfferId);
  const rejected: PriceOffer = { ...offer, status: 'rejected' };
  return {
    currentOffer: rejected,
    negotiationHistory: replaceInHistory(b.negotiationHistory || [], rejected),
  };
}

/**
 * Driver accepts at the standard (indicative) price. Any pending offer is marked `superseded`
 * and kept in history. Moves booking to `awaiting_confirmation_payment`.
 */
export function buildStandardAcceptanceUpdate(
  b: Booking,
  actor: BookingActor,
  nowIso: string
): Partial<Booking> & { agreedAt: string; agreedVia: 'standard' } {
  if (actor !== 'driver') {
    throw new BookingRuleError('invalid_transition', 'Only the driver can accept at the standard price.');
  }
  assertNegotiationOpen(b);
  assertTransition(b.status, 'awaiting_confirmation_payment', actor);
  const price = getStandardAcceptancePrice(b);
  if (price === undefined) {
    throw new BookingRuleError('no_standard_price', 'This booking has no saved standard price to accept.');
  }

  const escrowFields = buildEscrowPendingFields(b, price, nowIso);
  const update: Partial<Booking> & { agreedAt: string; agreedVia: 'standard' } = {
    status: 'awaiting_confirmation_payment',
    agreedPrice: price,
    agreedAt: nowIso,
    agreedVia: 'standard',
    ...escrowFields,
    ...(b.haltAgreement ? { haltAgreement: { ...b.haltAgreement, lockedAtAcceptance: true } } : {}),
  };
  if (b.currentOffer?.status === 'pending') {
    const superseded: PriceOffer = { ...b.currentOffer, status: 'superseded' };
    update.currentOffer = superseded;
    update.negotiationHistory = replaceInHistory(b.negotiationHistory || [], superseded);
  }
  return update;
}

/**
 * Customer confirms the confirmation deposit (standard ₹210) (Test Mode Demo or replacement credit carryover):
 * moves `awaiting_confirmation_payment` -> `accepted`, sets `escrowStatus: 'held'`.
 */
export function buildDepositPaymentConfirmationUpdate(
  b: Booking,
  actorUid: string,
  input: {
    paymentMode: PaymentMode;
    paymentId: string;
    nowIso: string;
    enforceDeadline?: boolean;
  }
): Partial<Booking> {
  if (b.status !== 'awaiting_confirmation_payment') {
    throw new BookingRuleError(
      'invalid_status',
      `Deposit confirmation requires awaiting_confirmation_payment status (current: ${b.status}).`
    );
  }
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the booking customer can pay the confirmation deposit.');
  }
  const cleanPaymentId = (input.paymentId || '').trim();
  if (!cleanPaymentId) {
    throw new BookingRuleError('missing_payment_id', 'Payment reference ID is required.');
  }
  if (input.enforceDeadline !== false && b.paymentDeadlineAt) {
    const nowMs = Date.parse(input.nowIso);
    const deadlineMs = Date.parse(b.paymentDeadlineAt);
    if (!isNaN(nowMs) && !isNaN(deadlineMs) && nowMs > deadlineMs) {
      throw new BookingRuleError(
        'payment_window_expired',
        'The 30-minute confirmation payment window has expired.'
      );
    }
  }
  const {
    totalDeposit: deposit,
    platformFee: fee,
    driverSettlementAdvance: settlement,
  } = resolveBookingDepositBreakdown(b);
  const agreed = b.agreedPrice ?? getStandardAcceptancePrice(b) ?? settlement;

  return {
    status: 'accepted',
    escrowStatus: 'held',
    confirmationDepositAmount: deposit,
    platformFeeAmount: fee,
    driverSettlementAmount: settlement,
    collectFromCustomerAmount: b.collectFromCustomerAmount ?? Math.max(0, agreed - settlement),
    paymentMode: input.paymentMode,
    paymentId: cleanPaymentId,
    paidAt: input.nowIso,
    updatedAt: input.nowIso,
  };
}

export interface CancellationPolicyEvaluation {
  escrowStatus: EscrowStatus;
  refundAmount: number;
  driverCompensationAmount: number;
  platformFeeRetained: number;
  cancellationPolicyOutcome: CancellationPolicyOutcome;
  creditCarryoverEligible: boolean;
}

function parseScheduledStartMs(b: Pick<Booking, 'startDate' | 'date' | 'startTime'>): number | null {
  const parts = parseDateToParts(b.startDate || b.date || '');
  if (!parts) return null;
  // Trip times are Indian time, whatever timezone the phone is set to.
  const minutes = parseTimeToMinutes(b.startTime || '09:00 AM');
  return Date.UTC(parts.year, parts.month - 1, parts.day, 0, minutes) - IST_OFFSET_MS;
}

/**
 * Pure cancellation & escrow refund/forfeiture policy evaluator.
 *
 * - Driver cancels: the customer gets the whole deposit back, platform fee included.
 * - Customer cancels in the free window: the driver advance is refunded, the platform fee is kept.
 * - Customer cancels late: the advance goes to the driver, the platform fee is kept.
 *
 * Bookings confirmed before V2.5 were sold with a full refund in the free window, so they keep it.
 */
export function evaluateCancellationRefundPolicy(
  b: Partial<Booking>,
  actor: BookingActor,
  nowIso: string,
  options?: { isMidTripSafetyEscalation?: boolean }
): CancellationPolicyEvaluation {
  const deposit = b.confirmationDepositAmount ?? 0;
  const hasHeldDeposit =
    deposit > 0 &&
    (b.escrowStatus === 'held' || (!!b.paidAt && b.escrowStatus !== 'pending_payment'));

  if (
    !hasHeldDeposit ||
    b.status === 'requested' ||
    b.status === 'negotiating' ||
    b.status === 'awaiting_confirmation_payment'
  ) {
    return {
      escrowStatus: 'not_required',
      refundAmount: 0,
      driverCompensationAmount: 0,
      platformFeeRetained: 0,
      cancellationPolicyOutcome: 'no_payment_made',
      creditCarryoverEligible: false,
    };
  }

  const terms = resolveEscrowTerms(b.rateCardSnapshot ?? DEFAULT_STANDARD_RATE_CARD);
  const { platformFee: fee, driverSettlementAdvance: driverComp } = resolveBookingDepositBreakdown(b);
  const freeCancelFeeRetained = isLegacyDepositBooking(b) ? 0 : fee;

  // Driver cancellation always refunds 100% of deposit and marks replacement credit eligible
  if (actor === 'driver') {
    return {
      escrowStatus: 'refunded_to_customer',
      refundAmount: deposit,
      driverCompensationAmount: 0,
      platformFeeRetained: 0,
      cancellationPolicyOutcome: 'driver_cancelled_refund',
      creditCarryoverEligible: true,
    };
  }

  // Mid-trip cancellation (`in_progress`)
  if (b.status === 'in_progress') {
    if (options?.isMidTripSafetyEscalation) {
      return {
        escrowStatus: 'held_under_dispute',
        refundAmount: 0,
        driverCompensationAmount: 0,
        platformFeeRetained: 0,
        cancellationPolicyOutcome: 'mid_trip_safety_dispute',
        creditCarryoverEligible: false,
      };
    }
    return {
      escrowStatus: 'forfeited_to_driver',
      refundAmount: 0,
      driverCompensationAmount: driverComp,
      platformFeeRetained: fee,
      cancellationPolicyOutcome: 'mid_trip_mutual_settled',
      creditCarryoverEligible: false,
    };
  }

  // Pre-trip customer cancellation on `accepted` booking:
  const nowMs = Date.parse(nowIso);
  const startMs = parseScheduledStartMs({
    startDate: b.startDate,
    date: b.date || '',
    startTime: b.startTime || '09:00 AM',
  });
  const hoursUntilStart =
    startMs !== null && !isNaN(nowMs) ? (startMs - nowMs) / (1000 * 60 * 60) : -1;
  const paidMs = b.paidAt ? Date.parse(b.paidAt) : NaN;
  const minutesSincePaid =
    !isNaN(paidMs) && !isNaN(nowMs) ? (nowMs - paidMs) / (1000 * 60) : Infinity;

  if (hoursUntilStart >= terms.freeCancellationHours) {
    return {
      escrowStatus: 'refunded_to_customer',
      refundAmount: deposit - freeCancelFeeRetained,
      driverCompensationAmount: 0,
      platformFeeRetained: freeCancelFeeRetained,
      cancellationPolicyOutcome: 'free_cancel_over_8h',
      creditCarryoverEligible: false,
    };
  }

  if (
    minutesSincePaid >= 0 &&
    minutesSincePaid <= terms.sameDayGraceMinutes &&
    b.startConfirmation?.status !== 'pending'
  ) {
    return {
      escrowStatus: 'refunded_to_customer',
      refundAmount: deposit - freeCancelFeeRetained,
      driverCompensationAmount: 0,
      platformFeeRetained: freeCancelFeeRetained,
      cancellationPolicyOutcome: 'same_day_grace_15m',
      creditCarryoverEligible: false,
    };
  }

  return {
    escrowStatus: 'forfeited_to_driver',
    refundAmount: 0,
    driverCompensationAmount: driverComp,
    platformFeeRetained: fee,
    cancellationPolicyOutcome: 'late_cancel_forfeited',
    creditCarryoverEligible: false,
  };
}

export interface CancellationRefundBreakdown {
  customerRefundAmount: number;
  retainedPlatformFee: number;
  driverPayoutAmount: number;
  /** Customer cancelled early enough to get the driver advance back. */
  isFreeWindow: boolean;
  reasonCode: CancellationPolicyOutcome;
}

/**
 * Who gets what if this booking is cancelled now. Used by the cancellation dialogs; it reads the
 * same policy that `buildStatusUpdate` writes to Firestore, so the preview matches the outcome.
 */
export function calculateCancellationRefundBreakdown(
  booking: Partial<Booking>,
  cancelledBy: BookingActor,
  now: Date = new Date()
): CancellationRefundBreakdown {
  const policy = evaluateCancellationRefundPolicy(booking, cancelledBy, now.toISOString());
  return {
    customerRefundAmount: policy.refundAmount,
    retainedPlatformFee: policy.platformFeeRetained,
    driverPayoutAmount: policy.driverCompensationAmount,
    isFreeWindow:
      policy.cancellationPolicyOutcome === 'free_cancel_over_8h' ||
      policy.cancellationPolicyOutcome === 'same_day_grace_15m',
    reasonCode: policy.cancellationPolicyOutcome,
  };
}

/**
 * Status-only transitions (reject, cancel, start, complete). Acceptance uses the builders above;
 * `negotiating` is reached only through a proposal (buildProposalUpdate), never by status alone.
 */
export function buildStatusUpdate(
  b: Booking,
  to: BookingStatus,
  actor: BookingActor,
  nowIso: string
): Partial<Booking> {
  if (to === 'accepted' || to === 'awaiting_confirmation_payment') {
    return buildStandardAcceptanceUpdate(b, actor, nowIso);
  }
  if (to === 'negotiating') {
    throw new BookingRuleError(
      'invalid_transition',
      'Negotiation starts with a price proposal, not a status change.'
    );
  }
  assertTransition(b.status, to, actor);
  if (to === 'cancelled_by_customer' || to === 'cancelled_by_driver') {
    const evalRes = evaluateCancellationRefundPolicy(b, actor, nowIso);
    if (b.confirmationDepositAmount || b.escrowStatus) {
      return {
        status: to,
        escrowStatus: evalRes.escrowStatus,
        refundAmount: evalRes.refundAmount,
        driverCompensationAmount: evalRes.driverCompensationAmount,
        cancellationPolicyOutcome: evalRes.cancellationPolicyOutcome,
        ...(evalRes.creditCarryoverEligible ? { creditCarryoverEligible: true } : {}),
        updatedAt: nowIso,
      };
    }
  }
  return { status: to };
}

/**
 * Two-Party Trip Start & Completion Builders (Phase 4)
 */

export function buildTripStartRequest(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number },
  safety?: { handover: ValidPreTripHandover; selfieCapturedAt: string }
): Partial<Booking> {
  if (b.status !== 'accepted') {
    throw new BookingRuleError('invalid_status', `Trip can only be started from accepted status (current: ${b.status}).`);
  }
  if (actorUid !== b.driverId) {
    throw new BookingRuleError('not_driver', 'Only the assigned driver can request trip start.');
  }
  const startConfirmation: any = {
    status: 'pending',
    requestedBy: 'driver',
    requestedAt: nowIso,
  };
  if (location) startConfirmation.driverLocation = location;

  if (!safety) return { startConfirmation, updatedAt: nowIso };

  if (b.preTripHandover) {
    throw new BookingRuleError('handover_locked', 'The pre-trip handover was already submitted and is locked.');
  }
  const { driverStartSelfieUri, ...handover } = safety.handover;
  return {
    startConfirmation,
    driverStartSelfie: {
      photoUri: driverStartSelfieUri,
      capturedAt: safety.selfieCapturedAt,
      capturedBy: actorUid,
    },
    preTripHandover: { ...handover, submittedAt: nowIso, submittedBy: actorUid },
    updatedAt: nowIso,
  };
}

export function buildTripStartConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number },
  options?: { startOdometerKm?: number; handoverConfirmed?: boolean }
): Partial<Booking> {
  if (b.status !== 'accepted') {
    throw new BookingRuleError('invalid_status', `Trip can only be confirmed from accepted status (current: ${b.status}).`);
  }
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can confirm driver arrival and start the trip.');
  }
  if (b.startConfirmation?.status !== 'pending') {
    throw new BookingRuleError('no_start_request', 'Driver has not yet requested to start the trip.');
  }
  const startConfirmation: any = {
    ...b.startConfirmation,
    status: 'confirmed',
    confirmedBy: 'customer',
    confirmedAt: nowIso,
  };
  if (location) startConfirmation.customerLocation = location;

  if (b.preTripHandover && !options?.handoverConfirmed) {
    throw new BookingRuleError('handover_unconfirmed', 'Please confirm the handover details before starting the trip.');
  }

  // The reading locked in the driver's handover wins over anything passed by the caller.
  const rawStartOdo = b.preTripHandover?.startOdometerKm ?? options?.startOdometerKm;
  const startOdo =
    typeof rawStartOdo === 'number' && Number.isFinite(rawStartOdo) && rawStartOdo >= 0
      ? Math.round(rawStartOdo)
      : undefined;

  return {
    status: 'in_progress',
    startConfirmation,
    tripStartedAt: nowIso,
    ...(startOdo !== undefined ? { startOdometerKm: startOdo } : {}),
    ...(b.preTripHandover
      ? { preTripCustomerConfirmation: { confirmed: true, confirmedAt: nowIso, confirmedBy: actorUid } }
      : {}),
    updatedAt: nowIso,
  };
}

/** Customer locks the handover on a trip that started without that step (e.g. from an older app). */
export function buildPreTripCustomerConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string
): Partial<Booking> {
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can confirm the handover details.');
  }
  if (b.status !== 'in_progress' || !b.preTripHandover) {
    throw new BookingRuleError('invalid_status', 'There are no handover details to confirm on this trip.');
  }
  if (b.preTripCustomerConfirmation?.confirmed) {
    throw new BookingRuleError('handover_locked', 'The handover details are already confirmed.');
  }
  return {
    preTripCustomerConfirmation: { confirmed: true, confirmedAt: nowIso, confirmedBy: actorUid },
    updatedAt: nowIso,
  };
}

export function buildDriverSafeArrivalCheckIn(
  b: Booking,
  actorUid: string,
  nowIso: string,
  note?: string
): Partial<Booking> {
  if (actorUid !== b.driverId) {
    throw new BookingRuleError('not_driver', 'Only the assigned driver can check in.');
  }
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', 'Safe arrival check-in is only available during an active trip.');
  }
  if (b.driverSafeArrivalCheckIn) {
    throw new BookingRuleError('already_checked_in', 'Safe arrival was already checked in for this trip.');
  }
  const trimmed = note?.trim().slice(0, 200);
  return {
    driverSafeArrivalCheckIn: {
      checkedInAt: nowIso,
      checkedInBy: actorUid,
      ...(trimmed ? { note: trimmed } : {}),
    },
    updatedAt: nowIso,
  };
}

export function buildSafetyConcernReport(
  b: Booking,
  actorUid: string,
  details: string,
  nowIso: string,
  location?: { lat: number; lng: number }
): Partial<Booking> {
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can report a trip safety concern.');
  }
  const startConfirmation: any = {
    ...(b.startConfirmation || { requestedBy: 'driver', status: 'none' }),
    status: 'safety_concern',
    safetyConcernReported: true,
    safetyConcernDetails: details,
    safetyReportedAt: nowIso,
  };
  if (location) startConfirmation.customerLocation = location;

  return {
    startConfirmation,
    safetyConcernReported: true,
    safetyConcernDetails: details,
    safetyReportedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildTripCompletionRequest(
  b: Booking,
  actorUid: string,
  nowIso: string,
  details?: {
    odometerReading?: number;
    tollOrExtraCharges?: number;
    notes?: string;
    location?: { lat: number; lng: number };
    postTripHandover?: PostTripHandover;
  }
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Trip can only be completed from in_progress status (current: ${b.status}).`);
  }
  if (actorUid !== b.driverId) {
    throw new BookingRuleError('not_driver', 'Only the assigned driver can request trip completion.');
  }
  if (details?.odometerReading !== undefined) {
    if (!isFinite(details.odometerReading) || details.odometerReading < 0 || !Number.isInteger(details.odometerReading)) {
      throw new BookingRuleError('invalid_odometer', 'Odometer reading must be a non-negative integer.');
    }
  }
  if (details?.tollOrExtraCharges !== undefined) {
    if (!isFinite(details.tollOrExtraCharges) || details.tollOrExtraCharges < 0) {
      throw new BookingRuleError('invalid_extra_charges', 'Tolls and extra charges must be non-negative.');
    }
  }
  const completionConfirmation: any = {
    status: 'pending',
    requestedBy: 'driver',
    requestedAt: nowIso,
  };
  if (details?.odometerReading !== undefined) {
    completionConfirmation.odometerReading = details.odometerReading;
  } else if (details?.postTripHandover?.endOdometerKm !== undefined) {
    completionConfirmation.odometerReading = details.postTripHandover.endOdometerKm;
  }
  if (details?.tollOrExtraCharges !== undefined) {
    completionConfirmation.tollOrExtraCharges = Math.round(details.tollOrExtraCharges);
  }
  if (details?.notes && details.notes.trim()) {
    completionConfirmation.notes = details.notes.trim().slice(0, 200);
  }
  if (details?.location) completionConfirmation.driverLocation = details.location;

  return {
    completionConfirmation,
    ...(details?.postTripHandover ? { postTripHandover: details.postTripHandover } : {}),
    updatedAt: nowIso,
  };
}

/**
 * Split Mid-Trip Cancellation — Path A (Routine Early End):
 * Customer requests early end; trip remains `in_progress` until driver confirms.
 */
export function buildMidTripCancelRequest(
  b: Booking,
  actorUid: string,
  reason: string,
  nowIso: string
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Mid-trip cancel request only allowed in_progress (current: ${b.status}).`);
  }
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can request early trip end.');
  }
  const trimmedReason = (reason || '').trim();
  if (trimmedReason.length < 5) {
    throw new BookingRuleError('invalid_reason', 'Please provide a reason (at least 5 characters) for ending the trip early.');
  }
  return {
    midTripCancelRequest: {
      status: 'pending',
      reason: trimmedReason.slice(0, 300),
      requestedBy: 'customer',
      requestedAt: nowIso,
    },
    updatedAt: nowIso,
  };
}

/**
 * Split Mid-Trip Cancellation — Path A Driver Confirmation:
 * Driver confirms customer's pending early end request -> `cancelled_by_customer`.
 */
export function buildMidTripCancelConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Mid-trip cancel confirmation only allowed in_progress (current: ${b.status}).`);
  }
  if (actorUid !== b.driverId) {
    throw new BookingRuleError('not_driver', 'Only the assigned driver can confirm early trip termination.');
  }
  if (!b.midTripCancelRequest || b.midTripCancelRequest.status !== 'pending') {
    throw new BookingRuleError('no_cancel_request', 'There is no pending mid-trip cancellation request from the customer.');
  }
  const midTripEscrow =
    b.confirmationDepositAmount || b.escrowStatus
      ? evaluateCancellationRefundPolicy(b, 'customer', nowIso, {
          isMidTripSafetyEscalation: false,
        })
      : undefined;
  return {
    status: 'cancelled_by_customer',
    cancellationReason: b.midTripCancelRequest.reason,
    midTripCancelRequest: {
      ...b.midTripCancelRequest,
      status: 'confirmed',
      confirmedAt: nowIso,
    },
    ...(midTripEscrow
      ? {
          escrowStatus: midTripEscrow.escrowStatus,
          refundAmount: midTripEscrow.refundAmount,
          driverCompensationAmount: midTripEscrow.driverCompensationAmount,
          cancellationPolicyOutcome: midTripEscrow.cancellationPolicyOutcome,
        }
      : {}),
    updatedAt: nowIso,
  };
}

/**
 * Split Mid-Trip Cancellation — Path B (Safety / Rude Driver Escalation):
 * Unilaterally cancels immediately without waiting for driver confirmation,
 * freezes customer cancellation penalty pending admin review.
 */
export function buildMidTripSafetyEscalationCancel(
  b: Booking,
  actorUid: string,
  reason: string,
  nowIso: string
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Mid-trip safety escalation only allowed in_progress (current: ${b.status}).`);
  }
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can escalate and cancel an active trip.');
  }
  const trimmedReason = (reason || '').trim();
  if (trimmedReason.length < 10) {
    throw new BookingRuleError(
      'invalid_escalation_reason',
      'Please enter incident details (at least 10 characters) for safety escalation.'
    );
  }
  const midTripEscrow =
    b.confirmationDepositAmount || b.escrowStatus
      ? evaluateCancellationRefundPolicy(b, 'customer', nowIso, {
          isMidTripSafetyEscalation: true,
        })
      : undefined;
  return {
    status: 'cancelled_by_customer',
    cancellationReason: trimmedReason.slice(0, 500),
    safetyEscalation: true,
    cancellationPenaltyFrozen: true,
    ...(midTripEscrow
      ? {
          escrowStatus: midTripEscrow.escrowStatus,
          refundAmount: midTripEscrow.refundAmount,
          driverCompensationAmount: midTripEscrow.driverCompensationAmount,
          cancellationPolicyOutcome: midTripEscrow.cancellationPolicyOutcome,
        }
      : {}),
    updatedAt: nowIso,
  };
}

/**
 * Computes customer cancellation metrics while excluding trips whose cancellation
 * penalty was frozen due to a verified/escalated safety incident pending admin review.
 */
export function calculateCustomerCancellationMetrics(bookings: Booking[]): {
  totalTrips: number;
  penalizedCancellations: number;
  frozenCancellations: number;
  cancellationRatePercent: number;
} {
  const relevant = (bookings || []).filter(
    (b) => b.status === 'completed' || b.status === 'cancelled_by_customer'
  );
  const frozenCancellations = relevant.filter(
    (b) => b.status === 'cancelled_by_customer' && b.cancellationPenaltyFrozen === true
  ).length;
  const penalizedCancellations = relevant.filter(
    (b) => b.status === 'cancelled_by_customer' && b.cancellationPenaltyFrozen !== true
  ).length;
  const denominator = relevant.filter(
    (b) => !(b.status === 'cancelled_by_customer' && b.cancellationPenaltyFrozen === true)
  ).length;
  const cancellationRatePercent =
    denominator > 0 ? Math.round((penalizedCancellations / denominator) * 100) : 0;

  return {
    totalTrips: (bookings || []).length,
    penalizedCancellations,
    frozenCancellations,
    cancellationRatePercent,
  };
}

export function buildTripCompletionConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number },
  options?: {
    handoverSignOff?: {
      status: 'confirmed_ok' | 'issue_reported';
      note?: string;
      photoUri?: string;
    };
    finalSettlement?: FinalSettlementSnapshot;
  }
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Trip can only be confirmed from in_progress status (current: ${b.status}).`);
  }
  if (actorUid !== b.customerId) {
    throw new BookingRuleError('not_customer', 'Only the customer can confirm trip completion.');
  }
  if (b.completionConfirmation?.status !== 'pending') {
    throw new BookingRuleError('no_completion_request', 'Driver has not yet requested trip completion.');
  }
  const completionConfirmation: any = {
    ...b.completionConfirmation,
    status: 'confirmed',
    confirmedBy: 'customer',
    confirmedAt: nowIso,
  };
  if (location) completionConfirmation.customerLocation = location;

  let nextHandover: PostTripHandover | undefined;
  if (b.postTripHandover && options?.handoverSignOff) {
    nextHandover = {
      ...b.postTripHandover,
      customerSignOffStatus: options.handoverSignOff.status,
      customerRespondedAt: nowIso,
      ...(options.handoverSignOff.note?.trim()
        ? { customerIssueNote: options.handoverSignOff.note.trim().slice(0, 300) }
        : {}),
      ...(options.handoverSignOff.photoUri
        ? { customerIssuePhotoUri: options.handoverSignOff.photoUri }
        : {}),
    };
  }

  return {
    status: 'completed',
    completedAt: nowIso,
    completionConfirmation,
    ...(nextHandover ? { postTripHandover: nextHandover } : {}),
    ...(options?.finalSettlement ? { finalSettlement: options.finalSettlement } : {}),
    ...(b.escrowStatus === 'held'
      ? {
          escrowStatus: 'released_to_driver' as EscrowStatus,
          driverCompensationAmount: resolveBookingDepositBreakdown(b).driverSettlementAdvance,
        }
      : {}),
    updatedAt: nowIso,
  };
}
