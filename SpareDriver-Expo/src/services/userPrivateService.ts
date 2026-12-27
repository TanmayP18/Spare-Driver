import { deleteField, doc, getDoc, getFirestore, writeBatch } from '@react-native-firebase/firestore';
import { EmergencyContact, PrivateGarage } from '../types';
import { sanitizeGarage } from '../utils/customerTrustUtils';
import { validateEmergencyContact } from '../utils/safetySuiteUtils';

const safetyRef = (uid: string) => doc(getFirestore(), 'users', uid, 'private', 'safety');

const garageRef = (uid: string) => doc(getFirestore(), 'users', uid, 'private', 'garage');

const identityRef = (uid: string) => doc(getFirestore(), 'users', uid, 'private', 'identity');

export interface IdentityNumbers {
  drivingLicenceNumber?: string;
  governmentIdNumber?: string;
}

const parseIdentity = (raw: any): IdentityNumbers => ({
  ...(typeof raw?.drivingLicenceNumber === 'string' ? { drivingLicenceNumber: raw.drivingLicenceNumber } : {}),
  ...(typeof raw?.governmentIdNumber === 'string' ? { governmentIdNumber: raw.governmentIdNumber } : {}),
});

const parseGarage = (raw: any): PrivateGarage => ({
  savedCars: sanitizeGarage(raw?.savedCars),
  defaultPickupArea: typeof raw?.defaultPickupArea === 'string' ? raw.defaultPickupArea : '',
});

const parseContact = (raw: any): EmergencyContact | null => {
  const check = validateEmergencyContact(raw?.name, raw?.phone);
  return check.ok ? { ...check.contact, ...(raw.updatedAt ? { updatedAt: raw.updatedAt } : {}) } : null;
};

/** Data only the user and Admin may read: `users/{uid}/private/{safety,garage,identity}`. */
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

  /**
   * My Garage and the default pickup area. Falls back to the old public `users/{uid}` fields only
   * while the private doc does not exist.
   */
  getPrivateGarage: async (uid: string): Promise<PrivateGarage> => {
    const priv = await getDoc(garageRef(uid));
    if (priv.exists()) return parseGarage(priv.data());
    const legacy = await getDoc(doc(getFirestore(), 'users', uid));
    return parseGarage(legacy.data());
  },

  /** Saves the given fields, keeps the others, and clears the old public fields. */
  savePrivateGarage: async (uid: string, changes: Partial<PrivateGarage>): Promise<PrivateGarage> => {
    const next: PrivateGarage = { ...(await UserPrivateService.getPrivateGarage(uid)), ...changes };
    const db = getFirestore();
    const batch = writeBatch(db);
    batch.set(garageRef(uid), { ...next, updatedAt: new Date().toISOString() });
    batch.update(doc(db, 'users', uid), { savedCars: deleteField(), defaultPickupArea: deleteField() });
    await batch.commit();
    return next;
  },

  /** Licence and ID numbers. Falls back to the old public fields while the private doc does not exist. */
  getIdentityNumbers: async (uid: string): Promise<IdentityNumbers> => {
    const priv = await getDoc(identityRef(uid));
    if (priv.exists()) return parseIdentity(priv.data());
    const legacy = await getDoc(doc(getFirestore(), 'users', uid));
    return parseIdentity(legacy.data());
  },

  /** Saves the numbers privately and clears the old public fields. */
  saveIdentityNumbers: async (uid: string, identity: IdentityNumbers): Promise<void> => {
    const db = getFirestore();
    const batch = writeBatch(db);
    batch.set(identityRef(uid), { ...parseIdentity(identity), updatedAt: new Date().toISOString() });
    batch.update(doc(db, 'users', uid), { drivingLicenceNumber: deleteField(), governmentIdNumber: deleteField() });
    await batch.commit();
  },

  /** Moves the signed-in user's own numbers out of the public profile. Never throws. */
  hideLegacyIdentityNumbers: async (uid: string): Promise<void> => {
    try {
      const legacy = parseIdentity((await getDoc(doc(getFirestore(), 'users', uid))).data());
      if (Object.keys(legacy).length === 0) return;
      const saved = await getDoc(identityRef(uid));
      await UserPrivateService.saveIdentityNumbers(uid, saved.exists() ? parseIdentity(saved.data()) : legacy);
    } catch (e) {
      console.warn('ID numbers not moved to the private profile yet:', (e as any)?.code);
    }
  },
};
