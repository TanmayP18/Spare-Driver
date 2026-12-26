import { getFirestore, doc, getDoc, updateDoc } from '@react-native-firebase/firestore';
import { CustomerProfile, EmergencyContact } from '../types';
import { validateEmergencyContact } from '../utils/safetySuiteUtils';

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

  /** Reads the customer's own default emergency contact; null when unset or malformed. */
  getEmergencyContact: async (uid: string): Promise<EmergencyContact | null> => {
    const snap = await getDoc(doc(getFirestore(), 'users', uid));
    const raw = snap.data()?.emergencyContact;
    const check = validateEmergencyContact(raw?.name, raw?.phone);
    return check.ok ? { ...check.contact, ...(raw.updatedAt ? { updatedAt: raw.updatedAt } : {}) } : null;
  },

  /** Saves the default emergency contact, or removes it when given null. */
  saveEmergencyContact: async (uid: string, contact: EmergencyContact | null): Promise<void> => {
    await updateDoc(doc(getFirestore(), 'users', uid), { emergencyContact: contact });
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
