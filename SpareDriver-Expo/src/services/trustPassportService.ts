import { DriverSummary } from '../types';
import { isNonSmokerBadgeSuspended } from '../utils/driverSkillBadgesUtils';
import { OUTSTATION_MIN_LOCAL_TRIPS } from '../utils/outstationGateUtils';
import { loadDriverReviewFeeds } from './driverRatingService';
import { DriverService } from './driverService';
import { OutstationGateService } from './outstationGateService';
import { TripCreditService } from './tripCreditService';

export interface TrustPassport {
  driver: DriverSummary;
  completedTrips: number;
  /** The proven count stops at the credit cap, so the real number may be higher. */
  completedTripsIsMinimum: boolean;
  nonSmokerSuspended: boolean;
}

/** Live, public trust data for one driver. */
export async function getTrustPassport(driverId: string): Promise<TrustPassport> {
  const loaded = await DriverService.getDriverById(driverId);
  if (!loaded) throw new Error('Driver not found.');
  const [[driver], totals, feeds] = await Promise.all([
    OutstationGateService.withEligibility([loaded]),
    TripCreditService.getTotals([driverId]),
    loadDriverReviewFeeds([driverId]),
  ]);
  const stored = Number(loaded.completedTrips) || 0;
  const credits = totals.get(driverId);
  // Each counted review comes from a different customer's completed trip.
  const completedTrips = Math.max(stored, credits?.total ?? 0, driver.reviewCount || 0);
  return {
    driver,
    completedTrips,
    completedTripsIsMinimum: completedTrips > stored && (credits?.local ?? 0) >= OUTSTATION_MIN_LOCAL_TRIPS,
    nonSmokerSuspended: isNonSmokerBadgeSuspended(
      feeds.get(driverId)?.reviews ?? [],
      driver.nonSmokerAdminClearedAt
    ).suspended,
  };
}
