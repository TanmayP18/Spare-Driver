import { Review } from '../src/types';
import {
  compareByWeightedRating,
  computeSmoothedRating,
  filterRevealedDriverReviews,
  getRatingLabel,
  getReviewerFirstName,
  normalizeReview,
  resolveDriverRating,
  sortReviewsNewestFirst,
  summarizeDriverRating,
} from '../src/utils/driverReviewRatings';
import { getLiveDriverRatings, loadDriverReviewFeeds, withLiveRatings } from '../src/services/driverRatingService';
import { ReviewService } from '../src/services/reviewService';
import { rankDriversWithAiRecommendation } from '../src/utils/driverRecommendationUtils';
import { computeReputation, smoothedRating } from '../src/utils/reputationEngine';

let mockDocs: Record<string, any[]> = {};
let mockFail = false;
const mockQueries: any[] = [];

jest.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'c1' } }) }));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  collection: (_db: any, name: string) => ({ name }),
  where: (field: string, op: string, val: any) => ({ field, op, val }),
  // Any orderBy() call would throw here, since it is deliberately not provided.
  query: (coll: any, ...clauses: any[]) => ({ name: coll.name, clauses }),
  getDocs: async (q: any) => {
    mockQueries.push(q);
    if (mockFail) throw new Error('permission-denied');
    const docs = (mockDocs[q.name] || []).filter((d) =>
      q.clauses.every((c: any) => (c.op === 'in' ? c.val.includes(d[c.field]) : d[c.field] === c.val))
    );
    return { docs: docs.map((d) => ({ id: d.id, data: () => d })) };
  },
}));

const HOUR = 3600000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();
const review = (over: Partial<Review> = {}): Review => ({
  id: 'r1',
  bookingId: 'b1',
  reviewerUid: 'c1',
  revieweeUid: 'd1',
  rating: 5,
  reviewText: 'Good',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
});
const many = (n: number, rating: number) =>
  Array.from({ length: n }, (_, i) => review({ id: `r${i}`, reviewerUid: `cust${i}`, rating }));

