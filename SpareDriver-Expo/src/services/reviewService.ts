import { getFirestore, collection, doc, setDoc, query, where, getDocs, runTransaction } from '@react-native-firebase/firestore';
import { Review, Booking, CustomerSkillEndorsementTag, CustomerEtiquetteFlag } from '../types';
import { getAuth } from '@react-native-firebase/auth';
import {
  getActiveTripDurationMinutes,
  isSelfBooking,
  isTripEligibleForReviewAndReputation,
} from '../utils/twoWayReviewUtils';
import { loadDriverReviewFeeds } from './driverRatingService';

export const ReviewService = {
  submitReview: async (
    bookingId: string,
    rating: number,
    reviewText: string,
    customerReferenceConsent: boolean = false,
    extras?: {
      skillTags?: CustomerSkillEndorsementTag[];
      etiquetteFlags?: CustomerEtiquetteFlag[];
    }
  ): Promise<Review> => {
    if (rating < 1 || rating > 5) throw new Error("Rating must be between 1 and 5.");
    const db = getFirestore();
    const auth = getAuth();
    const reviewerUid = auth.currentUser?.uid;
    if (!reviewerUid) throw new Error("Unauthenticated user cannot submit review.");

    try {
      const reviewResult = await runTransaction(db, async (transaction) => {
        // 1. Verify booking
        const bookingRef = doc(db, 'bookings', bookingId);
        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists()) throw new Error("Booking does not exist.");
        const booking = bookingSnap.data() as Booking;

        if (booking.status !== 'completed') throw new Error("Only completed bookings can be reviewed.");
        if (booking.customerId !== reviewerUid && booking.driverId !== reviewerUid) {
          throw new Error("You did not participate in this booking.");
        }
        if (isSelfBooking(booking)) {
          throw new Error("Self-bookings cannot be reviewed.");
        }
        if (!isTripEligibleForReviewAndReputation(booking)) {
          throw new Error("Trips must run at least 4 hours to qualify for verified reviews.");
        }

        const revieweeUid = booking.customerId === reviewerUid ? booking.driverId : booking.customerId;
        const reviewId = `${bookingId}_${reviewerUid}`;
        const reviewRef = doc(db, 'reviews', reviewId);

        // 2. Check for duplicate review using deterministic ID (enforced by Firestore rules) and query
        const existingDoc = await transaction.get(reviewRef);
        if (existingDoc.exists()) throw new Error("You have already reviewed this booking.");

        const reviewQuery = query(collection(db, 'reviews'), where('bookingId', '==', bookingId), where('reviewerUid', '==', reviewerUid));
        const existingReviews = await getDocs(reviewQuery);
        if (!existingReviews.empty) throw new Error("You have already reviewed this booking.");

        // 3. Read reviewee before any writes, then update driver aggregates
        const revieweeRef = doc(db, 'users', revieweeUid);
        const revieweeSnap = await transaction.get(revieweeRef);

        if (revieweeSnap.exists() && revieweeSnap.data()?.role === 'driver') {
          const rData = revieweeSnap.data()!;
          const currentRating = rData.rating || 0;
          const currentReviewCount = rData.reviewCount ?? 0;
          const newReviewCount = currentReviewCount + 1;
          const newAvg = currentReviewCount === 0 || currentRating <= 0
            ? rating
            : ((currentRating * currentReviewCount) + rating) / newReviewCount;
          // Trip counts come only from completed bookings; a review never inflates them.
          const newCompletedTrips = rData.completedTrips || 0;

          transaction.update(revieweeRef, {
            rating: Math.round(newAvg * 10) / 10,
            completedTrips: newCompletedTrips,
            reviewCount: newReviewCount,
          });
        }

        // 4. Create review with deterministic ID, duration metadata, and verified trip badge
        const tripCompletedAt =
          booking.completedAt || booking.completionConfirmation?.confirmedAt || booking.updatedAt || new Date().toISOString();
        const tripDurationMinutes = getActiveTripDurationMinutes(booking);
        const newReview: Review = {
          id: reviewId,
          bookingId,
          reviewerUid,
          reviewerName: auth.currentUser?.displayName || 'Customer',
          revieweeUid,
          rating,
          reviewText,
          createdAt: new Date().toISOString(),
          isVerifiedTrip: true,
          customerReferenceConsent,
          tripCompletedAt,
          ...(tripDurationMinutes !== null ? { tripDurationMinutes } : {}),
          ...(extras?.skillTags?.length ? { skillTags: extras.skillTags } : {}),
          ...(extras?.etiquetteFlags?.length ? { etiquetteFlags: extras.etiquetteFlags } : {}),
        };
        transaction.set(reviewRef, newReview);
        
        return newReview;
      });

      return reviewResult;
    } catch (e: any) {
      console.error("Error submitting review:", e);
      throw e;
    }
  },

  /**
   * Revealed reviews written by customers for this driver, newest first.
   * `includeUnrevealed` is for admin moderation only: it also returns reviews inside the 48h window.
   */
  getDriverReviews: async (
    driverId: string,
    options?: { includeUnrevealed?: boolean; throwOnError?: boolean }
  ): Promise<Review[]> => {
    if (!driverId) return [];
    try {
      const feeds = await loadDriverReviewFeeds([driverId]);
      const feed = feeds.get(driverId);
      return (options?.includeUnrevealed ? feed?.allReviews : feed?.reviews) ?? [];
    } catch (e) {
      console.error("Error getting driver reviews:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },
};
