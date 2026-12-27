import type { Booking, BookingMessage } from '../types';
import type { TranslationKey } from '../i18n/translations';
import { isBookingExpired } from './bookingLifecycleUtils';
import { getCanonicalBookingStatus } from './pricingUtils';
import { formatIsoToDisplay } from './scheduleUtils';
import { getEffectiveBookingPricing, resolveBookingStartEndIso } from './tripExtensionUtils';

/**
 * Pure rules for the two-phase booking chat.
 *
 * - `negotiation`: before the driver accepts. Fare offers are open.
 * - `coordination`: terms are locked. Logistics messages only.
 * - `closed`: the booking is over. Read-only history.
 *
 * `firestore.rules` (bookings/{id}/messages) enforces the same split on the server.
 */
export type ChatPhase = 'negotiation' | 'coordination' | 'closed';
export type ChatEntryButtonMode = 'negotiate' | 'coordinate' | 'history';
export type ChatRole = 'customer' | 'driver';

export const NEGOTIATION_LOCKED_CODE = 'negotiation_locked_after_accept';
export const CHAT_CLOSED_CODE = 'chat_closed';

/** `requested` is this app's stored value for a pending booking. */
const NEGOTIATION_STATUSES: readonly string[] = ['pending', 'requested', 'negotiating'];

/** Terms lock on acceptance, so the deposit-payment window already counts as coordination. */
const COORDINATION_STATUSES: readonly string[] = [
  'awaiting_payment',
  'awaiting_confirmation_payment',
  'accepted',
  'confirmed',
  'in_progress',
];

const TRIP_CONFIRMED_STATUSES: readonly string[] = ['accepted', 'confirmed', 'in_progress'];

/** Unknown or missing statuses are treated as closed, so nothing opens by accident. */
export function getChatPhase(bookingStatus?: string | null): ChatPhase {
  if (!bookingStatus) return 'closed';
  if (NEGOTIATION_STATUSES.includes(bookingStatus)) return 'negotiation';
  if (COORDINATION_STATUSES.includes(bookingStatus)) return 'coordination';
  return 'closed';
}

/** Must match validOffer() in firestore.rules. */
const MAX_OFFER_AMOUNT = 9_999_999;
export const MAX_OFFER_NOTE_LENGTH = 300;

/** A fare in whole rupees: 0.4 would round to a zero-rupee offer, so it is refused. */
export function isValidOfferAmount(amount: unknown): amount is number {
  return typeof amount === 'number' && Math.round(amount) >= 1 && Math.round(amount) <= MAX_OFFER_AMOUNT;
}

export function canSendFareOffer(bookingStatus?: string | null): boolean {
  return getChatPhase(bookingStatus) === 'negotiation';
}

export function canRespondToFareOffer(bookingStatus?: string | null): boolean {
  return getChatPhase(bookingStatus) === 'negotiation';
}

/**
 * Status to feed the helpers above from a booking on screen: legacy `negotiating` records with an
 * agreed price count as accepted, and a trip whose dates passed without starting is `expired`.
 */
export function resolveChatStatus(booking: Partial<Booking>, now: Date = new Date()): string {
  if (!booking.status) return 'expired';
  const status = getCanonicalBookingStatus({ ...booking, status: booking.status });
  return isBookingExpired({ ...booking, status }, now) ? 'expired' : status;
}

/** Message types that carry a live fare offer; `offer_accepted` only records the outcome. */
export function isFareOfferMessage(message: Pick<BookingMessage, 'type' | 'offerAmount'>): boolean {
  if (message.type === 'offer_accepted') return false;
  return (
    message.type === 'price_offer' ||
    message.type === 'offer_countered' ||
    message.type === 'offer_rejected' ||
    (message.offerAmount !== undefined && message.offerAmount !== null)
  );
}

