import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithCredential,
} from '@react-native-firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from '@react-native-firebase/firestore';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { normalizeResetEmail } from '../utils/forgotPasswordUtils';

/** Normalises an Indian mobile number to 10 digits (`^[6-9]\d{9}$`) without native imports. */
export function normalizeIndianPhone(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Privacy-safe non-PII record stored under `phone_registry/{normalizedPhone}`. */
export interface PhoneRegistryRecord {
  role: 'customer' | 'driver';
  createdAt: string;
}

/** Pure check: blocks any new signup when a normalized phone already holds a role. */
export function checkPhoneRegistryConflict(
  existingRole: unknown,
  _requestedRole: 'customer' | 'driver'
): { blocked: boolean; existingRole?: 'customer' | 'driver' } {
  if (existingRole === 'customer' || existingRole === 'driver') {
    return { blocked: true, existingRole };
  }
  return { blocked: false };
}

function createPhoneRegisteredError(existingRole: 'customer' | 'driver'): Error & {
  code: string;
  existingRole: 'customer' | 'driver';
} {
  const err = new Error(
    `This mobile number is already registered as a ${existingRole}. Each mobile number can only hold one role.`
  ) as Error & { code: string; existingRole: 'customer' | 'driver' };
  err.code = 'auth/phone-already-registered';
  err.existingRole = existingRole;
  return err;
}

export interface GoogleUserPrefill {
  uid: string;
  email: string;
  displayName: string;
  authProvider?: 'google' | 'password';
}

export interface GoogleSignInResult {
  status: 'existing_user' | 'needs_onboarding' | 'cancelled';
  role?: string;
  user?: GoogleUserPrefill;
}

let googleConfigured = false;
let emailSignupInFlight = false;

/** Indicates an email/password signup is actively creating its Firestore profile doc. */
export function isEmailPasswordSignupInFlight(): boolean {
  return emailSignupInFlight;
}

/** Returns true strictly when Firebase Auth providerData includes 'google.com'. */
export function isGoogleAuthUser(firebaseUser: any): boolean {
  if (!firebaseUser || !Array.isArray(firebaseUser.providerData)) {
    return false;
  }
  return firebaseUser.providerData.some((p: any) => p?.providerId === 'google.com');
}

export type AuthProfileResolution =
  | { status: 'ready'; role: string }
  | { status: 'signup_in_flight' }
  | { status: 'needs_profile_completion'; profile: GoogleUserPrefill }
  | { status: 'error'; error: { code?: string; message: string } };

/** Resolves Firestore profile snapshot/error safely without misclassifying password or error states as Google. */
export function resolveAuthProfileSnapshot(params: {
  currentUser: any;
  snapshotExists: boolean;
  snapshotData?: Record<string, any> | null;
  snapshotError?: { code?: string; message?: string } | null;
  signupInFlight?: boolean;
}): AuthProfileResolution {
  const { currentUser, snapshotExists, snapshotData, snapshotError, signupInFlight } = params;
  if (snapshotError) {
    return {
      status: 'error',
      error: {
        code: snapshotError.code,
        message: snapshotError.message || 'Unable to load user profile.',
      },
    };
  }
  if (snapshotExists && snapshotData?.role) {
    return { status: 'ready', role: String(snapshotData.role) };
  }
  if (signupInFlight) {
    return { status: 'signup_in_flight' };
  }
  const authProvider: 'google' | 'password' = isGoogleAuthUser(currentUser) ? 'google' : 'password';
  return {
    status: 'needs_profile_completion',
    profile: {
      uid: currentUser?.uid || '',
      email: currentUser?.email || '',
      displayName: currentUser?.displayName || '',
      authProvider,
    },
  };
}

/** Builds a users/{uid} document payload compliant with Firestore validNewUser() rules. */
export function buildUserProfilePayload(
  uid: string,
  email: string,
  role: 'customer' | 'driver',
  data: { fullName: string; phone: string; experience?: number; basicRate?: number; phoneVerified?: boolean }
): Record<string, any> {
  const baseDoc: Record<string, any> = {
    id: uid,
    email: email.trim().toLowerCase(),
    role,
    name: data.fullName.trim(),
    phone: data.phone,
    status: 'active',
    rating: 5.0,
    completedTrips: 0,
    reputationScore: 100,
    level: 1,
    createdAt: new Date().toISOString(),
  };
  if (data.phoneVerified === true) {
    baseDoc.phoneVerified = true;
  }

  if (role === 'driver') {
    return {
      ...baseDoc,
      experienceYears: Number.isFinite(data.experience) ? data.experience : 0,
      indicativeRate: data.basicRate || 100,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
      verificationStatus: 'unverified',
    };
  }
  return baseDoc;
}

/** Maps Firebase Auth & Firestore profile write errors into localized translation keys. */
export function mapEmailAuthError(err: any): { translationKey: string } {
  const code = String(err?.code || '');
  const message = String(err?.message || '');

  if (code === 'auth/invalid-email') {
    return { translationKey: 'authErrorInvalidEmail' };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password'
  ) {
    return { translationKey: 'authErrorInvalidCredentials' };
  }
  if (code === 'auth/user-disabled') {
    return { translationKey: 'authErrorUserDisabled' };
  }
  if (code === 'auth/email-already-in-use') {
    return { translationKey: 'authErrorEmailInUse' };
  }
  if (code === 'auth/phone-already-registered') {
    return { translationKey: 'authErrorPhoneAlreadyRegistered' };
  }
  if (code === 'auth/weak-password') {
    return { translationKey: 'authErrorWeakPassword' };
  }
  if (code === 'auth/too-many-requests') {
    return { translationKey: 'authErrorTooManyRequests' };
  }
  if (code === 'auth/network-request-failed') {
    return { translationKey: 'authErrorNetwork' };
  }
  if (code === 'firestore/permission-denied' || code === 'permission-denied' || message.includes('PERMISSION_DENIED')) {
    return { translationKey: 'authErrorProfilePermissionDenied' };
  }
  return { translationKey: 'authErrorGeneric' };
}

/** Reads Web Client ID from env or android/app/google-services.json without hardcoding keys in source. */
export function getGoogleWebClientId(): string | undefined {
  const fromEnv = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }
  try {
    const gs = require('../../android/app/google-services.json');
    const clients = Array.isArray(gs?.client) ? gs.client : [];
    for (const client of clients) {
      const oauthList = Array.isArray(client?.oauth_client) ? client.oauth_client : [];
      const webClient = oauthList.find((o: any) => o?.client_type === 3 && o?.client_id);
      if (webClient?.client_id) {
        return String(webClient.client_id);
      }
    }
  } catch {
    // Fallback ignored in test/non-Android environments
  }
  return undefined;
}

