import { getAuth } from '@react-native-firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import {
  Booking,
  CustomerCautionTag,
  CustomerPositiveTag,
  CustomerReputationSummary,
  CustomerReview,
} from '../types';
import { TripCreditService } from './tripCreditService';
import {
  CUSTOMER_CAUTION_TAGS,
  CUSTOMER_POSITIVE_TAGS,
  MIN_REVIEW_ACTIVE_TRIP_MINUTES,
  computeCustomerReputationSummary,
  getActiveTripDurationMinutes,
  isSelfBooking,
  isTripEligibleForReviewAndReputation,
} from '../utils/twoWayReviewUtils';

export interface SubmitDriverCustomerReviewInput {
  bookingId: string;
  rating: number;
  positiveTags?: CustomerPositiveTag[];
  cautionTags?: CustomerCautionTag[];
  privateAdminNote?: string;
  avoidCustomer?: boolean;
  minTripMinutes?: number;
}

export const avoidPairDocId = (driverId: string, customerId: string) =>
  `${driverId}_${customerId}`;

export const TwoWayReviewService = {
  /**
   * Driver submits an informational rating of the customer for a completed, >= 4h trip.
   * - `customer_reviews/{bookingId}` NEVER contains `privateAdminNote`.
   * - `customer_review_notes/{bookingId}` is readable ONLY by Admin.
   * - `driver_avoid_pairs/{driverId}_{customerId}` is written silently when `avoidCustomer && rating <= 2`
   *   (zero notification sent to the customer).
   */
  submitDriverCustomerReview: async (
    input: SubmitDriverCustomerReviewInput
  ): Promise<CustomerReview> => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new Error('User must be signed in.');
    if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new Error('Rating must be between 1 and 5.');
    }

    const db = getFirestore();
    const bookingRef = doc(db, 'bookings', input.bookingId);
    const bookingSnap = await getDoc(bookingRef);
    if (!bookingSnap.exists()) throw new Error('Booking not found.');
    const booking = { ...bookingSnap.data(), id: bookingSnap.id } as Booking;

    if (booking.driverId !== uid) {
      throw new Error('Only the assigned driver can rate this customer.');
    }
    if (isSelfBooking(booking)) {
      throw new Error('Self-bookings cannot be reviewed.');
    }
    if (!isTripEligibleForReviewAndReputation(booking, input.minTripMinutes ?? MIN_REVIEW_ACTIVE_TRIP_MINUTES)) {
      throw new Error('This trip did not meet the minimum 4-hour active duration for reviews.');
    }

    const reviewRef = doc(db, 'customer_reviews', input.bookingId);
    const existing = await getDoc(reviewRef);
    if (existing.exists()) {
      throw new Error('You have already rated this customer for this trip.');
    }

    const nowIso = new Date().toISOString();
    const tripCompletedAt =
      booking.completedAt || booking.completionConfirmation?.confirmedAt || booking.updatedAt || nowIso;
    const tripDurationMinutes = getActiveTripDurationMinutes(booking);

    const safePositive = (input.positiveTags || []).filter((t) =>
      CUSTOMER_POSITIVE_TAGS.includes(t)
    );
    const safeCaution = (input.cautionTags || []).filter((t) =>
      CUSTOMER_CAUTION_TAGS.includes(t)
    );

    const reviewDoc: CustomerReview = {
      id: input.bookingId,
      bookingId: input.bookingId,
      customerId: booking.customerId,
      driverId: uid,
      rating: Math.round(input.rating),
      positiveTags: Array.from(new Set(safePositive)),
      cautionTags: Array.from(new Set(safeCaution)),
      tripCompletedAt,
      ...(tripDurationMinutes !== null ? { tripDurationMinutes } : {}),
      createdAt: nowIso,
    };

    // Explicitly NO privateAdminNote in customer_reviews!
    await setDoc(reviewRef, reviewDoc);

    const cleanNote = input.privateAdminNote?.trim();
    if (cleanNote) {
      await setDoc(doc(db, 'customer_review_notes', input.bookingId), {
        bookingId: input.bookingId,
        customerId: booking.customerId,
        driverId: uid,
        note: cleanNote.slice(0, 500),
        createdAt: nowIso,
      });
    }

    if (input.avoidCustomer && reviewDoc.rating <= 2) {
      await TwoWayReviewService.setDriverAvoidCustomer(uid, booking.customerId, true);
    }

    return reviewDoc;
  },

  getDriverReviewForBooking: async (bookingId: string): Promise<CustomerReview | null> => {
    if (!bookingId) return null;
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'customer_reviews', bookingId));
      return snap.exists() ? (snap.data() as CustomerReview) : null;
    } catch {
      return null;
    }
  },

  getCustomerReviewForBooking: async (
    bookingId: string,
    customerId: string
  ): Promise<boolean> => {
    if (!bookingId || !customerId) return false;
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'reviews', `${bookingId}_${customerId}`));
      return snap.exists();
    } catch {
      return false;
    }
  },

  getCustomerReviewsForCustomer: async (customerId: string): Promise<CustomerReview[]> => {
    if (!customerId) return [];
    try {
      const db = getFirestore();
      const snap = await getDocs(
        query(collection(db, 'customer_reviews'), where('customerId', '==', customerId))
      );
      return snap.docs.map((d) => d.data() as CustomerReview);
    } catch {
      return [];
    }
  },

  getCustomerReputationSummary: async (
    customerId: string
  ): Promise<CustomerReputationSummary> => {
    if (!customerId) {
      return {
        averageRating: null,
        ratedTripsCount: 0,
        completedTripsCount: 0,
        positiveTags: [],
        visibleCautionTags: [],
      };
    }
    try {
      const db = getFirestore();
      const currentUid = getAuth().currentUser?.uid;
      const canListCustomerBookings = currentUid === customerId;
      const [custReviewsSnap, custWrittenSnap, bookingsSnap, credits] = await Promise.all([
        getDocs(query(collection(db, 'customer_reviews'), where('customerId', '==', customerId))),
        // These two only refine the summary, so a failure here must not hide the rating itself.
        getDocs(query(collection(db, 'reviews'), where('reviewerUid', '==', customerId))).catch(() => null),
        canListCustomerBookings
          ? getDocs(query(collection(db, 'bookings'), where('customerId', '==', customerId))).catch(() => null)
          : Promise.resolve(null),
        TripCreditService.getTotals([customerId]).catch(() => null),
      ]);

      const custReviews = custReviewsSnap.docs.map((d) => d.data() as CustomerReview);
      const reviewedIds = new Set(
        (custWrittenSnap?.docs ?? []).map((d) => String(d.data()?.bookingId || '')).filter(Boolean)
      );
      const bookings = bookingsSnap
        ? bookingsSnap.docs.map((d) => ({ ...d.data(), id: d.id }) as Booking)
        : [];

      // Drivers cannot list a customer's bookings, so trips are proven by reviews and trip credits.
      const reviewedTrips = new Set([
        ...custReviews.filter((r) => r.driverId !== customerId).map((r) => r.bookingId),
        ...reviewedIds,
      ]);
      const ownTrips = bookings.filter((b) => b.status === 'completed' && !isSelfBooking(b));
      if (canListCustomerBookings) TripCreditService.syncOwn(customerId, 'customer', ownTrips);

      return {
        ...computeCustomerReputationSummary(customerId, custReviews, bookings, new Date(), {
          customerReviewedBookingIds: reviewedIds,
        }),
        provenTripsCount: Math.max(reviewedTrips.size, credits?.get(customerId)?.total ?? 0, ownTrips.length),
      };
    } catch {
      return {
        averageRating: null,
        ratedTripsCount: 0,
        completedTripsCount: 0,
        positiveTags: [],
        visibleCautionTags: [],
      };
    }
  },

  /** Silently marks or unmarks a customer so their future requests never appear to this driver. */
  setDriverAvoidCustomer: async (
    driverId: string,
    customerId: string,
    avoid: boolean
  ): Promise<void> => {
    if (!driverId || !customerId || driverId === customerId) return;
    const db = getFirestore();
    const ref = doc(db, 'driver_avoid_pairs', avoidPairDocId(driverId, customerId));
    if (avoid) {
      await setDoc(ref, {
        driverId,
        customerId,
        createdAt: new Date().toISOString(),
      });
    } else {
      await deleteDoc(ref);
    }
  },

  getDriverAvoidedCustomerIds: async (driverId: string): Promise<Set<string>> => {
    if (!driverId) return new Set();
    try {
      const db = getFirestore();
      const snap = await getDocs(
        query(collection(db, 'driver_avoid_pairs'), where('driverId', '==', driverId))
      );
      return new Set(snap.docs.map((d) => String(d.data()?.customerId || '')).filter(Boolean));
    } catch {
      return new Set();
    }
  },

  /** With `strict`, a failed read throws instead of looking like "nobody avoids this customer". */
  getCustomerAvoidedByDriverIds: async (
    customerId: string,
    options: { strict?: boolean } = {}
  ): Promise<Set<string>> => {
    if (!customerId) return new Set();
    try {
      const db = getFirestore();
      const snap = await getDocs(
        query(collection(db, 'driver_avoid_pairs'), where('customerId', '==', customerId))
      );
      return new Set(snap.docs.map((d) => String(d.data()?.driverId || '')).filter(Boolean));
    } catch (e) {
      if (options.strict) throw e;
      return new Set();
    }
  },
};
