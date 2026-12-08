/**
 * Trusted server-side booking acceptance, schedule-locking, and negotiation (Admin SDK).
 * NOT DEPLOYED.
 *
 * Concurrency & Mutex Architecture:
 * - Deterministic Per-Driver Date Lock Documents:
 *   Every acceptance operation identifies all calendar dates touched by the booking
 *   (single-day, overnight crossing midnight, or multi-day spans).
 *   Within a single Firestore Admin SDK transaction, it performs transactional reads (tx.get)
 *   and writes (tx.set) on:
 *     drivers/{driverId}/schedule_locks/{YYYY-MM-DD}
 * - Concurrency Guarantee:
 *   Under Firestore's Optimistic Concurrency Control (OCC), if two concurrent transactions
 *   attempt to accept overlapping trips for the same driver, both transactions read and write
 *   the exact same schedule-lock document for that date. The first transaction to commit
 *   invalidates the read-set of the second transaction, forcing Firestore to automatically
 *   retry the second transaction. Upon retry, the second transaction reads the newly committed
 *   interval, detects the conflict, and aborts with an atomic schedule conflict error.
 *   This mathematically eliminates the phantom-read / write-skew race condition.
 *
 * Business Rules & Shared Modules:
 * - Uses shared pure state machine functions from src/utils/bookingStateMachine.ts
 * - Uses shared interval and overlap math from src/utils/scheduleUtils.ts
 */

import type { DocumentReference, Firestore, Transaction } from 'firebase-admin/firestore';
import type { Booking, BookingMessage, ScheduleBlock } from '../../src/types';
import {
  BookingActor,
  BookingRuleError,
  buildDepositPaymentConfirmationUpdate,
  buildOfferAcceptanceUpdate,
  buildOfferRejectionUpdate,
  buildProposalUpdate,
  buildStandardAcceptanceUpdate,
  isNegotiationOpen,
  occupiesDriverSchedule,
  resolveActor,
} from '../../src/utils/bookingStateMachine';
import {
  blockToInterval,
  bookingToInterval,
  hasIntervalOverlap,
  parseDateToParts,
  TimeInterval,
} from '../../src/utils/scheduleUtils';

export type HandlerErrorCode =
  | 'unauthenticated'
  | 'permission-denied'
  | 'failed-precondition'
  | 'invalid-argument'
  | 'not-found';

export class HandlerError extends Error {
  code: HandlerErrorCode;
  constructor(code: HandlerErrorCode, message: string) {
    super(message);
    this.name = 'HandlerError';
    this.code = code;
  }
}

export function toHandlerError(e: unknown): never {
  if (e instanceof HandlerError) throw e;
  if (e instanceof BookingRuleError) {
    const code: HandlerErrorCode =
      e.code === 'unauthenticated' ? 'unauthenticated'
        : e.code === 'not_participant' || e.code === 'role_mismatch' ? 'permission-denied'
          : e.code === 'invalid_amount' ? 'invalid-argument'
            : 'failed-precondition';
    throw new HandlerError(code, e.message);
  }
  throw e;
}

export const OVERLAP_REJECTION_REASON = 'Driver accepted another booking for this overlapping time slot';
export const CONFLICT_MESSAGE = 'This driver is no longer available for this time slot due to a scheduling conflict.';

export interface ScheduleLockInterval {
  bookingId: string;
  startMs: number;
  endMs: number;
  startTime: string;
  endTime: string;
  status: 'accepted' | 'in_progress';
}

export interface ScheduleLockDoc {
  driverId: string;
  date: string; // ISO YYYY-MM-DD
  activeIntervals: ScheduleLockInterval[];
  version: number;
  updatedAt: string;
}

/**
 * Returns an array of ISO date strings (YYYY-MM-DD) for every calendar date spanned by the interval.
 * Handles single-day, cross-midnight (e.g. 10 PM -> 6 AM), and multi-day trips.
 */