export function configureGoogleSignIn(): void {
  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw new Error('GOOGLE_CONFIG_MISSING: Web Client ID could not be resolved.');
  }
  if (!googleConfigured) {
    GoogleSignin.configure({
      webClientId,
    });
    googleConfigured = true;
  }
}

export function mapGoogleSignInError(err: any): { isCancelled: boolean; translationKey: string } {
  if (isErrorWithCode(err)) {
    if (err.code === statusCodes.SIGN_IN_CANCELLED) {
      return { isCancelled: true, translationKey: 'googleSignInCancelled' };
    }
    if (err.code === statusCodes.IN_PROGRESS) {
      return { isCancelled: false, translationKey: 'googleSignInInProgress' };
    }
    if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return { isCancelled: false, translationKey: 'googlePlayServicesUnavailable' };
    }
    if (String(err.code) === '10' || String(err.code) === 'DEVELOPER_ERROR') {
      return { isCancelled: false, translationKey: 'googleDeveloperError' };
    }
  }
  const msg = String(err?.message || '');
  if (msg.includes('DEVELOPER_ERROR') || /\b10:\b/.test(msg) || msg.includes('GOOGLE_CONFIG_MISSING')) {
    return { isCancelled: false, translationKey: 'googleDeveloperError' };
  }
  return { isCancelled: false, translationKey: 'googleSignInFailed' };
}

