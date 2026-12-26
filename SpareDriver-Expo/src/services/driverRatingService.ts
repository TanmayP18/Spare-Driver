import { getFirestore, collection, query, where, getDocs } from '@react-native-firebase/firestore';
import { Review } from '../types';
import {
  DriverRatingSummary,
  StoredDriverRating,
  filterRevealedDriverReviews,
  needsCounterpartCheck,
  normalizeReview,
  resolveDriverRating,
  sortReviewsNewestFirst,
} from '../utils/driverReviewRatings';

/** Firestore caps `in` filters at 30 values. */
const IN_QUERY_LIMIT = 30;

export interface DriverReviewFeed {
  /** Revealed reviews, newest first. */
  reviews: Review[];
  /** Every valid review, including ones still inside the blind window. Never show these to users. */
  allReviews: Review[];
}

/**
 * Loads review feeds for several drivers with single-field queries only (no composite index).
 * Throws when `reviews` cannot be read, so callers can tell "no reviews" from "could not load".
 */
export async function loadDriverReviewFeeds(driverIds: string[]): Promise<Map<string, DriverReviewFeed>> {
  const db = getFirestore();
  const ids = Array.from(new Set(driverIds.filter(Boolean)));
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += IN_QUERY_LIMIT) chunks.push(ids.slice(i, i + IN_QUERY_LIMIT));

  const snaps = await Promise.all(
    chunks.map((chunk) => getDocs(query(collection(db, 'reviews'), where('revieweeUid', 'in', chunk))))
  );
  const byDriver = new Map<string, Review[]>(ids.map((id) => [id, []]));
  for (const snap of snaps) {
    for (const d of snap.docs) {
      const review = normalizeReview(d.data(), d.id);
      if (review) byDriver.get(review.revieweeUid)?.push(review);
    }
  }

  // The counterpart lookup is only needed for reviews still inside their 48h window.
  const pendingIds = ids.filter((id) => byDriver.get(id)!.some((r) => needsCounterpartCheck(r)));
  const counterpartIds = new Set<string>();
  await Promise.all(
    pendingIds.map(async (id) => {
      try {
        const snap = await getDocs(query(collection(db, 'customer_reviews'), where('driverId', '==', id)));
        snap.docs.forEach((d: any) => counterpartIds.add(String(d.data()?.bookingId || d.id)));
      } catch (e) {
        // Without the counterpart the review simply stays hidden until 48h pass.
        console.warn('Could not check counterpart reviews:', e);
      }
    })
  );

  const feeds = new Map<string, DriverReviewFeed>();
  for (const id of ids) {
    const all = byDriver.get(id)!;
    feeds.set(id, {
      reviews: sortReviewsNewestFirst(filterRevealedDriverReviews(all, counterpartIds)),
      allReviews: sortReviewsNewestFirst(all),
    });
  }
  return feeds;
}

/**
 * Live rating per driver from revealed reviews, one vote per customer. If `reviews` cannot be
 * read, the stored aggregate is used so discovery keeps working offline.
 */
export async function getLiveDriverRatings(
  drivers: ({ id: string } & StoredDriverRating)[]
): Promise<Map<string, DriverRatingSummary>> {
  let feeds = new Map<string, DriverReviewFeed>();
  if (drivers.length > 0) {
    try {
      feeds = await loadDriverReviewFeeds(drivers.map((d) => d.id));
    } catch (e) {
      console.warn('Live ratings unavailable, using stored ratings:', e);
    }
  }
  return new Map(
    drivers.map((d) => {
      const feed = feeds.get(d.id);
      return [
        d.id,
        resolveDriverRating({
          recordCount: feed?.allReviews.length ?? 0,
          revealedReviews: feed?.reviews ?? [],
          stored: d,
        }),
      ];
    })
  );
}

/** Replaces stored rating aggregates with live ones from revealed, deduplicated reviews. */
export async function withLiveRatings<
  T extends { id: string; avgRating?: number; reviewCount?: number; completedTrips?: number }
>(drivers: T[]): Promise<T[]> {
  const ratings = await getLiveDriverRatings(
    drivers.map((d) => ({
      id: d.id,
      rating: d.avgRating,
      reviewCount: d.reviewCount,
      completedTrips: d.completedTrips,
    }))
  );
  return drivers.map((driver) => {
    const live = ratings.get(driver.id);
    return live
      ? { ...driver, rating: live.averageRating, avgRating: live.averageRating, reviewCount: live.uniqueReviewCount }
      : driver;
  });
}
