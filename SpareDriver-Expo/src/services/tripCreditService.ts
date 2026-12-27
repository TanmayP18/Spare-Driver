import { collection, doc, getDocs, getFirestore, query, setDoc, where } from '@react-native-firebase/firestore';
import { Booking } from '../types';
import { OUTSTATION_MIN_LOCAL_TRIPS, isEligibleLocalTrip } from '../utils/outstationGateUtils';
import { LOYAL_RIDER_MIN_COMPLETED_TRIPS } from '../utils/retentionAndLoyaltyUtils';
import { isSelfBooking } from '../utils/twoWayReviewUtils';

/**
 * Publicly readable proof of completed trips.
 *
 * Bookings are private to their two parties, so a customer cannot count a driver's trips (or the
 * reverse). Each user publishes `trip_credits/{bookingId}_{uid}` for their own completed bookings.
 * firestore.rules checks every credit against the real booking, so none can be invented, and the
 * credit names neither the other party nor the route. Only as many as the trust gates need are
 * written, which keeps reads small on the Spark plan.
 */
export interface TripCredit {
  uid: string;
  bookingId: string;
  role: 'driver' | 'customer';
  countsAsLocal: boolean;
  createdAt: string;
}

export interface TripCreditTotals {
  total: number;
  local: number;
}

const IN_QUERY_LIMIT = 30;

/**
 * Last sync per user. Home screens start several at once, and credits are write-once in
 * firestore.rules, so overlapping syncs would try to publish the same credit twice and be denied.
 */
const syncQueue = new Map<string, Promise<void>>();

/** Chooses which completed bookings still need a credit. Pure; exported for tests. */
export function selectCreditsToPublish(
  uid: string,
  role: TripCredit['role'],
  bookings: Booking[],
  existing: Pick<TripCredit, 'bookingId' | 'countsAsLocal'>[]
): Pick<TripCredit, 'bookingId' | 'countsAsLocal'>[] {
  const published = new Set(existing.map((c) => c.bookingId));
  const open = bookings.filter(
    (b) =>
      b.status === 'completed' &&
      (role === 'driver' ? b.driverId : b.customerId) === uid &&
      !isSelfBooking(b) &&
      !published.has(b.id)
  );
  if (role === 'customer') {
    return open
      .slice(0, Math.max(0, LOYAL_RIDER_MIN_COMPLETED_TRIPS - existing.length))
      .map((b) => ({ bookingId: b.id, countsAsLocal: false }));
  }
  const missingLocal = OUTSTATION_MIN_LOCAL_TRIPS - existing.filter((c) => c.countsAsLocal).length;
  const local = open
    .filter((b) => isEligibleLocalTrip(b, uid))
    .slice(0, Math.max(0, missingLocal))
    .map((b) => ({ bookingId: b.id, countsAsLocal: true }));
  if (local.length > 0 || existing.length > 0) return local;
  // One non-local credit shows that real bookings exist, so the seeded trip count no longer applies.
  return open.slice(0, 1).map((b) => ({ bookingId: b.id, countsAsLocal: false }));
}

/** Reads the user's published credits and writes the missing ones. Never throws. */
async function publishMissing(uid: string, role: TripCredit['role'], bookings: Booking[]): Promise<void> {
  try {
    if (!bookings.some((b) => b.status === 'completed')) return;
    const db = getFirestore();
    const snap = await getDocs(query(collection(db, 'trip_credits'), where('uid', '==', uid)));
    const missing = selectCreditsToPublish(uid, role, bookings, snap.docs.map((d) => d.data() as TripCredit));
    await Promise.all(
      missing.map(({ bookingId, countsAsLocal }) => {
        const credit: TripCredit = { uid, bookingId, role, countsAsLocal, createdAt: new Date().toISOString() };
        return setDoc(doc(db, 'trip_credits', `${bookingId}_${uid}`), credit);
      })
    );
  } catch (e) {
    console.warn('Trip credits not synced:', e);
  }
}

export const TripCreditService = {
  /** Credit totals per user. Users without credits are absent from the map. */
  getTotals: async (uids: string[]): Promise<Map<string, TripCreditTotals>> => {
    const ids = Array.from(new Set(uids.filter(Boolean)));
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += IN_QUERY_LIMIT) chunks.push(ids.slice(i, i + IN_QUERY_LIMIT));
    const snaps = await Promise.all(
      chunks.map((chunk) => getDocs(query(collection(getFirestore(), 'trip_credits'), where('uid', 'in', chunk))))
    );
    const totals = new Map<string, TripCreditTotals>();
    for (const snap of snaps) {
      for (const d of snap.docs) {
        const credit = d.data() as TripCredit;
        const current = totals.get(credit.uid) ?? { total: 0, local: 0 };
        current.total += 1;
        if (credit.countsAsLocal === true) current.local += 1;
        totals.set(credit.uid, current);
      }
    }
    return totals;
  },

  /** Publishes missing credits for the signed-in user's own completed bookings. Never throws. */
  syncOwn: (uid: string, role: TripCredit['role'], bookings: Booking[]): Promise<void> => {
    const next = (syncQueue.get(uid) ?? Promise.resolve()).then(() => publishMissing(uid, role, bookings));
    syncQueue.set(uid, next);
    return next;
  },
};