export const AuthService = {
  login: async (email: string, password: string): Promise<void> => {
    const auth = getAuth();
    await signInWithEmailAndPassword(auth, email.trim(), password);
  },

  /**
   * Single exact-phone lookup against `phone_registry/{normalizedPhone}` (never lists).
   * Used exclusively during new account registration to enforce one role per mobile number.
   */
  checkPhoneRegistered: async (
    rawPhone: string
  ): Promise<{ registered: boolean; role?: 'customer' | 'driver'; normalizedPhone: string | null }> => {
    const normalizedPhone = normalizeIndianPhone(rawPhone);
    if (!normalizedPhone) return { registered: false, normalizedPhone: null };
    const db = getFirestore();
    const snap = await getDoc(doc(db, 'phone_registry', normalizedPhone));
    if (snap.exists()) {
      const existingRole = snap.data()?.role;
      const conflict = checkPhoneRegistryConflict(existingRole, 'customer');
      if (conflict.blocked) {
        return { registered: true, role: conflict.existingRole, normalizedPhone };
      }
    }
    return { registered: false, normalizedPhone };
  },

  registerCustomer: async (data: any): Promise<void> => {
    const auth = getAuth();
    const db = getFirestore();
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    const normalizedPhone = normalizeIndianPhone(data.phone);
    if (normalizedPhone) {
      const check = await AuthService.checkPhoneRegistered(normalizedPhone);
      if (check.registered && check.role) {
        throw createPhoneRegisteredError(check.role);
      }
    }
    emailSignupInFlight = true;
    let createdUser: any = null;
    try {
      const creds = await createUserWithEmailAndPassword(auth, cleanEmail, data.password);
      createdUser = creds.user;
      const payload = buildUserProfilePayload(creds.user.uid, cleanEmail, 'customer', data);
      await setDoc(doc(db, 'users', creds.user.uid), payload);
      if (normalizedPhone) {
        const registryPayload: PhoneRegistryRecord = {
          role: 'customer',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'phone_registry', normalizedPhone), registryPayload);
      }
    } catch (e) {
      if (createdUser) {
        try {
          await createdUser.delete();
        } catch {
          await signOut(auth).catch(() => {});
        }
      }
      throw e;
    } finally {
      emailSignupInFlight = false;
    }
  },

  registerDriver: async (data: any): Promise<void> => {
    const auth = getAuth();
    const db = getFirestore();
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    const normalizedPhone = normalizeIndianPhone(data.phone);
    if (normalizedPhone) {
      const check = await AuthService.checkPhoneRegistered(normalizedPhone);
      if (check.registered && check.role) {
        throw createPhoneRegisteredError(check.role);
      }
    }
    emailSignupInFlight = true;
    let createdUser: any = null;
    try {
      const creds = await createUserWithEmailAndPassword(auth, cleanEmail, data.password);
      createdUser = creds.user;
      const payload = buildUserProfilePayload(creds.user.uid, cleanEmail, 'driver', data);
      await setDoc(doc(db, 'users', creds.user.uid), payload);
      if (normalizedPhone) {
        const registryPayload: PhoneRegistryRecord = {
          role: 'driver',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'phone_registry', normalizedPhone), registryPayload);
      }
    } catch (e) {
      if (createdUser) {
        try {
          await createdUser.delete();
        } catch {
          await signOut(auth).catch(() => {});
        }
      }
      throw e;
    } finally {
      emailSignupInFlight = false;
    }
  },

  signInWithGoogle: async (): Promise<GoogleSignInResult> => {
    configureGoogleSignIn();
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      return { status: 'cancelled' };
    }

    let idToken = response.data?.idToken;
    if (!idToken) {
      const tokens = await GoogleSignin.getTokens();
      idToken = tokens?.idToken || null;
    }
    if (!idToken) {
      throw new Error('GOOGLE_MISSING_ID_TOKEN');
    }

    const auth = getAuth();
    const db = getFirestore();
    const credential = GoogleAuthProvider.credential(idToken);
    const creds = await signInWithCredential(auth, credential);

    const prefill: GoogleUserPrefill = {
      uid: creds.user.uid,
      email: creds.user.email || response.data.user.email || '',
      displayName: creds.user.displayName || response.data.user.name || '',
      authProvider: 'google',
    };

    const userSnap = await getDoc(doc(db, 'users', creds.user.uid));
    if (userSnap.exists() && userSnap.data()?.role) {
      return {
        status: 'existing_user',
        role: userSnap.data()?.role,
        user: prefill,
      };
    }

    return {
      status: 'needs_onboarding',
      user: prefill,
    };
  },

  completeGoogleRegistration: async (
    role: 'customer' | 'driver',
    data: { fullName: string; phone: string; experience?: number; basicRate?: number; phoneVerified?: boolean }
  ): Promise<void> => {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No authenticated user found.');
    }

    const normalizedPhone = normalizeIndianPhone(data.phone);
    if (normalizedPhone) {
      const check = await AuthService.checkPhoneRegistered(normalizedPhone);
      if (check.registered && check.role) {
        throw createPhoneRegisteredError(check.role);
      }
    }

    const db = getFirestore();
    const payload = buildUserProfilePayload(currentUser.uid, currentUser.email || '', role, data);
    await setDoc(doc(db, 'users', currentUser.uid), payload);
    if (normalizedPhone) {
      const registryPayload: PhoneRegistryRecord = {
        role,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'phone_registry', normalizedPhone), registryPayload);
    }
  },

  resetPassword: async (email: string): Promise<void> => {
    const auth = getAuth();
    const cleanEmail = normalizeResetEmail(email);
    if (!cleanEmail) {
      const err: any = new Error('auth/missing-email');
      err.code = 'auth/missing-email';
      throw err;
    }
    await sendPasswordResetEmail(auth, cleanEmail);
  },

  logout: async (): Promise<void> => {
    const auth = getAuth();
    // Close the departing user's live share while they are still authenticated
    // (Firestore rules only let the owner stop it). Lazy-required so the auth
    // service does not pull expo-location into every importer.
    const departingUid = auth.currentUser?.uid;
    if (departingUid) {
      try {
        const { stopLiveTracking } = require('../utils/liveTrackingManager');
        await stopLiveTracking(departingUid);
      } catch {
        // Never block sign-out on live-share cleanup.
      }
      try {
        // Drop the departing user's scheduled trip reminders so they never
        // fire on a device that is now signed out (or used by someone else).
        const { cancelAllUserTripReminders } = require('../utils/tripReminderScheduler');
        await cancelAllUserTripReminders(departingUid);
      } catch {
        // Never block sign-out on reminder cleanup.
      }
    }
    await signOut(auth);
    try {
      await GoogleSignin.signOut();
    } catch {
      // Ignore if signed in via email/password or Play Services is unavailable
    }
  },
};
