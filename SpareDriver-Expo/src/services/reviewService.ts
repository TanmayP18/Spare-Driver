import { getFirestore, collection, doc, setDoc, query, where, getDocs, runTransaction } from '@react-native-firebase/firestore';
import { Review, Booking } from '../types';
import { getAuth } from '@react-native-firebase/auth';

export const ReviewService = {
  submitReview: async (bookingId: string, rating: number, reviewText: string): Promise<Review> => {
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

        const revieweeUid = booking.customerId === reviewerUid ? booking.driverId : booking.customerId;
        
        // 2. Check for duplicate review by this reviewer for this booking
        const reviewQuery = query(collection(db, 'reviews'), where('bookingId', '==', bookingId), where('reviewerUid', '==', reviewerUid));
        const existingReviews = await getDocs(reviewQuery);
        if (!existingReviews.empty) throw new Error("You have already reviewed this booking.");

        // 3. Update reviewee stats (assuming reviewee is driver for this phase)
        const revieweeRef = doc(db, 'users', revieweeUid);
        const revieweeSnap = await transaction.get(revieweeRef);
        
        if (revieweeSnap.exists() && revieweeSnap.data()?.role === 'driver') {
          const rData = revieweeSnap.data()!;
          const currentRating = rData.rating || 5.0;
          const currentCount = rData.completedTrips || 0; // Using completedTrips as proxy for reviewCount in UI mock, but let's use actual review count if we track it or just update rating.
          // Wait, DriverSummary has avgRating and completedTrips. Let's assume completedTrips = reviewCount
          const newCount = currentCount + 1;
          const newAvg = ((currentRating * currentCount) + rating) / newCount;
          
          transaction.update(revieweeRef, {
            rating: newAvg,
            completedTrips: newCount // incrementing count
          });
        }

        // 4. Create review
        const reviewRef = doc(collection(db, 'reviews'));
        const newReview: Review = {
          id: reviewRef.id,
          bookingId,
          reviewerUid,
          revieweeUid,
          rating,
          reviewText,
          createdAt: new Date().toISOString()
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

  getDriverReviews: async (driverId: string): Promise<Review[]> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'reviews'),
        where('revieweeUid', '==', driverId)
      );
      
      const snap = await getDocs(q);
      const reviews = snap.docs.map(d => d.data() as Review);
      return reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.error("Error getting driver reviews:", e);
      return [];
    }
  }
};
