import { getFirestore, doc, getDoc, updateDoc } from '@react-native-firebase/firestore';
import { CustomerProfile } from '../types';
import { SavedGarageCar, isCustomerPhoneVerified, sanitizeGarage } from '../utils/customerTrustUtils';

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
        completedTrips: data.completedTrips || 0,
        phoneVerified: isCustomerPhoneVerified(data),
        customerOwnerVerified: data.customerOwnerVerified === true,
        savedCars: sanitizeGarage(data.savedCars),
        defaultPickupArea: typeof data.defaultPickupArea === 'string' ? data.defaultPickupArea : '',
      } as CustomerProfile;
    } catch (e) {
      console.error("Failed to fetch customer profile", e);
      return null;
    }
  },

  /** Replaces the customer's My Garage list. */
  saveGarage: async (uid: string, savedCars: SavedGarageCar[]): Promise<void> => {
    await updateDoc(doc(getFirestore(), 'users', uid), { savedCars });
  },

  saveDefaultPickupArea: async (uid: string, defaultPickupArea: string): Promise<void> => {
    await updateDoc(doc(getFirestore(), 'users', uid), { defaultPickupArea });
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
