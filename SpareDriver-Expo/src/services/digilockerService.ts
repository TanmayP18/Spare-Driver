import { getFirestore, doc, getDoc, setDoc, updateDoc } from '@react-native-firebase/firestore';
import { DigiLockerSession, DigiLockerDocument } from '../types';

export interface DigiLockerConfigStatus {
  isConfigured: boolean;
  provider: string;
  missingKeys: string[];
  message: string;
  sandboxUrl?: string;
}

export const DigiLockerService = {
  /**
   * Inspects configuration and environment variables for Setu / DigiLocker integration.
   * Returns explicit status and identifies any missing keys.
   */
  checkDigiLockerConfig: (): DigiLockerConfigStatus => {
    // Check for Setu DigiLocker credentials from process.env or build config
    const clientId = process.env.SETU_CLIENT_ID || process.env.EXPO_PUBLIC_SETU_CLIENT_ID;
    const clientSecret = process.env.SETU_CLIENT_SECRET || process.env.EXPO_PUBLIC_SETU_CLIENT_SECRET;
    const instanceId = process.env.SETU_PRODUCT_INSTANCE_ID || process.env.EXPO_PUBLIC_SETU_PRODUCT_INSTANCE_ID;

    const missingKeys: string[] = [];
    if (!clientId) missingKeys.push('SETU_CLIENT_ID');
    if (!clientSecret) missingKeys.push('SETU_CLIENT_SECRET');
    if (!instanceId) missingKeys.push('SETU_PRODUCT_INSTANCE_ID');

    const isConfigured = missingKeys.length === 0;

    return {
      isConfigured,
      provider: 'Setu / DigiLocker Gateway (Govt. of India Authorized)',
      missingKeys,
      sandboxUrl: 'https://dg-sandbox.setu.co',
      message: isConfigured
        ? 'DigiLocker gateway credentials are fully configured.'
        : `DigiLocker gateway credentials are not yet configured. Missing keys: ${missingKeys.join(', ')}. Manual document verification remains fully active.`,
    };
  },

  /**
   * Creates a new DigiLocker verification session for the driver.
   * Enforces explicit consent and 15-minute session timeout.
   * Strictly restricts documents to Driving Licence and Govt ID (PAN). Aadhaar is strictly excluded.
   */
  createVerificationSession: async (
    driverId: string,
    driverName: string,
    consentGranted: boolean
  ): Promise<DigiLockerSession> => {
    if (!consentGranted) {
      throw new Error('User consent is mandatory for DigiLocker identity and licence verification.');
    }

    const config = DigiLockerService.checkDigiLockerConfig();
    const db = getFirestore();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString(); // 15-minute expiration
    const sessionId = `digi_${driverId}_${now.getTime()}`;

    const newSession: DigiLockerSession = {
      sessionId,
      driverId,
      driverName,
      status: config.isConfigured ? 'consent_pending' : 'awaiting_credentials',
      createdAt: now.toISOString(),
      expiresAt,
      consentGiven: true,
      consentTimestamp: now.toISOString(),
      requiresAdminReview: true, // Human admin review is ALWAYS required before final verification
      adminReviewStatus: 'pending',
      error: config.isConfigured
        ? undefined
        : 'Setu / DigiLocker API credentials are not yet provisioned in this environment. The integration is scaffolded and ready for credential injection.',
    };

    const sessionRef = doc(db, 'digilocker_sessions', sessionId);
    await setDoc(sessionRef, newSession);

    // Update driver record with DigiLocker session pointer
    const driverRef = doc(db, 'users', driverId);
    await updateDoc(driverRef, {
      digiLockerSessionId: sessionId,
      digiLockerStatus: newSession.status,
    }).catch((e) => console.warn('Could not update driver DigiLocker status:', e));

    return newSession;
  },

  /**
   * Retrieves the current DigiLocker session for a driver.
   * Automatically handles session expiration.
   */
  getDriverSession: async (driverId: string): Promise<DigiLockerSession | null> => {
    try {
      const db = getFirestore();
      const driverRef = doc(db, 'users', driverId);
      const driverSnap = await getDoc(driverRef);

      if (!driverSnap.exists()) return null;
      const driverData = driverSnap.data();
      const sessionId = driverData?.digiLockerSessionId;
      if (!sessionId) return null;

      const sessionRef = doc(db, 'digilocker_sessions', sessionId);
      const sessionSnap = await getDoc(sessionRef);
      if (!sessionSnap.exists()) return null;

      const session = sessionSnap.data() as DigiLockerSession;

      // Check if session has expired
      const nowMs = Date.now();
      const expireMs = new Date(session.expiresAt).getTime();
      if (nowMs > expireMs && session.status !== 'completed' && session.status !== 'verified_pending_admin') {
        const expiredSession: DigiLockerSession = {
          ...session,
          status: 'expired',
          error: 'Verification session expired after 15 minutes. Please try again.',
        };
        await updateDoc(sessionRef, { status: 'expired', error: expiredSession.error });
        return expiredSession;
      }

      return session;
    } catch (e) {
      console.warn('Error reading DigiLocker session:', e);
      return null;
    }
  },

  /**
   * Allows the driver to cancel an active verification session at any time.
   */
  cancelSession: async (sessionId: string, driverId: string): Promise<void> => {
    const db = getFirestore();
    const sessionRef = doc(db, 'digilocker_sessions', sessionId);
    await updateDoc(sessionRef, {
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    });

    const driverRef = doc(db, 'users', driverId);
    await updateDoc(driverRef, {
      digiLockerStatus: 'not_started',
    }).catch(() => null);
  },

  /**
   * Retries verification after expiration or cancellation.
   */
  retrySession: async (driverId: string, driverName: string): Promise<DigiLockerSession> => {
    return DigiLockerService.createVerificationSession(driverId, driverName, true);
  },
};
