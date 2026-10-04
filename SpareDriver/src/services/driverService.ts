import { getFirestore, collection, getDocs, doc, getDoc, updateDoc, query, where } from '@react-native-firebase/firestore';
import { DriverSummary } from '../types';

export const DriverService = {
  getAvailableDrivers: async (date: string, time: string, durationHours: number = 4): Promise<DriverSummary[]> => {
    try {
      const db = getFirestore();
      
      // 1. Get all drivers
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('role', '==', 'driver'));
      const snapshot = await getDocs(q);
      
      const allDrivers = snapshot.docs.map((docSnap: any) => {
        const data = docSnap.data();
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
          indicativeRate: data.indicativeRate || 0,
          verificationStatus: data.verificationStatus || 'unverified',
          about: data.about || '',
          reputationScore: data.reputationScore || 0,
          level: data.level || 1,
        } as unknown as DriverSummary;
      });

      // 2. Get all blocks for the requested date
      const blocksRef = collection(db, 'blocks');
      const blocksQ = query(blocksRef, where('date', '==', date));
      const blocksSnap = await getDocs(blocksQ);
      const blocks = blocksSnap.docs.map(d => d.data());

      // 3. Filter drivers
      const toMinutes = (timeStr: string) => {
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + (m || 0);
      };

      const reqStart = toMinutes(time);
      const reqEnd = reqStart + durationHours * 60;

      const availableDrivers = allDrivers.filter(driver => {
        const driverBlocks = blocks.filter(b => b.driverId === driver.id);
        
        // Check overlap for each block
        for (const block of driverBlocks) {
          const blockStart = toMinutes(block.startTime);
          const blockEnd = toMinutes(block.endTime);
          
          if (reqStart < blockEnd && reqEnd > blockStart) {
            return false; // overlap found, driver is NOT available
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
        indicativeRate: data.indicativeRate || 0,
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