export function getDatesCoveredByInterval(interval: TimeInterval): string[] {
  const dates: string[] = [];
  const startParts = parseDateToParts(interval.startDate);
  const endParts = parseDateToParts(interval.endDate);
  if (!startParts || !endParts) {
    return [interval.startDate];
  }

  const current = new Date(Date.UTC(startParts.year, startParts.month - 1, startParts.day));
  const end = new Date(Date.UTC(endParts.year, endParts.month - 1, endParts.day));

  while (current <= end) {
    const y = current.getUTCFullYear();
    const m = String(current.getUTCMonth() + 1).padStart(2, '0');
    const d = String(current.getUTCDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates.length > 0 ? dates : [interval.startDate];
}

interface DriverSchedule {
  blocks: ScheduleBlock[];
  bookings: Booking[];
}

async function readBookingTx(tx: Transaction, ref: DocumentReference): Promise<Booking> {
  const snap = await tx.get(ref);
  if (!snap.exists) throw new HandlerError('not-found', 'Booking not found.');
  return { ...(snap.data() as Booking), id: snap.id };
}

async function readDriverScheduleTx(db: Firestore, tx: Transaction, driverId: string): Promise<DriverSchedule> {
  const [blocksSnap, bookingsSnap] = await Promise.all([
    tx.get(db.collection('blocks').where('driverId', '==', driverId)),
    tx.get(db.collection('bookings').where('driverId', '==', driverId)),
  ]);
  return {
    blocks: blocksSnap.docs.map((d) => ({ ...(d.data() as ScheduleBlock), id: d.id })),
    bookings: bookingsSnap.docs.map((d) => ({ ...(d.data() as Booking), id: d.id })),
  };
}

export function findScheduleConflict(b: Booking, schedule: DriverSchedule): string | null {
  const interval = bookingToInterval(b);
  for (const block of schedule.blocks) {
    if (block.bookingId === b.id) continue;
    if (hasIntervalOverlap(interval, blockToInterval(block))) return `block:${block.id}`;
  }
  for (const other of schedule.bookings) {
    if (other.id === b.id || !occupiesDriverSchedule(other)) continue;
    if (hasIntervalOverlap(interval, bookingToInterval(other))) return `booking:${other.id}`;
  }
  return null;
}

function overlappingOpenRequests(b: Booking, schedule: DriverSchedule): Booking[] {
  const interval = bookingToInterval(b);
  return schedule.bookings.filter(
    (other) =>
      other.id !== b.id &&
      (isNegotiationOpen(other) || other.status === 'awaiting_confirmation_payment') &&
      hasIntervalOverlap(interval, bookingToInterval(other))
  );
}

function notificationDoc(db: Firestore, data: Record<string, unknown>) {
  const ref = db.collection('notifications').doc();
  const bookingRefId = data.bookingId || data.relatedBookingId;
  return {
    ref,
    data: {
      id: ref.id,
      read: false,
      createdAt: new Date().toISOString(),
      ...data,
      ...(bookingRefId ? { bookingId: bookingRefId, relatedBookingId: bookingRefId } : {}),
    },
  };
}

function systemMessage(
  db: Firestore,
  bookingId: string,
  sender: { uid: string; role: BookingActor; name: string },
  text: string,
  type: BookingMessage['type'],
  offerAmount?: number
) {
  const ref = db.collection('bookings').doc(bookingId).collection('messages').doc();
  const message: BookingMessage = {
    id: ref.id,
    bookingId,
    senderId: sender.uid,
    senderRole: sender.role,
    senderName: sender.name,
    text,
    createdAt: new Date().toISOString(),
    type,
  };
  if (offerAmount !== undefined) message.offerAmount = offerAmount;
  return { ref, message };
}

/**
 * Commits acceptance with deterministic date-lock documents.
 * Guarantees OCC serialization on the driver's calendar dates.
 * Strictly performs WRITES ONLY (all reads must be executed prior to calling).
 */
function commitAcceptanceWithLock(
  db: Firestore,
  tx: Transaction,
  b: Booking,
  update: Partial<Booking>,
  schedule: DriverSchedule,
  interval: TimeInterval,
  spannedDates: string[],
  existingLockSnaps: Map<string, any>,
  nowIso: string
): string[] {
  const bookingRef = db.collection('bookings').doc(b.id);
  tx.update(bookingRef, update);

  // 1. Write deterministic BOOKED block
  tx.set(db.collection('blocks').doc(`booked_${b.id}`), {
    id: `booked_${b.id}`,
    driverId: b.driverId,
    type: 'BOOKED',
    date: b.date,
    startDate: interval.startDate,
    endDate: interval.endDate,
    startTime: b.startTime,
    endTime: interval.endTime,
    bookingId: b.id,
  });

  // 2. Update all deterministic per-driver date schedule-lock documents
  const newIntervalEntry: ScheduleLockInterval = {
    bookingId: b.id,
    startMs: interval.startMs,
    endMs: interval.endMs,
    startTime: interval.startTime,
    endTime: interval.endTime,
    status: 'accepted',
  };

  for (const date of spannedDates) {
    const lockRef = db.collection('drivers').doc(b.driverId).collection('schedule_locks').doc(date);
    const existingSnap = existingLockSnaps.get(date);
    const existingIntervals: ScheduleLockInterval[] = existingSnap && existingSnap.exists
      ? ((existingSnap.data() as ScheduleLockDoc).activeIntervals || []).filter((i) => i.bookingId !== b.id)
      : [];
    const currentVersion = existingSnap && existingSnap.exists ? (existingSnap.data() as ScheduleLockDoc).version || 0 : 0;

    const lockPayload: ScheduleLockDoc = {
      driverId: b.driverId,
      date,
      activeIntervals: [...existingIntervals, newIntervalEntry],
      version: currentVersion + 1,
      updatedAt: nowIso,
    };
    tx.set(lockRef, lockPayload);
  }

  // 3. Auto-reject overlapping open requests
  const accepted = { ...b, ...update } as Booking;
  const rejectedIds: string[] = [];
  for (const pending of overlappingOpenRequests(accepted, schedule)) {
    tx.update(db.collection('bookings').doc(pending.id), {
      status: 'rejected',
      rejectionReason: OVERLAP_REJECTION_REASON,
    });
    const n = notificationDoc(db, {
      recipientUid: pending.customerId,
      type: 'status_change',
      title: 'Booking Unavailable',
      message: `Driver accepted another trip that overlaps with your requested time on ${pending.date}.`,
      titleKey: 'notif_booking_unavailable_title',
      messageKey: 'notif_booking_unavailable_body',
      params: { date: pending.date },
      relatedBookingId: pending.id,
    });
    tx.set(n.ref, n.data);
    rejectedIds.push(pending.id);
  }

  return rejectedIds;
}

/**
 * Driver accepts booking at platform standard/indicative price.
 * Transitions booking to `awaiting_confirmation_payment` and opens the ₹200 deposit window.
 * Schedule locks and overlapping auto-rejections occur atomically once customer confirms deposit payment.
 */
export async function acceptAtStandardPrice(
  db: Firestore,
  callerUid: string | undefined,
  input: { bookingId: string }
): Promise<{ status?: string; agreedPrice: number; rejectedBookingIds: string[]; alreadyAccepted?: boolean }> {
  if (!input?.bookingId) throw new HandlerError('invalid-argument', 'bookingId is required.');
  if (!callerUid) throw new HandlerError('unauthenticated', 'User authentication is required to accept a booking.');

  try {
    return await db.runTransaction(async (tx) => {
      const nowIso = new Date().toISOString();
      const ref = db.collection('bookings').doc(input.bookingId);
      const b = await readBookingTx(tx, ref);

      // 1. Authorization: Only the assigned driver can accept
      if (b.driverId !== callerUid) {
        throw new HandlerError('permission-denied', 'Only the assigned driver can accept this booking.');
      }

      // 2. Idempotency guard: If already awaiting payment or accepted with agreedPrice, return cleanly
      if (
        (b.status === 'awaiting_confirmation_payment' || b.status === 'accepted') &&
        b.agreedPrice !== undefined &&
        b.agreedPrice !== null
      ) {
        return {
          status: b.status,
          agreedPrice: b.agreedPrice,
          rejectedBookingIds: [],
          alreadyAccepted: true,
        };
      }

      // 3. State Machine transition check
      if (b.status !== 'requested' && b.status !== 'negotiating') {
        throw new HandlerError('failed-precondition', `Booking is no longer awaiting acceptance (current status: ${b.status}).`);
      }

      // 4. Driver eligibility & suspension check
      const driverRef = db.collection('users').doc(b.driverId);
      const driverSnap = await tx.get(driverRef);
      if (!driverSnap.exists) {
        throw new HandlerError('failed-precondition', 'Driver profile could not be found.');
      }
      const driverData = driverSnap.data() || {};
      if (driverData.role !== 'driver') {
        throw new HandlerError('failed-precondition', 'Assigned user is not a registered driver.');
      }
      if (driverData.status === 'suspended' || driverData.verificationStatus === 'suspended') {
        throw new HandlerError('failed-precondition', 'This driver is currently suspended and ineligible to accept booking requests.');
      }

      // 5. Defense-in-depth schedule & date-lock conflict check (READ PHASE)
      const interval = bookingToInterval(b);
      const spannedDates = getDatesCoveredByInterval(interval);
      for (const date of spannedDates) {
        const lockRef = db.collection('drivers').doc(b.driverId).collection('schedule_locks').doc(date);
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists) {
          const lockDoc = lockSnap.data() as ScheduleLockDoc;
          for (const existing of lockDoc.activeIntervals || []) {
            if (existing.bookingId === b.id) continue;
            if (hasIntervalOverlap(interval, existing)) {
              throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
            }
          }
        }
      }

      const schedule = await readDriverScheduleTx(db, tx, b.driverId);
      if (findScheduleConflict(b, schedule)) {
        throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
      }

      // 6. Build standard acceptance update (-> awaiting_confirmation_payment)
      const actor = resolveActor(b, callerUid);
      const update = buildStandardAcceptanceUpdate(b, actor, nowIso);
      tx.update(ref, update);

      // 7. Notify customer to complete confirmation deposit
      const n = notificationDoc(db, {
        recipientUid: b.customerId,
        type: 'status_change',
        title: 'Booking Accepted — Pay Deposit to Confirm',
        message: `Driver accepted your booking for ${b.date}. Pay the ₹${update.confirmationDepositAmount ?? 200} confirmation deposit within 30 mins to lock your booking.`,
        titleKey: 'notif_booking_accepted_title',
        messageKey: 'notif_booking_accepted_body',
        params: { date: b.date },
        relatedBookingId: b.id,
      });
      tx.set(n.ref, n.data);

      return {
        status: update.status,
        agreedPrice: update.agreedPrice as number,
        rejectedBookingIds: [],
      };
    });
  } catch (e) {
    toHandlerError(e);
  }
}

/**
 * Counter-party responds to a negotiated price offer (accept or reject).
 * Accepting moves the booking to `awaiting_confirmation_payment` until the customer pays the deposit.
 */
export async function respondToOffer(
  db: Firestore,
  callerUid: string | undefined,
  input: { bookingId: string; response: 'accept' | 'reject'; offerId: string; actorName?: string }
): Promise<{ status: 'awaiting_confirmation_payment' | 'accepted' | 'rejected'; agreedPrice?: number; rejectedBookingIds?: string[]; alreadyAccepted?: boolean }> {
  if (!input?.bookingId || !input.offerId) {
    throw new HandlerError('invalid-argument', 'bookingId and offerId are required.');
  }
  if (!callerUid) throw new HandlerError('unauthenticated', 'User authentication required.');
  if (input.response !== 'accept' && input.response !== 'reject') {
    throw new HandlerError('invalid-argument', 'response must be "accept" or "reject".');
  }

  try {
    return await db.runTransaction(async (tx) => {
      const nowIso = new Date().toISOString();
      const ref = db.collection('bookings').doc(input.bookingId);
      const b = await readBookingTx(tx, ref);

      // Idempotency: if already awaiting payment or accepted
      if (
        (b.status === 'awaiting_confirmation_payment' || b.status === 'accepted') &&
        input.response === 'accept' &&
        b.agreedPrice !== undefined
      ) {
        return {
          status: b.status as 'awaiting_confirmation_payment' | 'accepted',
          agreedPrice: b.agreedPrice,
          rejectedBookingIds: [],
          alreadyAccepted: true,
        };
      }

      const actor = resolveActor(b, callerUid);
      const name = input.actorName || (actor === 'customer' ? 'Customer' : 'Driver');
      const recipientUid = actor === 'customer' ? b.driverId : b.customerId;

      // Handle Rejection
      if (input.response === 'reject') {
        const update = buildOfferRejectionUpdate(b, actor, input.offerId);
        tx.update(ref, update);
        const m = systemMessage(db, b.id, { uid: callerUid, role: actor, name }, `❌ ${name} declined the offer.`, 'offer_rejected');
        tx.set(m.ref, m.message);
        return { status: 'rejected' as const };
      }

      // Handle Offer Acceptance
      // 1. Driver eligibility check
      const driverRef = db.collection('users').doc(b.driverId);
      const driverSnap = await tx.get(driverRef);
      if (driverSnap.exists) {
        const dData = driverSnap.data() || {};
        if (dData.status === 'suspended' || dData.verificationStatus === 'suspended') {
          throw new HandlerError('failed-precondition', 'This driver is currently suspended and cannot accept trips.');
        }
      }

      // 2. Inspect deterministic date locks (READ PHASE)
      const interval = bookingToInterval(b);
      const spannedDates = getDatesCoveredByInterval(interval);
      for (const date of spannedDates) {
        const lockRef = db.collection('drivers').doc(b.driverId).collection('schedule_locks').doc(date);
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists) {
          const lockDoc = lockSnap.data() as ScheduleLockDoc;
          for (const existing of lockDoc.activeIntervals || []) {
            if (existing.bookingId === b.id) continue;
            if (hasIntervalOverlap(interval, existing)) {
              throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
            }
          }
        }
      }

      // 3. Defense-in-depth schedule check (READ PHASE)
      const schedule = await readDriverScheduleTx(db, tx, b.driverId);
      if (findScheduleConflict(b, schedule)) {
        throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
      }

      // 4. Build offer acceptance update (-> awaiting_confirmation_payment)
      const update = buildOfferAcceptanceUpdate(b, actor, nowIso, input.offerId);
      const agreedPrice = update.agreedPrice as number;
      const agreedDriverWage = update.agreedDriverWage ?? agreedPrice;
      tx.update(ref, update);

      // 5. System chat message & notification
      const acceptText =
        agreedDriverWage !== agreedPrice
          ? `🤝 ${name} accepted driver wage of ₹${agreedDriverWage}. Final agreed trip price (incl. allowances) is ₹${agreedPrice}. Awaiting ₹${update.confirmationDepositAmount ?? 200} confirmation deposit.`
          : `🤝 ${name} accepted the offer of ₹${agreedPrice}. Final agreed trip price is ₹${agreedPrice}. Awaiting ₹${update.confirmationDepositAmount ?? 200} confirmation deposit.`;
      const m = systemMessage(
        db,
        b.id,
        { uid: callerUid, role: actor, name },
        acceptText,
        'offer_accepted',
        agreedDriverWage
      );
      tx.set(m.ref, m.message);

      const n = notificationDoc(db, {
        recipientUid,
        type: 'offer_accepted',
        title: 'Offer Accepted! 🤝',
        message: `${name} accepted ₹${agreedPrice} for the trip on ${b.date}.`,
        titleKey: 'notif_offer_accepted_title',
        messageKey: 'notif_offer_accepted_body',
        params: { responderName: name, amount: agreedPrice, date: b.date },
        relatedBookingId: b.id,
      });
      tx.set(n.ref, n.data);

      return {
        status: 'awaiting_confirmation_payment' as const,
        agreedPrice,
        rejectedBookingIds: [],
      };
    });
  } catch (e) {
    toHandlerError(e);
  }
}

