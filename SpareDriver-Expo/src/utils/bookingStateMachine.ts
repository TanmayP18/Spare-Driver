import { Booking, BookingStatus, PriceOffer } from '../types';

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

const NEGOTIABLE_STATUSES: BookingStatus[] = ['requested', 'negotiating'];

/**
 * Allowed transitions: from → to → actors permitted to trigger it.
 * `requested|negotiating → accepted` is further restricted by the acceptance builders
 * (standard-rate acceptance: driver only; offer acceptance: the offer's counter-party only).
 */
const TRANSITIONS: Partial<Record<BookingStatus, Partial<Record<BookingStatus, BookingActor[]>>>> = {
  requested: {
    negotiating: ['customer', 'driver'],
    accepted: ['customer', 'driver'],
    rejected: ['driver'],
    cancelled_by_customer: ['customer'],
  },
  negotiating: {
    negotiating: ['customer', 'driver'],
    accepted: ['customer', 'driver'],
    rejected: ['driver'],
    cancelled_by_customer: ['customer'],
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
export function occupiesDriverSchedule(b: Pick<Booking, 'status' | 'agreedPrice'>): boolean {
  return (
    b.status === 'accepted' ||
    b.status === 'in_progress' ||
    (b.status === 'negotiating' && b.agreedPrice !== undefined && b.agreedPrice !== null)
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
  if (!input.amount || !isFinite(input.amount) || input.amount <= 0) {
    throw new BookingRuleError('invalid_amount', 'Offer amount must be a positive number.');
  }

  const offer: PriceOffer = {
    id: input.offerId,
    bookingId: b.id,
    amount: Math.round(input.amount),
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

/** Counter-party accepts the pending offer: sets agreedPrice and moves to `accepted`. */
export function buildOfferAcceptanceUpdate(
  b: Booking,
  actor: BookingActor,
  nowIso: string,
  expectedOfferId?: string
): Partial<Booking> & { agreedAt: string; agreedVia: 'negotiated' } {
  const offer = assertRespondableOffer(b, actor, expectedOfferId);
  assertTransition(b.status, 'accepted', actor);
  const accepted: PriceOffer = { ...offer, status: 'accepted' };
  return {
    status: 'accepted',
    agreedPrice: offer.amount,
    agreedAt: nowIso,
    agreedVia: 'negotiated',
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
 * and kept in history.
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
  assertTransition(b.status, 'accepted', actor);
  const price = getStandardAcceptancePrice(b);
  if (price === undefined) {
    throw new BookingRuleError('no_standard_price', 'This booking has no saved standard price to accept.');
  }

  const update: Partial<Booking> & { agreedAt: string; agreedVia: 'standard' } = {
    status: 'accepted',
    agreedPrice: price,
    agreedAt: nowIso,
    agreedVia: 'standard',
  };
  if (b.currentOffer?.status === 'pending') {
    const superseded: PriceOffer = { ...b.currentOffer, status: 'superseded' };
    update.currentOffer = superseded;
    update.negotiationHistory = replaceInHistory(b.negotiationHistory || [], superseded);
  }
  return update;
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
  if (to === 'accepted') {
    return buildStandardAcceptanceUpdate(b, actor, nowIso);
  }
  if (to === 'negotiating') {
    throw new BookingRuleError(
      'invalid_transition',
      'Negotiation starts with a price proposal, not a status change.'
    );
  }
  assertTransition(b.status, to, actor);
  return { status: to };
}

/**
 * Two-Party Trip Start & Completion Builders (Phase 4)
 */

export function buildTripStartRequest(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number }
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

  return {
    startConfirmation,
    updatedAt: nowIso,
  };
}

export function buildTripStartConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number }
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

  return {
    status: 'in_progress',
    startConfirmation,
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
  details?: { odometerReading?: number; tollOrExtraCharges?: number; location?: { lat: number; lng: number } }
): Partial<Booking> {
  if (b.status !== 'in_progress') {
    throw new BookingRuleError('invalid_status', `Trip can only be completed from in_progress status (current: ${b.status}).`);
  }
  if (actorUid !== b.driverId) {
    throw new BookingRuleError('not_driver', 'Only the assigned driver can request trip completion.');
  }
  const completionConfirmation: any = {
    status: 'pending',
    requestedBy: 'driver',
    requestedAt: nowIso,
  };
  if (details?.odometerReading !== undefined) completionConfirmation.odometerReading = details.odometerReading;
  if (details?.tollOrExtraCharges !== undefined) completionConfirmation.tollOrExtraCharges = details.tollOrExtraCharges;
  if (details?.location) completionConfirmation.driverLocation = details.location;

  return {
    completionConfirmation,
    updatedAt: nowIso,
  };
}

export function buildTripCompletionConfirmation(
  b: Booking,
  actorUid: string,
  nowIso: string,
  location?: { lat: number; lng: number }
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

  return {
    status: 'completed',
    completionConfirmation,
    updatedAt: nowIso,
  };
}
