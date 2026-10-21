import { getFirestore, doc, getDoc, updateDoc } from '@react-native-firebase/firestore';
import { CustomerProfile } from '../types';

export const CustomerService = {
  getCustomerProfile: async (uid: string): Promise<CustomerProfile | null> => {
    try {
      const db = getFirestore();
      const docSnap = await getDoc(doc(db, 'users', uid));
      if (!docSnap.exists()) return null;
      
      const data = docSnap.data()!;
      return {
        id: docSnap.id,
        name: data.name || 'Unknown',
        email: data.email || '',
        phone: data.phone || '',
        status: data.status || 'active',
        rating: data.rating || 5.0,
        completedTrips: data.completedTrips || 0
      } as CustomerProfile;
    } catch (e) {
      console.error("Failed to fetch customer profile", e);
      return null;
    }
  },

  updateCustomerProfile: async (uid: string, updates: Partial<CustomerProfile>): Promise<void> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'users', uid), updates);
    } catch (e) {
      console.error("Failed to update customer profile", e);
      throw e;
    }
  }
};
