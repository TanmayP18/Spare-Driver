import { getAuth } from '@react-native-firebase/auth';
import { collection, doc, getDoc, getDocs, getFirestore, query, updateDoc, where } from '@react-native-firebase/firestore';
import { Booking, DriverSummary } from '../types';
import { BookingRuleError } from '../utils/bookingStateMachine';
import {
  OutstationEligibility,
  countEligibleCompletedLocalTrips,
  evaluateOutstationEligibility,
  isOutstationBookingType,
} from '../utils/outstationGateUtils';
import { getLiveDriverRatings } from './driverRatingService';
import { TripCreditService, TripCreditTotals } from './tripCreditService';

/** Error code used wherever a locked driver meets an Outstation booking. */
export const OUTSTATION_UNLOCK_REQUIRED = 'outstation_unlock_required';

type GatedDriver = Pick<DriverSummary, 'id' | 'avgRating' | 'reviewCount'> &
  Partial<Pick<DriverSummary, 'completedTrips' | 'outstationFastTrackApproved'>>;

const evaluate = (driver: GatedDriver, completedLocalTrips: number): OutstationEligibility =>
  evaluateOutstationEligibility({
    completedLocalTrips,
    averageRating: driver.avgRating,
    reviewCount: driver.reviewCount,
    outstationFastTrackApproved: driver.outstationFastTrackApproved,
  });

export const OutstationGateService = {
  /**
   * Adds `outstationCleared` to drivers whose live ratings are already loaded. Works for any
   * viewer: trips come from `trip_credits`, or from seeded history when a driver has no credits.
   */
  withEligibility: async <T extends GatedDriver>(
    drivers: T[]
  ): Promise<(T & { outstationCleared: boolean })[]> => {
    let totals = new Map<string, TripCreditTotals>();
    if (drivers.length > 0) {
      try {
        totals = await TripCreditService.getTotals(drivers.map((d) => d.id));
      } catch (e) {
        console.warn('Trip credits unavailable, using stored trip counts:', e);
      }
    }
    return drivers.map((driver) => {
      const credits = totals.get(driver.id);
      const localTrips = credits ? credits.local : Number(driver.completedTrips) || 0;
      return {
        ...driver,
        // Stored counters are not updated after a trip, so proven credits keep ranking current.
        completedTrips: Math.max(Number(driver.completedTrips) || 0, credits?.total ?? 0),
        outstationCleared: evaluate(driver, localTrips).unlocked,
      };
    });
  },

  /**
   * Exact eligibility from the driver's own bookings. Only the driver and Admin can list them.
   * For the driver it also refreshes the public credits customers rely on.
   */
  getFromBookings: async (driver: GatedDriver): Promise<OutstationEligibility> => {
    const snap = await getDocs(
      query(collection(getFirestore(), 'bookings'), where('driverId', '==', driver.id))
    );
    const bookings = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Booking);
    if (getAuth().currentUser?.uid === driver.id) {
      TripCreditService.syncOwn(driver.id, 'driver', bookings);
    }
    return evaluate(driver, countEligibleCompletedLocalTrips(bookings, driver.id, driver.completedTrips));
  },

  /** Throws `outstation_unlock_required` when the booking is Outstation and its driver is locked. */
  assertDriverCanTake: async (booking: Pick<Booking, 'driverId' | 'tripType'>): Promise<void> => {
    if (!isOutstationBookingType(booking.tripType)) return;
    const snap = await getDoc(doc(getFirestore(), 'users', booking.driverId));
    const data = snap.exists() ? snap.data()! : {};
    const rating = (await getLiveDriverRatings([{ ...data, id: booking.driverId }])).get(booking.driverId);
    const driver: GatedDriver = {
      id: booking.driverId,
      avgRating: rating?.averageRating ?? 0,
      reviewCount: rating?.uniqueReviewCount ?? 0,
      completedTrips: data.completedTrips,
      outstationFastTrackApproved: data.outstationFastTrackApproved === true,
    };
    const unlocked =
      getAuth().currentUser?.uid === booking.driverId
        ? (await OutstationGateService.getFromBookings(driver)).unlocked
        : (await OutstationGateService.withEligibility([driver]))[0].outstationCleared;
    if (!unlocked) {
      throw new BookingRuleError(
        OUTSTATION_UNLOCK_REQUIRED,
        'This driver has not unlocked Outstation trips yet.'
      );
    }
  },

  /** Admin-only "Veteran Fast-Track" override, enforced in firestore.rules. */
  setFastTrack: async (driverId: string, approved: boolean): Promise<void> => {
    await updateDoc(doc(getFirestore(), 'users', driverId), {
      outstationFastTrackApproved: approved,
      outstationFastTrackAt: new Date().toISOString(),
      outstationFastTrackBy: getAuth().currentUser?.uid ?? '',
    });
  },
};
