import { OutstationEligibility } from './outstationGateUtils';

type TFn = (key: string, params?: Record<string, string | number>) => string;

/** Rounds down, so 4.29 never reads as the 4.3 that would have unlocked the driver. */
const floorRating = (rating: number): string => (Math.floor(rating * 10 + 1e-9) / 10).toFixed(1);

/** One line such as "3/5 local trips · 2/3 reviews · 4.6/5". */
export const outstationProgressText = (e: OutstationEligibility, t: TFn): string =>
  [
    t('ogProgressTrips', { count: e.localTripsCount, required: e.localTripsRequired }),
    t('ogProgressReviews', { count: e.reviewCount, required: e.reviewsRequired }),
    e.rating > 0 ? `${floorRating(e.rating)}/5` : t('ogNoRating'),
  ].join(' · ');

/** What a locked driver still needs, as a comma-separated list. */
export const outstationNeedsText = (e: OutstationEligibility, t: TFn): string => {
  const needs: string[] = [];
  if (e.remainingLocalTrips > 0) {
    needs.push(e.remainingLocalTrips === 1 ? t('ogNeedTrip') : t('ogNeedTrips', { count: e.remainingLocalTrips }));
  }
  if (e.remainingReviews > 0) {
    needs.push(e.remainingReviews === 1 ? t('ogNeedReview') : t('ogNeedReviews', { count: e.remainingReviews }));
  }
  if (!e.ratingMet) needs.push(t('ogNeedRating', { rating: e.ratingRequired }));
  return needs.join(', ');
};
