import { collection, getDocs, getFirestore, query, where } from '@react-native-firebase/firestore';
import { Booking, DriverSummary, PrivateGarage } from '../types';
import { SavedGarageCar } from '../utils/customerTrustUtils';
import {
  CustomerLoyalty,
  RebookCandidate,
  evaluateCustomerLoyalty,
  selectRebookCandidate,
} from '../utils/retentionAndLoyaltyUtils';
import { healBookingStatus } from './bookingService';
import { DriverService } from './driverService';
import { OutstationGateService } from './outstationGateService';
import { PreferredDriversService } from './preferredDriversService';
import { TripCreditService } from './tripCreditService';
import { TwoWayReviewService } from './twoWayReviewService';
import { UserPrivateService } from './userPrivateService';

/** Past drivers tried before giving up, in case some are suspended or deleted. */
const MAX_CANDIDATES_TRIED = 5;

export interface RebookOffer extends RebookCandidate {
  driver: DriverSummary;
  defaultCar: SavedGarageCar | null;
}

export interface CustomerRetention {
  loyalty: CustomerLoyalty;
  rebook: RebookOffer | null;
  /** Null when it could not be read. */
  avoidedDriverIds: Set<string> | null;
}

async function findRebookOffer(
  completed: Booking[],
  preferredIds: string[],
  avoidedIds: Set<string>,
  garage: PrivateGarage | null
): Promise<RebookOffer | null> {
  const excluded = new Set(avoidedIds);
  for (let i = 0; i < MAX_CANDIDATES_TRIED; i += 1) {
    const candidate = selectRebookCandidate(completed, preferredIds, excluded);
    if (!candidate) return null;
    const driver = await DriverService.getDriverById(candidate.driverId);
    if (driver && driver.status !== 'suspended' && driver.verificationStatus !== 'suspended') {
      const [gated] = await OutstationGateService.withEligibility([driver]);
      return { ...candidate, driver: gated, defaultCar: garage?.savedCars[0] ?? null };
    }
    excluded.add(candidate.driverId);
  }
  return null;
}

export const CustomerRetentionService = {
  /** Loyalty progress and the rebook offer for the signed-in customer. Throws when bookings cannot be read. */
  load: async (uid: string): Promise<CustomerRetention> => {
    const snap = await getDocs(query(collection(getFirestore(), 'bookings'), where('customerId', '==', uid)));
    const completed = snap.docs
      .map((d) => healBookingStatus({ ...d.data(), id: d.id } as Booking))
      .filter((b) => b.status === 'completed');
    const loyalty = evaluateCustomerLoyalty(completed.length);
    if (completed.length === 0) return { loyalty, rebook: null, avoidedDriverIds: null };

    // Drivers see the Loyal Rider badge through these public credits.
    TripCreditService.syncOwn(uid, 'customer', completed);

    const [avoidedDriverIds, preferredIds, garage] = await Promise.all([
      TwoWayReviewService.getCustomerAvoidedByDriverIds(uid, { strict: true }).catch(() => null),
      PreferredDriversService.getPreferredDriverIds(uid),
      UserPrivateService.getPrivateGarage(uid).catch(() => null),
    ]);
    // Without the avoid list there is no safe suggestion, so the card stays hidden.
    const rebook = avoidedDriverIds
      ? await findRebookOffer(completed, preferredIds, avoidedDriverIds, garage).catch(() => null)
      : null;
    return { loyalty, rebook, avoidedDriverIds };
  },
};