/**
 * Customer confirms the ₹200 confirmation deposit (Razorpay Test Mode or replacement credit carryover).
 * Atomically transitions booking to `accepted`, sets `escrowStatus: 'held'`, writes schedule locks,
 * creates the BOOKED block, and auto-rejects overlapping open requests for the driver.
 */
export async function confirmDepositPayment(
  db: Firestore,
  callerUid: string | undefined,
  input: {
    bookingId: string;
    paymentId: string;
    paymentMode: 'razorpay_test_demo' | 'replacement_credit_carryover';
    carriedOverFromBookingId?: string;
  }
): Promise<{ status: 'accepted'; agreedPrice: number; rejectedBookingIds: string[]; alreadyConfirmed?: boolean }> {
  if (!input?.bookingId || !input.paymentId) {
    throw new HandlerError('invalid-argument', 'bookingId and paymentId are required.');
  }
  if (!callerUid) throw new HandlerError('unauthenticated', 'User authentication required.');

  try {
    return await db.runTransaction(async (tx) => {
      const nowIso = new Date().toISOString();
      const ref = db.collection('bookings').doc(input.bookingId);
      const b = await readBookingTx(tx, ref);

      if (b.customerId !== callerUid) {
        throw new HandlerError('permission-denied', 'Only the customer can confirm the booking deposit.');
      }

      if (b.status === 'accepted' && b.escrowStatus === 'held') {
        return {
          status: 'accepted' as const,
          agreedPrice: b.agreedPrice ?? b.estimatedRate ?? 0,
          rejectedBookingIds: [],
          alreadyConfirmed: true,
        };
      }

      if (b.status !== 'awaiting_confirmation_payment') {
        throw new HandlerError(
          'failed-precondition',
          `Booking is not awaiting confirmation payment (current status: ${b.status}).`
        );
      }

      const interval = bookingToInterval(b);
      const spannedDates = getDatesCoveredByInterval(interval);

      const existingLockSnaps = new Map<string, any>();
      for (const date of spannedDates) {
        const lockRef = db.collection('drivers').doc(b.driverId).collection('schedule_locks').doc(date);
        const lockSnap = await tx.get(lockRef);
        existingLockSnaps.set(date, lockSnap);
        if (lockSnap.exists) {
          const lockDoc = lockSnap.data() as ScheduleLockDoc;
          for (const existing of lockDoc.activeIntervals || []) {
            if (existing.bookingId === b.id) continue;
            if (hasIntervalOverlap(interval, existing)) {
              throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
            }
          }
        }
      }

      const schedule = await readDriverScheduleTx(db, tx, b.driverId);
      if (findScheduleConflict(b, schedule)) {
        throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
      }

      const update = buildDepositPaymentConfirmationUpdate(b, callerUid, {
        paymentId: input.paymentId,
        paymentMode: input.paymentMode,
        nowIso,
      });
      if (input.carriedOverFromBookingId) {
        update.carriedOverFromBookingId = input.carriedOverFromBookingId;
      }

      const rejectedBookingIds = commitAcceptanceWithLock(
        db,
        tx,
        b,
        update,
        schedule,
        interval,
        spannedDates,
        existingLockSnaps,
        nowIso
      );

      const n = notificationDoc(db, {
        recipientUid: b.driverId,
        type: 'status_change',
        title: 'Booking Confirmed!',
        message: `Customer completed confirmation deposit for ${b.date}. Pickup details are now unlocked.`,
        titleKey: 'notif_booking_accepted_title',
        messageKey: 'notif_booking_accepted_body',
        params: { date: b.date },
        relatedBookingId: b.id,
      });
      tx.set(n.ref, n.data);

      return {
        status: 'accepted' as const,
        agreedPrice: b.agreedPrice ?? b.estimatedRate ?? 0,
        rejectedBookingIds,
      };
    });
  } catch (e) {
    toHandlerError(e);
  }
}

