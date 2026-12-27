import { doc, getDoc, getFirestore, setDoc } from '@react-native-firebase/firestore';
import type { RegistrationRole } from '../types';

/**
 * Reserves a number the person has just verified by OTP, so nobody else can register with it.
 * Never throws: the profile already holds the verified number, and the registry is only a guard.
 */
export async function reservePhone(localPhone: string, role: RegistrationRole): Promise<void> {
  try {
    const ref = doc(getFirestore(), 'phone_registry', localPhone);
    const existing = await getDoc(ref);
    if (!existing.exists()) await setDoc(ref, { role, createdAt: new Date().toISOString() });
  } catch (e) {
    console.warn('Phone registry not updated:', e);
  }
}
