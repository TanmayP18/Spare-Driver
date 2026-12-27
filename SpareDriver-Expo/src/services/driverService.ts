import { getFirestore, collection, getDocs, doc, getDoc, updateDoc, setDoc, query, where } from '@react-native-firebase/firestore';
import { DriverSummary, DriverVerificationDocument, ScheduleBlock, TripLocation, VehicleType } from '../types';
import { createTimeInterval, hasIntervalOverlap, blockToInterval } from '../utils/scheduleUtils';
import { approximateDistanceKm, isWithinRadiusKm, isValidCoordinate, roundDistanceKm } from '../utils/locationUtils';
import { DEFAULT_RATES } from '../utils/pricingUtils';
import { stripUndefined } from '../utils/bookingRequest';
import { DailyRateCard } from '../types';
import { rankAndRecommendDrivers } from '../utils/recommendationUtils';
import { withLiveRatings } from './driverRatingService';
import { OutstationGateService } from './outstationGateService';
import { UserPrivateService } from './userPrivateService';
import { reservePhone } from './phoneRegistryService';

const withRatingsAndGate = async (drivers: DriverSummary[]): Promise<DriverSummary[]> =>
  OutstationGateService.withEligibility(await withLiveRatings(drivers));

export const DriverService = {
  getAvailableDrivers: async (
    date: string, 
    time: string, 
    durationHours: number = 4,
    endDate?: string,
    customerLocation?: TripLocation,
    maxRadiusKm: number = 10,
    recommendationOptions?: {
      tripType?: 'local' | 'outstation';
      vehicleType?: VehicleType;
      maxBudget?: number;
      /** Lets a screen tell a failed search apart from "no drivers". */
      throwOnError?: boolean;
    }
  ): Promise<DriverSummary[]> => {
    try {
      const db = getFirestore();
      
      // 1. Get all drivers (exclude suspended drivers from customer discovery)
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('role', '==', 'driver'));
      const snapshot = await getDocs(q);
      
      const allDrivers = snapshot.docs
        .filter((docSnap: any) => {
          const data = docSnap.data();
          return data.status !== 'suspended' && data.verificationStatus !== 'suspended';
        })
        .map((docSnap: any) => {
        const data = docSnap.data();
        const dailyRateLocal = data.dailyRateLocal || DEFAULT_RATES.DAILY_LOCAL;
        const dailyRateOutstation = data.dailyRateOutstation || DEFAULT_RATES.DAILY_OUTSTATION;
        return {
          id: docSnap.id,
          name: data.name || 'Unknown Driver',
          initials: data.name ? data.name.substring(0, 2).toUpperCase() : 'DR',
          photoUrl: data.photoUrl,
          rating: (data.reviewCount ?? 0) > 0 ? (data.rating || 0) : 0,
          avgRating: (data.reviewCount ?? 0) > 0 ? (data.rating || 0) : 0,
          reviewCount: data.reviewCount ?? 0,
          isRecommended: false,
          status: data.status || 'active',
          completedTrips: data.completedTrips || 0,
          cancelledTrips: data.cancelledTrips || 0,
          completionRate: data.completionRate,
          experienceYears: data.experienceYears || 0,
          indicativeRate: data.indicativeRate || DEFAULT_RATES.EXTRA_HOUR,
          rateCard: data.rateCard,
          dailyRateLocal,
          multiDayDailyRate: data.multiDayDailyRate,
          dailyRateOutstation,
          extraHourRate: data.extraHourRate || DEFAULT_RATES.EXTRA_HOUR,
          distanceRatePerKm: data.distanceRatePerKm || 0,
          verificationStatus: data.verificationStatus || 'unverified',
          about: data.about || '',
          reputationScore: data.reputationScore || 0,
          upiId: typeof data.upiId === 'string' ? data.upiId : undefined,
          skillProfile: data.skillProfile,
          endorsedBadges: Array.isArray(data.endorsedBadges) ? data.endorsedBadges : undefined,
          nonSmokerAdminClearedAt: typeof data.nonSmokerAdminClearedAt === 'string' ? data.nonSmokerAdminClearedAt : undefined,
          isAvailable: data.isAvailable !== false,
          outstationFastTrackApproved: data.outstationFastTrackApproved === true,
          level: data.level || 1,
          dlExpiryDate: data.dlExpiryDate,
          dlVehicleClasses: data.dlVehicleClasses,
          governmentIdType: data.governmentIdType,
          rejectionReason: data.rejectionReason,
          serviceArea: data.serviceArea,
          baseLocation: data.baseLocation,
          aiReviewSummary: data.aiReviewSummary,
          aiReviewSummaryUpdatedAt: data.aiReviewSummaryUpdatedAt,
          aiReviewSummaryReviewCount: data.aiReviewSummaryReviewCount,
          aiReviewSummarySource: data.aiReviewSummarySource,
        } as unknown as DriverSummary;
      });

      // 2. Fetch all blocks
      const blocksRef = collection(db, 'blocks');
      const blocksSnap = await getDocs(blocksRef);
      const blocks = blocksSnap.docs.map(d => ({ ...d.data(), id: d.id } as ScheduleBlock));

      // 3. Compute universal requested time interval
      const reqInterval = createTimeInterval({
        date,
        startDate: date,
        endDate: endDate || date,
        startTime: time,
        durationHours: durationHours || 4
      });

      // 4. Filter drivers without any overlapping schedule blocks
      const availableDrivers = allDrivers.filter(driver => {
        const driverBlocks = blocks.filter(b => b.driverId === driver.id);
        
        for (const block of driverBlocks) {
          const blockInterval = blockToInterval(block);
          if (hasIntervalOverlap(reqInterval, blockInterval)) {
            return false; // Driver has a conflicting block
          }
        }
        return true; // No overlaps, driver is available
      });

      // 5. Proximity filtering (10 km straight-line radius)
      if (customerLocation && isValidCoordinate(customerLocation.lat, customerLocation.lng)) {
        const proximityMatched: DriverSummary[] = [];

        for (const driver of availableDrivers) {
          if (driver.baseLocation && isValidCoordinate(driver.baseLocation.lat, driver.baseLocation.lng)) {
            const dist = approximateDistanceKm(customerLocation, driver.baseLocation);
            if (dist !== undefined && isWithinRadiusKm(customerLocation, driver.baseLocation, maxRadiusKm)) {
              proximityMatched.push({
                ...driver,
                distanceKm: roundDistanceKm(dist),
              });
            }
          }
        }

        return rankAndRecommendDrivers(await withRatingsAndGate(proximityMatched), {
          radiusKm: maxRadiusKm,
          tripType: recommendationOptions?.tripType,
          vehicleType: recommendationOptions?.vehicleType,
          maxBudget: recommendationOptions?.maxBudget,
        });
      }

      return rankAndRecommendDrivers(await withRatingsAndGate(availableDrivers), {
        radiusKm: maxRadiusKm,
        tripType: recommendationOptions?.tripType,
        vehicleType: recommendationOptions?.vehicleType,
        maxBudget: recommendationOptions?.maxBudget,
      });
    } catch (e) {
      console.error("Error fetching drivers", e);
      if (recommendationOptions?.throwOnError) throw e;
      return [];
    }
  },
  
  getDriverById: async (id: string): Promise<DriverSummary | undefined> => {
    try {
      const db = getFirestore();
      const docSnap = await getDoc(doc(db, 'users', id));
      if (!docSnap.exists()) return undefined;
      const data = docSnap.data()!;
      const dailyRateLocal = data.dailyRateLocal || DEFAULT_RATES.DAILY_LOCAL;
      const dailyRateOutstation = data.dailyRateOutstation || DEFAULT_RATES.DAILY_OUTSTATION;
      const driver = {
        id: docSnap.id,
        name: data.name || 'Unknown Driver',
        initials: data.name ? data.name.substring(0, 2).toUpperCase() : 'DR',
        photoUrl: data.photoUrl,
        rating: (data.reviewCount ?? 0) > 0 ? (data.rating || 0) : 0,
        avgRating: (data.reviewCount ?? 0) > 0 ? (data.rating || 0) : 0,
        reviewCount: data.reviewCount ?? 0,
        isRecommended: false,
        status: data.status || 'active',
        completedTrips: data.completedTrips || 0,
        cancelledTrips: data.cancelledTrips || 0,
        completionRate: data.completionRate,
        experienceYears: data.experienceYears || 0,
        indicativeRate: data.indicativeRate || DEFAULT_RATES.EXTRA_HOUR,
        rateCard: data.rateCard,
        dailyRateLocal,
        multiDayDailyRate: data.multiDayDailyRate,
        dailyRateOutstation,
        extraHourRate: data.extraHourRate || DEFAULT_RATES.EXTRA_HOUR,
        distanceRatePerKm: data.distanceRatePerKm || 0,
        verificationStatus: data.verificationStatus || 'unverified',
        about: data.about || '',
        phone: data.phone,
        reputationScore: data.reputationScore || 0,
        upiId: typeof data.upiId === 'string' ? data.upiId : undefined,
        skillProfile: data.skillProfile,
        endorsedBadges: Array.isArray(data.endorsedBadges) ? data.endorsedBadges : undefined,
        nonSmokerAdminClearedAt: typeof data.nonSmokerAdminClearedAt === 'string' ? data.nonSmokerAdminClearedAt : undefined,
        isAvailable: data.isAvailable !== false,
        outstationFastTrackApproved: data.outstationFastTrackApproved === true,
        level: data.level || 1,
        dlExpiryDate: data.dlExpiryDate,
        dlVehicleClasses: data.dlVehicleClasses,
        governmentIdType: data.governmentIdType,
        rejectionReason: data.rejectionReason,
        serviceArea: data.serviceArea,
        baseLocation: data.baseLocation,
        aiReviewSummary: data.aiReviewSummary,
        aiReviewSummaryUpdatedAt: data.aiReviewSummaryUpdatedAt,
        aiReviewSummaryReviewCount: data.aiReviewSummaryReviewCount,
        aiReviewSummarySource: data.aiReviewSummarySource,
      } as unknown as DriverSummary;
      return (await withLiveRatings([driver]))[0];
    } catch (e) {
      console.error("Error fetching driver by ID", e);
      return undefined;
    }
  },

  updateProfile: async (id: string, updates: Partial<DriverSummary>): Promise<DriverSummary> => {
    try {
      const db = getFirestore();
      // Firestore refuses the whole save when an optional field, such as a cleared area, is undefined.
      await updateDoc(doc(db, 'users', id), stripUndefined(updates));
      const updated = await DriverService.getDriverById(id);
      return updated!;
    } catch (e) {
      console.error("Error updating profile", e);
      throw e;
    }
  },

  /** Saves a number the driver has just verified by OTP, together with any other profile edits. */
  updateVerifiedPhone: async (id: string, updates: Partial<DriverSummary>, localPhone: string): Promise<void> => {
    await updateDoc(
      doc(getFirestore(), 'users', id),
      stripUndefined({ ...updates, phone: `+91${localPhone}`, phoneVerified: true }),
    );
    await reservePhone(localPhone, 'driver');
  },

  /** Saves a driver's custom 3-tier daily rate card (validated against Admin floors + ₹5,000 cap). */
  updateDriverRateCard: async (id: string, rates: DailyRateCard): Promise<DriverSummary> => {
    const db = getFirestore();
    const payload = {
      rateCard: {
        local: Math.round(rates.local),
        multiDay: Math.round(rates.multiDay),
        outstation: Math.round(rates.outstation),
      },
      dailyRateLocal: Math.round(rates.local),
      multiDayDailyRate: Math.round(rates.multiDay),
      dailyRateOutstation: Math.round(rates.outstation),
    };
    await updateDoc(doc(db, 'users', id), payload);
    const updated = await DriverService.getDriverById(id);
    return updated!;
  },

  /**
   * Submits driver verification documents and transitions status to 'pending'.
   * Complies with Firestore security rules:
   * Writes metadata subcollections to driverVerifications/{driverId}/documents/{docType}
   * and updates users/{driverId} with verificationStatus: 'pending' and metadata.
   */
  submitVerification: async (
    driverId: string,
    data: {
      photoUrl: string;
      drivingLicenceNumber: string;
      dlExpiryDate?: string;
      dlVehicleClasses?: string[];
      governmentIdType: 'pan' | 'voter_id' | 'passport';
      governmentIdNumber: string;
      documents: {
        docType: 'driving_licence_front' | 'driving_licence_back' | 'government_id_front' | 'government_id_back';
        storagePath: string;
        fileUrl: string;
        sizeBytes?: number;
        contentType?: string;
        governmentIdType?: 'pan' | 'voter_id' | 'passport';
      }[];
    }
  ): Promise<DriverSummary> => {
    try {
      const db = getFirestore();
      const nowIso = new Date().toISOString();

      // 1. Write document metadata subcollection items (driverVerifications/{driverId}/documents/{docType})
      for (const docItem of data.documents) {
        const docRef = doc(db, 'driverVerifications', driverId, 'documents', docItem.docType);
        const metaPayload: Record<string, any> = {
          type: docItem.docType,
          storagePath: docItem.storagePath,
          fileUrl: docItem.fileUrl,
          downloadUrl: docItem.fileUrl,
          contentType: docItem.contentType || 'image/jpeg',
          sizeBytes: docItem.sizeBytes || 1024 * 50,
          submittedAt: nowIso,
          status: 'pending',
        };
        if (docItem.docType.startsWith('government_id')) {
          metaPayload.governmentIdType = docItem.governmentIdType || data.governmentIdType;
        }
        await setDoc(docRef, metaPayload);
      }

      // ID numbers go to the private doc: any signed-in user can read the public profile.
      const identity = {
        drivingLicenceNumber: data.drivingLicenceNumber,
        governmentIdNumber: data.governmentIdNumber,
      };
      await UserPrivateService.saveIdentityNumbers(driverId, identity);

      // 2. Update user profile: first non-privileged identity fields, then verification state
      // (This satisfies Firestore ownerVerificationSubmission security rule exact key constraints)
      const profileUpdates: Record<string, any> = {
        governmentIdType: data.governmentIdType,
        rejectionReason: null, // Clear any previous rejection reason upon clean resubmission
      };
      if (data.dlExpiryDate !== undefined) {
        profileUpdates.dlExpiryDate = data.dlExpiryDate;
      }
      if (data.dlVehicleClasses !== undefined) {
        profileUpdates.dlVehicleClasses = data.dlVehicleClasses;
      }
      await updateDoc(doc(db, 'users', driverId), profileUpdates);

      const verificationUpdates: Record<string, any> = {
        photoUrl: data.photoUrl,
        verificationStatus: 'pending',
        verificationSubmittedAt: nowIso,
        verificationConsentAt: nowIso,
        verificationProvider: 'manual',
        verificationMethod: 'document_upload',
        verificationReference: null,
      };
      await updateDoc(doc(db, 'users', driverId), verificationUpdates);
      const updated = await DriverService.getDriverById(driverId);
      return { ...updated!, ...identity };
    } catch (e) {
      console.error("Error submitting verification documents", e);
      throw e;
    }
  },

  /**
   * Fetches uploaded verification documents for a driver.
   */
  getDriverVerificationDocuments: async (
    driverId: string,
    options?: { throwOnError?: boolean },
  ): Promise<DriverVerificationDocument[]> => {
    try {
      const db = getFirestore();
      const docsColl = collection(db, 'driverVerifications', driverId, 'documents');
      const snap = await getDocs(docsColl);
      return snap.docs.map((d: any) => ({
        id: d.id,
        driverId,
        documentType: (d.data().type || d.id) as any,
        type: d.data().type || d.id,
        storagePath: d.data().storagePath,
        fileUrl: d.data().fileUrl || d.data().downloadUrl,
        downloadUrl: d.data().downloadUrl || d.data().fileUrl,
        status: d.data().status || 'pending',
        submittedAt: d.data().submittedAt || new Date().toISOString(),
        verifiedAt: d.data().verifiedAt,
        rejectionReason: d.data().rejectionReason,
        contentType: d.data().contentType,
        sizeBytes: d.data().sizeBytes,
        governmentIdType: d.data().governmentIdType,
      }));
    } catch (e) {
      console.warn("Could not fetch verification subcollection docs:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  }
};
