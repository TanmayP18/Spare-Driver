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
    (other) => other.id !== b.id && isNegotiationOpen(other) && hasIntervalOverlap(interval, bookingToInterval(other))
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
 * Atomically locks the driver's schedule-lock documents across all touched dates.
 */
export async function acceptAtStandardPrice(
  db: Firestore,
  callerUid: string | undefined,
  input: { bookingId: string }
): Promise<{ agreedPrice: number; rejectedBookingIds: string[]; alreadyAccepted?: boolean }> {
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

      // 2. Idempotency guard: If already accepted with an established agreedPrice, return cleanly
      if (b.status === 'accepted' && b.agreedPrice !== undefined && b.agreedPrice !== null) {
        return { agreedPrice: b.agreedPrice, rejectedBookingIds: [], alreadyAccepted: true };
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

      // 5. Compute TimeInterval and all spanned calendar dates
      const interval = bookingToInterval(b);
      const spannedDates = getDatesCoveredByInterval(interval);

      // 6. Deterministic Lock Inspection: Read schedule lock for EVERY touched date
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

      // 7. General schedule & blocks check (defense-in-depth)
      const schedule = await readDriverScheduleTx(db, tx, b.driverId);
      if (findScheduleConflict(b, schedule)) {
        throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
      }

      // 8. Build standard acceptance update
      const actor = resolveActor(b, callerUid);
      const update = buildStandardAcceptanceUpdate(b, actor, nowIso);

      // 9. Commit acceptance with lock documents (WRITES ONLY)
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

      // 10. Notify customer of acceptance
      const n = notificationDoc(db, {
        recipientUid: b.customerId,
        type: 'status_change',
        title: 'Booking Accepted',
        message: `Driver has accepted your booking for ${b.date}.`,
        titleKey: 'notif_booking_accepted_title',
        messageKey: 'notif_booking_accepted_body',
        params: { date: b.date },
        relatedBookingId: b.id,
      });
      tx.set(n.ref, n.data);

      return { agreedPrice: update.agreedPrice as number, rejectedBookingIds };
    });
  } catch (e) {
    toHandlerError(e);
  }
}

/**
 * Counter-party responds to a negotiated price offer (accept or reject).
 * When accepting, atomically locks schedule-lock documents across all touched dates.
 */
export async function respondToOffer(
  db: Firestore,
  callerUid: string | undefined,
  input: { bookingId: string; response: 'accept' | 'reject'; offerId: string; actorName?: string }
): Promise<{ status: 'accepted' | 'rejected'; agreedPrice?: number; rejectedBookingIds?: string[]; alreadyAccepted?: boolean }> {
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

      // Idempotency: if already accepted
      if (b.status === 'accepted' && input.response === 'accept' && b.agreedPrice !== undefined) {
        return { status: 'accepted' as const, agreedPrice: b.agreedPrice, rejectedBookingIds: [], alreadyAccepted: true };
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
      // 1. Driver eligibility check if driver is the party
      const driverRef = db.collection('users').doc(b.driverId);
      const driverSnap = await tx.get(driverRef);
      if (driverSnap.exists) {
        const dData = driverSnap.data() || {};
        if (dData.status === 'suspended' || dData.verificationStatus === 'suspended') {
          throw new HandlerError('failed-precondition', 'This driver is currently suspended and cannot accept trips.');
        }
      }

      // 2. Compute interval and spanned dates
      const interval = bookingToInterval(b);
      const spannedDates = getDatesCoveredByInterval(interval);

      // 3. Inspect deterministic date locks (READ PHASE)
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

      // 4. Defense-in-depth schedule check (READ PHASE)
      const schedule = await readDriverScheduleTx(db, tx, b.driverId);
      if (findScheduleConflict(b, schedule)) {
        throw new HandlerError('failed-precondition', CONFLICT_MESSAGE);
      }

      // 5. Build offer acceptance update
      const update = buildOfferAcceptanceUpdate(b, actor, nowIso, input.offerId);
      const agreedPrice = update.agreedPrice as number;

      // 6. Commit acceptance with lock documents (WRITES ONLY)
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

      // 7. System chat message & notification
      const m = systemMessage(
        db,
        b.id,
        { uid: callerUid, role: actor, name },
        `🤝 ${name} accepted the offer of ₹${agreedPrice}. Final agreed trip price is ₹${agreedPrice}.`,
        'offer_accepted',
        agreedPrice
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

      return { status: 'accepted' as const, agreedPrice, rejectedBookingIds };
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
