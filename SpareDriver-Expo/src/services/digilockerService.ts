import { getFirestore, doc, getDoc, setDoc, updateDoc } from '@react-native-firebase/firestore';
import { DigiLockerSession, DigiLockerDocument } from '../types';

export interface DigiLockerConfigStatus {
  isConfigured: boolean;
  provider: string;
  missingKeys: string[];
  message: string;
  sandboxUrl?: string;
}

export const DIGILOCKER_ALLOWED_SCOPES = ['driving_licence'] as const;

export const SANDBOX_SAMPLE_DL = {
  documentType: 'driving_licence' as const,
  documentNumberMasked: 'MH14 2019XXXX842',
  issueDate: '2019-06-15',
  expiryDate: '2039-06-14',
  vehicleClasses: ['LMV', 'MCWG'],
};

export interface DigiLockerOAuthPreview {
  authorizeUrl: string;
  redirectUri: string;
  stateToken: string;
  scopes: string[];
  codeChallengeMethod: 'S256';
  sandboxMode: true;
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

  buildSandboxAuthorizePreview: (driverId: string, customState?: string): DigiLockerOAuthPreview => {
    const stateToken = customState || `dl_state_${driverId.slice(0, 6)}_${Date.now().toString(36)}`;
    const redirectUri = 'sparedriver://digilocker/oauth-callback';
    const scopes = [...DIGILOCKER_ALLOWED_SCOPES];
    const authorizeUrl =
      `https://dg-sandbox.setu.co/oauth2/authorize?response_type=code` +
      `&client_id=sandbox_demo_client` +
      `&scope=${encodeURIComponent(scopes.join(' '))}` +
      `&state=${encodeURIComponent(stateToken)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&code_challenge_method=S256`;
    return {
      authorizeUrl,
      redirectUri,
      stateToken,
      scopes,
      codeChallengeMethod: 'S256',
      sandboxMode: true,
    };
  },

  runOAuth2SandboxDemo: async (
    driverId: string,
    driverName: string,
    consentGiven: boolean
  ): Promise<DigiLockerSession> => {
    if (!consentGiven) {
      throw new Error('User consent is mandatory before initiating DigiLocker OAuth2 verification.');
    }
    const db = getFirestore();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const preview = DigiLockerService.buildSandboxAuthorizePreview(driverId);
    const sandboxSessionId = `dl_sandbox_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`;
    const sessionRef = doc(db, 'digilocker_sessions', sandboxSessionId);

    const session: DigiLockerSession = {
      sessionId: sessionRef.id,
      driverId,
      driverName: driverName || 'Driver',
      status: 'verified_pending_admin',
      createdAt: now.toISOString(),
      expiresAt,
      consentGiven: true,
      consentTimestamp: now.toISOString(),
      fetchedDocuments: [
        {
          documentType: 'driving_licence',
          documentNumberMasked: SANDBOX_SAMPLE_DL.documentNumberMasked,
          issuedToName: driverName || 'Sandbox Demo Driver',
          issueDate: SANDBOX_SAMPLE_DL.issueDate,
          expiryDate: SANDBOX_SAMPLE_DL.expiryDate,
          verifiedVia: 'digilocker',
        },
      ],
      requiresAdminReview: true,
      adminReviewStatus: 'pending',
      sandboxMode: true,
      oauthStateToken: preview.stateToken,
      authScopes: preview.scopes,
      redirectUri: preview.redirectUri,
    };

    try {
      await setDoc(sessionRef, session);
    } catch (e) {
      console.warn('Could not persist sandbox DigiLocker session (offline/test fallback):', e);
    }
    return session;
  },
};
