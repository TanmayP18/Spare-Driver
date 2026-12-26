import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  updateDoc,
  where,
} from '@react-native-firebase/firestore';
import { DriverSummary, ScheduleBlock } from '../types';
import { withLiveRatings } from './driverRatingService';
import { OutstationGateService } from './outstationGateService';
import {
  MAX_PREFERRED_DRIVERS,
  PreferredDriverAvailability,
  filterVisibleDriversExcludingAvoided,
  resolvePreferredDriverAvailability,
} from '../utils/preferredDriversUtils';

export interface PreferredDriverWithStatus {
  driver: DriverSummary;
  availability: PreferredDriverAvailability;
}

export const PreferredDriversService = {
  getPreferredDriverIds: async (customerId: string): Promise<string[]> => {
    if (!customerId) return [];
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'users', customerId));
      const ids = snap.exists() ? snap.data()?.preferredDriverIds : null;
      return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  },

  togglePreferredDriver: async (
    customerId: string,
    driverId: string
  ): Promise<{ saved: boolean; ids: string[] }> => {
    if (!customerId || !driverId) return { saved: false, ids: [] };
    const db = getFirestore();
    const userRef = doc(db, 'users', customerId);
    const current = await PreferredDriversService.getPreferredDriverIds(customerId);
    const alreadySaved = current.includes(driverId);

    if (alreadySaved) {
      await updateDoc(userRef, { preferredDriverIds: arrayRemove(driverId) });
      return { saved: false, ids: current.filter((id) => id !== driverId) };
    }

    if (current.length >= MAX_PREFERRED_DRIVERS) {
      throw new Error(`You can save up to ${MAX_PREFERRED_DRIVERS} trusted drivers.`);
    }

    await updateDoc(userRef, { preferredDriverIds: arrayUnion(driverId) });
    return { saved: true, ids: [...current, driverId] };
  },

  getPreferredDriversWithLiveStatus: async (params: {
    customerId: string;
    avoidedDriverIds: Set<string>;
    tripDateIso?: string | null;
  }): Promise<PreferredDriverWithStatus[]> => {
    const { customerId, avoidedDriverIds, tripDateIso } = params;
    const rawIds = await PreferredDriversService.getPreferredDriverIds(customerId);
    const visibleIds = rawIds.filter((id) => !avoidedDriverIds.has(id));
    if (visibleIds.length === 0) return [];

    const db = getFirestore();
    const results: PreferredDriverWithStatus[] = [];

    for (const driverId of visibleIds) {
      try {
        const [driverSnap, blocksSnap] = await Promise.all([
          getDoc(doc(db, 'users', driverId)),
          tripDateIso
            ? getDocs(query(collection(db, 'blocks'), where('driverId', '==', driverId)))
            : Promise.resolve(null),
        ]);
        if (!driverSnap.exists()) continue;
        const d = driverSnap.data()!;
        const summary: DriverSummary = {
          id: driverSnap.id,
          name: d.name || 'Driver',
          initials: (d.name || 'D').substring(0, 2).toUpperCase(),
          photoUrl: d.photoUrl,
          verificationStatus: d.verificationStatus || 'unverified',
          avgRating: d.rating ?? 0,
          reviewCount: d.reviewCount ?? 0,
          experienceYears: d.experienceYears ?? 0,
          indicativeRate: d.rateCard?.local ?? d.dailyRateLocal ?? d.indicativeRate ?? 800,
          isRecommended: false,
          about: d.about || '',
          serviceArea: d.serviceArea,
          status: d.status,
          isAvailable: d.isAvailable !== false,
          rateCard: d.rateCard,
          completedTrips: d.completedTrips ?? 0,
          outstationFastTrackApproved: d.outstationFastTrackApproved === true,
        };
        const blocks: ScheduleBlock[] = blocksSnap
          ? blocksSnap.docs.map((b) => ({ ...(b.data() as ScheduleBlock), id: b.id }))
          : [];
        const availability = resolvePreferredDriverAvailability({
          driver: summary,
          driverBlocks: blocks,
          tripDateIso,
        });
        results.push({ driver: summary, availability });
      } catch {
        // skip inaccessible driver cleanly
      }
    }

    const rated = await OutstationGateService.withEligibility(
      await withLiveRatings(results.map((r) => r.driver))
    );
    return filterVisibleDriversExcludingAvoided(
      results.map((r, i) => ({ ...r, driver: rated[i], id: r.driver.id })),
      avoidedDriverIds
    ).map(({ driver, availability }) => ({ driver, availability }));
  },
};
