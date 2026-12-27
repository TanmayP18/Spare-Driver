import { getFirestore, doc, getDoc, setDoc, updateDoc } from '@react-native-firebase/firestore';
import { CustomerProfile } from '../types';
import { isCustomerPhoneVerified } from '../utils/customerTrustUtils';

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
  },

  /** Saves a number the customer has just verified by OTP, and reserves it for the customer role. */
  updateVerifiedPhone: async (uid: string, name: string, localPhone: string): Promise<void> => {
    await CustomerService.updateCustomerProfile(uid, { name, phone: `+91${localPhone}`, phoneVerified: true });
    try {
      const ref = doc(getFirestore(), 'phone_registry', localPhone);
      const existing = await getDoc(ref);
      if (!existing.exists()) await setDoc(ref, { role: 'customer', createdAt: new Date().toISOString() });
    } catch (e) {
      console.warn('Phone registry not updated:', e);
    }
  },
};