beforeEach(() => {
  mockDocs = {};
  mockFail = false;
  mockQueries.length = 0;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('review visibility (#14)', () => {
  it('sorts newest first in memory, undated legacy reviews last, without mutating', () => {
    const input = [
      review({ id: 'undated', createdAt: '' }),
      review({ id: 'old' }),
      review({ id: 'new', createdAt: '2026-05-01T00:00:00.000Z' }),
    ];
    expect(sortReviewsNewestFirst(input).map((r) => r.id)).toEqual(['new', 'old', 'undated']);
    expect(input[0].id).toBe('undated');
  });

  it('reads reviews with one single-field filter per query', async () => {
    mockDocs.reviews = [
      review({ id: 'old' }),
      review({ id: 'new', reviewerUid: 'c2', createdAt: '2026-05-01T00:00:00.000Z' }),
    ];
    const reviews = await ReviewService.getDriverReviews('d1');
    expect(reviews.map((r) => r.id)).toEqual(['new', 'old']);
    expect(mockQueries.length).toBeGreaterThan(0);
    mockQueries.forEach((q) => expect(q.clauses).toHaveLength(1));
  });

  it('shows legacy reviews but keeps the 48h blind window for new trips', async () => {
    mockDocs.reviews = [
      review({ id: 'legacy' }),
      review({ id: 'blind', bookingId: 'b2', tripCompletedAt: ago(47) }),
      review({ id: 'expired', bookingId: 'b3', tripCompletedAt: ago(49) }),
      review({ id: 'mutual', bookingId: 'b4', tripCompletedAt: ago(5) }),
    ];
    mockDocs.customer_reviews = [{ id: 'b4', bookingId: 'b4', driverId: 'd1' }];
    const feed = (await loadDriverReviewFeeds(['d1'])).get('d1')!;
    expect(feed.reviews.map((r) => r.id).sort()).toEqual(['expired', 'legacy', 'mutual']);
    expect(feed.allReviews).toHaveLength(4);
  });

  it('silently leaves out trips under 4 hours and self-reviews', () => {
    const list = [
      review({ id: 'short', tripDurationMinutes: 239 }),
      review({ id: 'ok', tripDurationMinutes: 240 }),
      review({ id: 'self', reviewerUid: 'd1' }),
    ];
    expect(filterRevealedDriverReviews(list).map((r) => r.id)).toEqual(['ok']);
  });

  it('normalizes Firestore timestamps and rejects docs without a usable rating', () => {
    const r = normalizeReview({ ...review(), createdAt: { seconds: 1767225600 } }, 'x');
    expect(r?.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(normalizeReview({ ...review(), rating: undefined })).toBeNull();
  });

  it('exposes only the reviewer first name', () => {
    expect(getReviewerFirstName('Asha Patil', 'Customer')).toBe('Asha');
    expect(getReviewerFirstName('', 'Customer')).toBe('Customer');
  });
});

describe('weighted ratings (#15)', () => {
  it('collapses repeat reviews from one customer to the latest vote', () => {
    const s = summarizeDriverRating([
      review({ id: 'a', rating: 5 }),
      review({ id: 'b', rating: 2, createdAt: '2026-03-01T00:00:00.000Z' }),
      review({ id: 'c', rating: 5, createdAt: '2026-02-01T00:00:00.000Z' }),
    ]);
    expect(s.uniqueReviewCount).toBe(1);
    expect(s.averageRating).toBe(2);
  });

  it('matches the documented Bayesian examples', () => {
    expect(computeSmoothedRating(5, 1)).toBe(4.25);
    expect(computeSmoothedRating(48, 10)).toBeCloseTo(4.615, 3);
    expect(smoothedRating(5, 1)).toBe(4.25);
    expect(summarizeDriverRating(many(1, 5)).smoothedRating).toBe(4.25);
  });

  it('ranks a 10-review 4.8 veteran above a 1-review 5.0 driver', () => {
    const base = { completedTrips: 12, isVerified: true, distanceKm: 2 };
    const rookie = { ...base, id: 'rookie', avgRating: 5, reviewCount: 1 };
    const veteran = { ...base, id: 'veteran', avgRating: 4.8, reviewCount: 10 };
    const unrated = { ...base, id: 'unrated', avgRating: 0, reviewCount: 0 };
    expect(rankDriversWithAiRecommendation([rookie, veteran]).map((d) => d.id)).toEqual(['veteran', 'rookie']);
    expect([unrated, rookie, veteran].sort(compareByWeightedRating).map((d) => d.id)).toEqual([
      'veteran',
      'rookie',
      'unrated',
    ]);
    const score = (d: typeof rookie) =>
      computeReputation({ completedTrips: 12, rating: d.avgRating, reviewCount: d.reviewCount }).breakdown.rating;
    expect(score(veteran)).toBeGreaterThan(score(rookie));
  });

  it('gives 0 and "New" to a driver without revealed reviews', async () => {
    const stored = { id: 'd1', avgRating: 5, reviewCount: 0, completedTrips: 4 };
    const [d] = await withLiveRatings([stored]);
    expect(d.avgRating).toBe(0);
    expect(getRatingLabel(d, 'New')).toBe('New');

    // A review still inside the blind window must not leak through the stored aggregate.
    mockDocs.reviews = [review({ tripCompletedAt: ago(2) })];
    const [blind] = await withLiveRatings([{ ...stored, reviewCount: 1 }]);
    expect(blind.avgRating).toBe(0);
    expect(blind.reviewCount).toBe(0);
  });

  it('overrides stale stored ratings, falling back only for drivers with no review docs', async () => {
    mockDocs.reviews = many(2, 4).map((r) => ({ ...r, revieweeUid: 'd1' }));
    const [live, demo] = await withLiveRatings([
      { id: 'd1', avgRating: 5, reviewCount: 40, completedTrips: 50 },
      { id: 'test_driver1', avgRating: 4.8, reviewCount: 10, completedTrips: 20 },
    ]);
    expect([live.avgRating, live.reviewCount]).toEqual([4, 2]);
    expect([demo.avgRating, demo.reviewCount]).toEqual([4.8, 10]);
    expect(resolveDriverRating({ recordCount: 0, revealedReviews: [], stored: null }).averageRating).toBe(0);
  });

  it('keeps discovery working from stored ratings when reviews cannot be read', async () => {
    mockFail = true;
    const ratings = await getLiveDriverRatings([{ id: 'd1', rating: 4.5, reviewCount: 4, completedTrips: 9 }]);
    expect(ratings.get('d1')?.averageRating).toBe(4.5);
  });
});
