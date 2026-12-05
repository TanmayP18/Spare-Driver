/**
 * Firebase v2 Callable Cloud Functions for trusted server-side booking acceptance,
 * atomic schedule-locking, and price negotiation.
 * NOT DEPLOYED.
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import * as handlers from './bookingHandlers';

initializeApp();

async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof handlers.HandlerError) {
      throw new HttpsError(e.code, e.message);
    }
    throw new HttpsError('internal', 'Unexpected error while processing the booking.');
  }
}

/**
 * Callable Function: Driver accepts booking at platform standard / indicative rate.
 * Uses atomic schedule-lock documents to eliminate concurrent acceptance race conditions.
 */
export const acceptBookingAtStandardPrice = onCall((request) =>
  run(() => handlers.acceptAtStandardPrice(getFirestore(), request.auth?.uid, request.data))
);

/**
 * Callable Function: Propose price or counter-offer during negotiation.
 */
export const proposeBookingPrice = onCall((request) =>
  run(() => handlers.proposePrice(getFirestore(), request.auth?.uid, request.data))
);

/**
 * Callable Function: Accept or decline a pending negotiated price offer.
 */
export const respondToBookingOffer = onCall((request) =>
  run(() => handlers.respondToOffer(getFirestore(), request.auth?.uid, request.data))
);
