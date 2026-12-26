import { deleteField, doc, getDoc, getFirestore, writeBatch } from '@react-native-firebase/firestore';
import { EmergencyContact } from '../types';
import { validateEmergencyContact } from '../utils/safetySuiteUtils';

const safetyRef = (uid: string) => doc(getFirestore(), 'users', uid, 'private', 'safety');

const parseContact = (raw: any): EmergencyContact | null => {
  const check = validateEmergencyContact(raw?.name, raw?.phone);
  return check.ok ? { ...check.contact, ...(raw.updatedAt ? { updatedAt: raw.updatedAt } : {}) } : null;
};

/** Data only the user and Admin may read: `users/{uid}/private/safety`. */
export const UserPrivateService = {
  /**
   * The default emergency contact, or null when unset. Falls back to the old public
   * `users/{uid}.emergencyContact` field only while the private doc does not exist.
   */
  getEmergencyContact: async (uid: string): Promise<EmergencyContact | null> => {
    const priv = await getDoc(safetyRef(uid));
    if (priv.exists()) return parseContact(priv.data()?.emergencyContact);
    const legacy = await getDoc(doc(getFirestore(), 'users', uid));
    return parseContact(legacy.data()?.emergencyContact);
  },

  /** Saves the contact, or removes it when given null, and clears the old public field. */
  saveEmergencyContact: async (uid: string, contact: EmergencyContact | null): Promise<void> => {
    const db = getFirestore();
    const batch = writeBatch(db);
    batch.set(safetyRef(uid), { emergencyContact: contact, updatedAt: new Date().toISOString() });
    batch.update(doc(db, 'users', uid), { emergencyContact: deleteField() });
    await batch.commit();
  },
};