/**
 * Propose new price or counter-offer during open negotiation.
 */
export async function proposePrice(
  db: Firestore,
  callerUid: string | undefined,
  input: { bookingId: string; amount: number; note?: string; actorName?: string }
): Promise<{ offerId: string }> {
  if (!input?.bookingId) throw new HandlerError('invalid-argument', 'bookingId is required.');
  if (!callerUid) throw new HandlerError('unauthenticated', 'User authentication required.');

  try {
    return await db.runTransaction(async (tx) => {
      const nowIso = new Date().toISOString();
      const ref = db.collection('bookings').doc(input.bookingId);
      const b = await readBookingTx(tx, ref);
      const actor = resolveActor(b, callerUid);
      const name = input.actorName || (actor === 'customer' ? 'Customer' : 'Driver');
      const offerId = db.collection('_ids').doc().id;

      const update = buildProposalUpdate(b, {
        offerId,
        amount: Number(input.amount),
        actor,
        actorName: name,
        note: input.note,
        nowIso,
      });
      tx.update(ref, update);

      const amount = update.currentOffer!.amount;
      const m = systemMessage(
        db,
        b.id,
        { uid: callerUid, role: actor, name },
        `${name} proposed ₹${amount}${input.note ? ` (Note: ${input.note})` : ''}`,
        'price_offer',
        amount
      );
      tx.set(m.ref, m.message);

      const n = notificationDoc(db, {
        recipientUid: actor === 'customer' ? b.driverId : b.customerId,
        type: 'price_proposal',
        title: 'New Price Proposal',
        message: `${name} proposed ₹${amount} for the trip on ${b.date}.`,
        titleKey: 'notif_price_proposal_title',
        messageKey: 'notif_price_proposal_body',
        params: { proposedByName: name, amount, date: b.date },
        relatedBookingId: b.id,
      });
      tx.set(n.ref, n.data);

      return { offerId };
    });
  } catch (e) {
    toHandlerError(e);
  }
}