export interface ConfirmedTermsSummary {
  /** False when the booking ended before any fare was agreed; there is nothing to pin then. */
  hasAgreedTerms: boolean;
  confirmedFare: number;
  /** Driver advance from the deposit: 200 on V2.5 bookings, the stored 190 on older ones. */
  advancePaid: number;
  /** False while the customer still has to pay the confirmation deposit. */
  isAdvancePaid: boolean;
  remainingBalance: number;
  /** False on cancelled trips, where refund rules replace the advance and balance. */
  showPaymentSplit: boolean;
  formattedDateRange: string;
  /** Translation key for the trip type. */
  tripTypeLabel: TranslationKey;
  isExtended: boolean;
  /** Whether the extension / live meter controls apply to this booking. */
  canExtendTrip: boolean;
}

export function buildConfirmedTermsSummary(
  booking: Partial<Booking>,
  now: Date = new Date()
): ConfirmedTermsSummary {
  const status = resolveChatStatus(booking, now);
  const pricing = getEffectiveBookingPricing(booking);
  // Trips that went ahead were accepted, even old records that never stored an agreed price.
  const wentAhead = getChatPhase(status) === 'coordination' || status === 'completed';

  const { startIso, endIso } = resolveBookingStartEndIso({
    startDate: booking.startDate,
    endDate: booking.endDate,
    date: booking.date ?? '',
  });
  const start = formatIsoToDisplay(startIso ?? booking.date ?? '');
  const formattedDateRange =
    startIso && endIso && endIso > startIso ? `${start} - ${formatIsoToDisplay(endIso)}` : start;

  // Overtime can raise the final bill, so a completed trip shows its settled balance.
  const settledBalance =
    status === 'completed' ? booking.finalSettlement?.balancePayableToDriver : undefined;

  return {
    hasAgreedTerms: pricing.isAgreed || wentAhead,
    confirmedFare: pricing.effectiveTotal,
    advancePaid: pricing.driverDepositAdvance,
    isAdvancePaid:
      pricing.driverDepositAdvance > 0 &&
      booking.escrowStatus !== 'pending_payment' &&
      status !== 'awaiting_payment' &&
      status !== 'awaiting_confirmation_payment',
    remainingBalance: settledBalance ?? pricing.remainingDirectBalance,
    showPaymentSplit: wentAhead,
    formattedDateRange,
    tripTypeLabel: booking.tripType === 'outstation' ? 'outstation' : 'localWithinCity',
    isExtended: pricing.hasExtensions || pricing.extensionAddedDays > 0,
    canExtendTrip: TRIP_CONFIRMED_STATUSES.includes(status),
  };
}

const QUICK_REPLIES: Record<ChatRole, readonly TranslationKey[]> = {
  customer: [
    'chatQr_customerParkedGate',
    'chatQr_customerCarColour',
    'chatQr_customerAskEta',
    'chatQr_customerBringLicence',
  ],
  driver: [
    'chatQr_driverOnMyWay',
    'chatQr_driverReached',
    'chatQr_driverAskGate',
    'chatQr_driverReadyOtp',
  ],
};

/** Translation keys of the logistics quick replies for one side of the chat. */
export function getCoordinationQuickReplies(role: ChatRole): readonly TranslationKey[] {
  return QUICK_REPLIES[role];
}

export function getChatEntryButtonMode(bookingStatus?: string | null): ChatEntryButtonMode {
  const phase = getChatPhase(bookingStatus);
  if (phase === 'negotiation') return 'negotiate';
  return phase === 'coordination' ? 'coordinate' : 'history';
}

const ENTRY_LABEL_KEYS: Record<ChatEntryButtonMode, TranslationKey> = {
  negotiate: 'chatAndNegotiate',
  coordinate: 'chatTripChat',
  history: 'chatViewHistory',
};

export function getChatEntryLabelKey(bookingStatus?: string | null): TranslationKey {
  return ENTRY_LABEL_KEYS[getChatEntryButtonMode(bookingStatus)];
}
