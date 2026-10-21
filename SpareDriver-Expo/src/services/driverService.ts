import { getFirestore, collection, getDocs, doc, getDoc, updateDoc, query, where } from '@react-native-firebase/firestore';
import { DriverSummary, ScheduleBlock } from '../types';
import { createTimeInterval, hasIntervalOverlap, blockToInterval } from '../utils/scheduleUtils';

export const DriverService = {
  getAvailableDrivers: async (
    date: string, 
    time: string, 
    durationHours: number = 4,
    endDate?: string
  ): Promise<DriverSummary[]> => {
    try {
      const db = getFirestore();
      
      // 1. Get all drivers
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('role', '==', 'driver'));
      const snapshot = await getDocs(q);
      
      const allDrivers = snapshot.docs.map((docSnap: any) => {
        const data = docSnap.data();
        const dailyRateLocal = data.dailyRateLocal || (data.indicativeRate ? data.indicativeRate * 8 : 800);
        const dailyRateOutstation = data.dailyRateOutstation || Math.round(dailyRateLocal * 1.25);
        return {
          id: docSnap.id,
          name: data.name || 'Unknown Driver',
          initials: data.name ? data.name.substring(0, 2).toUpperCase() : 'DR',
          rating: data.rating || 5.0,
          avgRating: data.rating || 5.0,
          reviewCount: data.completedTrips || 0,
          isRecommended: false,
          completedTrips: data.completedTrips || 0,
          experienceYears: data.experienceYears || 0,
          indicativeRate: data.indicativeRate || Math.round(dailyRateLocal / 8),
          dailyRateLocal,
          dailyRateOutstation,
          extraHourRate: data.extraHourRate || 100,
          distanceRatePerKm: data.distanceRatePerKm || 0,
          verificationStatus: data.verificationStatus || 'unverified',
          about: data.about || '',
          reputationScore: data.reputationScore || 0,
          level: data.level || 1,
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

      return availableDrivers;
    } catch (e) {
      console.error("Error fetching drivers", e);
      return [];
    }
  },
  
  getDriverById: async (id: string): Promise<DriverSummary | undefined> => {
    try {
      const db = getFirestore();
      const docSnap = await getDoc(doc(db, 'users', id));
      if (!docSnap.exists()) return undefined;
      const data = docSnap.data()!;
      const dailyRateLocal = data.dailyRateLocal || (data.indicativeRate ? data.indicativeRate * 8 : 800);
      const dailyRateOutstation = data.dailyRateOutstation || Math.round(dailyRateLocal * 1.25);
      return {
        id: docSnap.id,
        name: data.name || 'Unknown Driver',
        initials: data.name ? data.name.substring(0, 2).toUpperCase() : 'DR',
        rating: data.rating || 5.0,
        avgRating: data.rating || 5.0,
        reviewCount: data.completedTrips || 0,
        isRecommended: false,
        completedTrips: data.completedTrips || 0,
        experienceYears: data.experienceYears || 0,
        indicativeRate: data.indicativeRate || Math.round(dailyRateLocal / 8),
        dailyRateLocal,
        dailyRateOutstation,
        extraHourRate: data.extraHourRate || 100,
        distanceRatePerKm: data.distanceRatePerKm || 0,
        verificationStatus: data.verificationStatus || 'unverified',
        about: data.about || '',
        phone: data.phone,
        reputationScore: data.reputationScore || 0,
        level: data.level || 1,
      } as unknown as DriverSummary;
    } catch (e) {
      console.error("Error fetching driver by ID", e);
      return undefined;
    }
  },

  updateProfile: async (id: string, updates: Partial<DriverSummary>): Promise<DriverSummary> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'users', id), updates);
      const updated = await DriverService.getDriverById(id);
      return updated!;
    } catch (e) {
      console.error("Error updating profile", e);
      throw e;
    }
  }
};
