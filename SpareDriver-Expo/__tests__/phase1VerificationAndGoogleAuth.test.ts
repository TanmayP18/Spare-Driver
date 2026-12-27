import {
  DL_MAX_LENGTH,
  DL_VEHICLE_CLASSES,
  GOV_ID_RULES,
  MAX_SPARK_BASE64_BYTES,
  containsForbiddenAadhaarInput,
  getBase64PayloadBytes,
  normalizeGovIdInput,
  normalizeIndianDLInput,
  validateDlExpiryDate,
  validateDlVehicleClasses,
  validateGovId,
  validateIndianDL,
  validateSparkBase64Size,
} from '../src/utils/verificationRules';
import { StorageService, assertSparkBase64WithinLimit } from '../src/services/storageService';
import { DriverService } from '../src/services/driverService';
import {
  AuthService,
  buildUserProfilePayload,
  checkPhoneRegistryConflict,
  getGoogleWebClientId,
  isEmailPasswordSignupInFlight,
  isGoogleAuthUser,
  mapEmailAuthError,
  mapGoogleSignInError,
  resolveAuthProfileSnapshot,
} from '../src/services/authService';
import { translations } from '../src/i18n/translations';

const mockUsersDb = new Map<string, any>();
const mockDocsDb = new Map<string, any>();
const mockPhoneRegistryDb = new Map<string, any>();

let mockFirebaseCurrentUser: any = null;
const mockDeleteUser = jest.fn(async () => {
  mockFirebaseCurrentUser = null;
});
const mockSignInWithEmail = jest.fn(async () => ({ user: mockFirebaseCurrentUser }));
const mockCreateUserWithEmail = jest.fn(async (_auth: any, email: string) => {
  mockFirebaseCurrentUser = {
    uid: 'new_pw_uid_1',
    email,
    displayName: null,
    providerData: [{ providerId: 'password', email }],
    delete: mockDeleteUser,
  };
  return { user: mockFirebaseCurrentUser };
});
const mockSignOutFirebase = jest.fn(async () => {
  mockFirebaseCurrentUser = null;
});
const mockSignInWithCredential = jest.fn(async (_auth: any, _cred: any) => {
  return { user: mockFirebaseCurrentUser };
});
const mockGoogleAuthCredential = jest.fn((idToken: string) => ({ providerId: 'google.com', idToken }));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    get currentUser() {
      return mockFirebaseCurrentUser;
    },
  })),
  signInWithEmailAndPassword: (...args: any[]) => (mockSignInWithEmail as any)(...args),
  createUserWithEmailAndPassword: (...args: any[]) => (mockCreateUserWithEmail as any)(...args),
  signOut: (...args: any[]) => (mockSignOutFirebase as any)(...args),
  sendPasswordResetEmail: jest.fn(),
  GoogleAuthProvider: {
    credential: (idToken: string) => mockGoogleAuthCredential(idToken),
  },
  signInWithCredential: (...args: any[]) => (mockSignInWithCredential as any)(...args),
}));

const mockSetDoc = jest.fn(async (docRef: any, data: any) => {
  if (docRef.path?.includes('driverVerifications')) {
    mockDocsDb.set(docRef.path, { ...data, id: docRef.id });
  } else if (docRef.path?.startsWith('phone_registry/')) {
    mockPhoneRegistryDb.set(docRef.id, { ...data });
  } else {
    mockUsersDb.set(docRef.id, { ...data, id: docRef.id });
  }
});

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: (_db: any, ...parts: string[]) => ({ name: parts[parts.length - 1], path: parts.join('/') }),
  doc: (_db: any, ...parts: string[]) => ({ id: parts[parts.length - 1], path: parts.join('/') }),
  getDoc: jest.fn(async (docRef: any) => {
    const data = docRef.path?.startsWith('phone_registry/')
      ? mockPhoneRegistryDb.get(docRef.id)
      : mockUsersDb.get(docRef.id);
    return {
      exists: () => !!data,
      data: () => data,
      id: docRef.id,
    };
  }),
  setDoc: (...args: any[]) => (mockSetDoc as any)(...args),
  updateDoc: jest.fn(async (docRef: any, updates: any) => {
    const existing = mockUsersDb.get(docRef.id) || {};
    mockUsersDb.set(docRef.id, { ...existing, ...updates, id: docRef.id });
  }),
  getDocs: jest.fn(async () => ({ docs: [], size: 0, empty: true })),
  query: jest.fn(),
  where: jest.fn(),
  deleteField: () => undefined,
  writeBatch: () => ({ set: jest.fn(), update: jest.fn(), commit: async () => undefined }),
}));

const mockGoogleConfigure = jest.fn();
const mockHasPlayServices = jest.fn(async () => true);
const mockGoogleSignIn = jest.fn();
const mockGoogleSignOut = jest.fn(async () => null);
const mockGetTokens = jest.fn(async () => ({ idToken: 'fallback_id_token', accessToken: 'access_tok' }));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: (...args: any[]) => mockGoogleConfigure(...args),
    hasPlayServices: (...args: any[]) => (mockHasPlayServices as any)(...args),
    signIn: (...args: any[]) => (mockGoogleSignIn as any)(...args),
    signOut: (...args: any[]) => (mockGoogleSignOut as any)(...args),
    getTokens: (...args: any[]) => (mockGetTokens as any)(...args),
  },
  isSuccessResponse: (res: any) => res?.type === 'success',
  isErrorWithCode: (err: any) => Boolean(err && typeof err === 'object' && 'code' in err),
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
  },
}));

describe('Phase 1: Manual Driver Verification & Google Sign-In', () => {
  beforeEach(() => {
    mockUsersDb.clear();
    mockDocsDb.clear();
    jest.clearAllMocks();
    mockFirebaseCurrentUser = null;
  });

  describe('Part A: Verification Input Validation, Expiry, Vehicle Classes & 250 KB Guard', () => {
    test('DL normalization enforces uppercase and DL_MAX_LENGTH', () => {
      expect(normalizeIndianDLInput('mh12 20180012345@#extra')).toBe('MH12 20180012345EX'.slice(0, DL_MAX_LENGTH));
      expect(validateIndianDL('MH12 20180012345')).toBe(true);
      expect(validateIndianDL('12345')).toBe(false);
    });

    test('DL expiry date rejects past/malformed dates and flags expiring within 30 days', () => {
      const refDate = new Date(2026, 4, 15); // 2026-05-15

      expect(validateDlExpiryDate('', refDate)).toMatchObject({ valid: false, errorReason: 'missing' });
      expect(validateDlExpiryDate('2026-02-30', refDate)).toMatchObject({ valid: false, errorReason: 'format' });
      expect(validateDlExpiryDate('2026-05-14', refDate)).toMatchObject({
        valid: false,
        isExpired: true,
        errorReason: 'expired',
      });

      const expiringSoon = validateDlExpiryDate('2026-06-10', refDate);
      expect(expiringSoon.valid).toBe(true);
      expect(expiringSoon.isExpired).toBe(false);
      expect(expiringSoon.isExpiringSoon).toBe(true);

      const healthy = validateDlExpiryDate('2028-08-20', refDate);
      expect(healthy.valid).toBe(true);
      expect(healthy.isExpired).toBe(false);
      expect(healthy.isExpiringSoon).toBe(false);
    });

    test('DL vehicle classes require at least one allowed class', () => {
      expect(validateDlVehicleClasses([])).toBe(false);
      expect(validateDlVehicleClasses(['UNKNOWN_CLASS'])).toBe(false);
      expect(validateDlVehicleClasses(['LMV'])).toBe(true);
      expect(validateDlVehicleClasses(['LMV-TR', 'HMV'])).toBe(true);
      expect(DL_VEHICLE_CLASSES).toEqual(['LMV', 'LMV-TR', 'MCWG', 'HMV']);
    });

    test('Alternative Govt ID rules enforce length bounds and block Aadhaar', () => {
      expect(GOV_ID_RULES.pan.maxLength).toBe(10);
      expect(GOV_ID_RULES.voter_id.maxLength).toBe(10);
      expect(GOV_ID_RULES.passport.maxLength).toBe(8);

      expect(normalizeGovIdInput('pan', 'abcde1234fEXTRA')).toBe('ABCDE1234F');
      expect(normalizeGovIdInput('voter_id', 'abc-1234567')).toBe('ABC1234567');
      expect(normalizeGovIdInput('passport', 'j123456799')).toBe('J1234567');

      expect(validateGovId('pan', 'ABCDE1234F')).toBe(true);
      expect(validateGovId('voter_id', 'ABC1234567')).toBe(true);
      expect(validateGovId('voter_id', 'SHORT1')).toBe(false);
      expect(validateGovId('passport', 'J1234567')).toBe(true);
      expect(validateGovId('passport', '12345678')).toBe(false);

      expect(containsForbiddenAadhaarInput('aadhaar', '123456789012')).toBe(true);
      expect(containsForbiddenAadhaarInput('pan', '1234 5678 9012')).toBe(true);
      expect(validateGovId('pan', '123456789012')).toBe(false);
    });

    test('Spark-plan base64 guard enforces < 250 KB limit and rejects oversized 404 fallback', async () => {
      const smallPayload = 'data:image/jpeg;base64,' + 'A'.repeat(1024);
      expect(validateSparkBase64Size(smallPayload, MAX_SPARK_BASE64_BYTES).valid).toBe(true);
      expect(() => assertSparkBase64WithinLimit(smallPayload)).not.toThrow();

      // 350,000 base64 chars -> ~262,500 decoded bytes (> 256,000 byte limit)
      const largePayload = 'data:image/jpeg;base64,' + 'A'.repeat(350000);
      expect(getBase64PayloadBytes(largePayload)).toBeGreaterThan(MAX_SPARK_BASE64_BYTES);
      expect(validateSparkBase64Size(largePayload, MAX_SPARK_BASE64_BYTES).valid).toBe(false);
      expect(() => assertSparkBase64WithinLimit(largePayload)).toThrow('SPARK_BASE64_TOO_LARGE');

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        text: async () => 'Bucket not found',
      });

      await expect(
        StorageService.uploadVerificationDocument('drv_size_1', 'driving_licence_front', largePayload)
      ).rejects.toThrow('SPARK_BASE64_TOO_LARGE');
    });

    test('DriverService.submitVerification persists dlExpiryDate and dlVehicleClasses', async () => {
      const uid = 'drv_phase1_99';
      mockUsersDb.set(uid, {
        id: uid,
        role: 'driver',
        name: 'Kiran Shinde',
        verificationStatus: 'unverified',
      });

      const updated = await DriverService.submitVerification(uid, {
        photoUrl: 'https://firebasestorage.googleapis.com/v0/b/x/o/p.jpg?alt=media',
        drivingLicenceNumber: 'MH1220190012345',
        dlExpiryDate: '2029-11-30',
        dlVehicleClasses: ['LMV', 'LMV-TR'],
        governmentIdType: 'pan',
        governmentIdNumber: 'ABCDE1234F',
        documents: [
          {
            docType: 'driving_licence_front',
            storagePath: `driverVerification/${uid}/driving_licence_front/1700000000000.jpg`,
            fileUrl: 'https://firebasestorage.googleapis.com/v0/b/x/o/dl.jpg?alt=media',
          },
          {
            docType: 'government_id_front',
            storagePath: `driverVerification/${uid}/government_id_front/1700000000001.jpg`,
            fileUrl: 'https://firebasestorage.googleapis.com/v0/b/x/o/pan.jpg?alt=media',
            governmentIdType: 'pan',
          },
        ],
      });

      expect(updated.dlExpiryDate).toBe('2029-11-30');
      expect(updated.dlVehicleClasses).toEqual(['LMV', 'LMV-TR']);
      expect(updated.verificationStatus).toBe('pending');
    });

    test('Zero-fee banner and verification keys exist in EN, MR, HI', () => {
      const keys: (keyof typeof translations)[] = [
        'zeroFeeVerificationTitle',
        'zeroFeeVerificationBody',
        'dlExpiryDate',
        'dlVehicleClassesLabel',
        'continueWithGoogle',
        'completeGoogleProfileTitle',
      ];
      for (const k of keys) {
        expect(translations[k].en.trim().length).toBeGreaterThan(0);
        expect(translations[k].mr.trim().length).toBeGreaterThan(0);
        expect(translations[k].hi.trim().length).toBeGreaterThan(0);
      }
    });
  });

  describe('Part B: Google Sign-In, Error Mapping & First-Time User Onboarding', () => {
    test('getGoogleWebClientId resolves Web Client ID from env or android google-services.json', () => {
      const clientId = getGoogleWebClientId();
      expect(typeof clientId).toBe('string');
      expect(clientId).toContain('.apps.googleusercontent.com');
    });

    test('returning Google user authenticates cleanly and returns existing_user role', async () => {
      mockFirebaseCurrentUser = {
        uid: 'google_uid_existing',
        email: 'driver.google@example.com',
        displayName: 'Amit Kale',
      };
      mockUsersDb.set('google_uid_existing', {
        id: 'google_uid_existing',
        role: 'driver',
        name: 'Amit Kale',
      });
      mockGoogleSignIn.mockResolvedValue({
        type: 'success',
        data: {
          idToken: 'mock_google_id_token_123',
          user: { email: 'driver.google@example.com', name: 'Amit Kale' },
        },
      });

      const res = await AuthService.signInWithGoogle();
      expect(mockGoogleConfigure).toHaveBeenCalled();
      expect(mockHasPlayServices).toHaveBeenCalled();
      expect(mockGoogleAuthCredential).toHaveBeenCalledWith('mock_google_id_token_123');
      expect(res.status).toBe('existing_user');
      expect(res.role).toBe('driver');
    });

    test('first-time Google user gets needs_onboarding and completes registration matching validNewUser rules', async () => {
      mockFirebaseCurrentUser = {
        uid: 'google_uid_new_1',
        email: 'new.user@example.com',
        displayName: 'Priya Joshi',
      };
      mockGoogleSignIn.mockResolvedValue({
        type: 'success',
        data: {
          idToken: 'mock_google_id_token_new',
          user: { email: 'new.user@example.com', name: 'Priya Joshi' },
        },
      });

      const signInRes = await AuthService.signInWithGoogle();
      expect(signInRes.status).toBe('needs_onboarding');
      expect(signInRes.user).toEqual({
        uid: 'google_uid_new_1',
        email: 'new.user@example.com',
        displayName: 'Priya Joshi',
        authProvider: 'google',
      });

      await AuthService.completeGoogleRegistration('customer', {
        fullName: 'Priya Joshi',
        phone: '+919876543210',
      });

      const createdUser = mockUsersDb.get('google_uid_new_1');
      expect(createdUser).toMatchObject({
        id: 'google_uid_new_1',
        role: 'customer',
        name: 'Priya Joshi',
        phone: '+919876543210',
        status: 'active',
        rating: 5,
        completedTrips: 0,
        reputationScore: 100,
        level: 1,
      });
    });

    test('Google Sign-In handles cancelled response and maps native errors cleanly', async () => {
      mockGoogleSignIn.mockResolvedValue({ type: 'cancelled', data: null });
      const res = await AuthService.signInWithGoogle();
      expect(res.status).toBe('cancelled');

      expect(mapGoogleSignInError({ code: 'SIGN_IN_CANCELLED' })).toEqual({
        isCancelled: true,
        translationKey: 'googleSignInCancelled',
      });
      expect(mapGoogleSignInError({ code: 'IN_PROGRESS' })).toEqual({
        isCancelled: false,
        translationKey: 'googleSignInInProgress',
      });
      expect(mapGoogleSignInError({ code: 'PLAY_SERVICES_NOT_AVAILABLE' })).toEqual({
        isCancelled: false,
        translationKey: 'googlePlayServicesUnavailable',
      });
      expect(mapGoogleSignInError({ code: '10', message: 'DEVELOPER_ERROR' })).toEqual({
        isCancelled: false,
        translationKey: 'googleDeveloperError',
      });
    });

    test('AuthService.logout signs out from both Firebase Auth and GoogleSignin', async () => {
      await AuthService.logout();
      expect(mockSignOutFirebase).toHaveBeenCalledTimes(1);
      expect(mockGoogleSignOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('Part C: Auth Provider Isolation, Signup Atomicity & Error Mapping', () => {
    test('resolveAuthProfileSnapshot never misclassifies email/password users or Firestore errors as Google', () => {
      const passwordUser = {
        uid: 'pw_u1',
        email: 'user@sparedriver.com',
        displayName: '',
        providerData: [{ providerId: 'password' }],
      };
      const googleUser = {
        uid: 'g_u1',
        email: 'g@example.com',
        displayName: 'Google User',
        providerData: [{ providerId: 'google.com' }],
      };

      expect(isGoogleAuthUser(passwordUser)).toBe(false);
      expect(isGoogleAuthUser(googleUser)).toBe(true);

      // Firestore error must return status='error', never Google onboarding
      expect(
        resolveAuthProfileSnapshot({
          currentUser: passwordUser,
          snapshotExists: false,
          snapshotError: { code: 'firestore/permission-denied', message: 'Denied' },
        })
      ).toEqual({
        status: 'error',
        error: { code: 'firestore/permission-denied', message: 'Denied' },
      });

      // Mid-signup before setDoc completes stays in signup_in_flight
      expect(
        resolveAuthProfileSnapshot({
          currentUser: passwordUser,
          snapshotExists: false,
          signupInFlight: true,
        })
      ).toEqual({ status: 'signup_in_flight' });

      // Existing password user missing Firestore profile gets authProvider='password'
      expect(
        resolveAuthProfileSnapshot({
          currentUser: passwordUser,
          snapshotExists: false,
          signupInFlight: false,
        })
      ).toMatchObject({
        status: 'needs_profile_completion',
        profile: { uid: 'pw_u1', authProvider: 'password' },
      });

      // Google user missing Firestore profile gets authProvider='google'
      expect(
        resolveAuthProfileSnapshot({
          currentUser: googleUser,
          snapshotExists: false,
          signupInFlight: false,
        })
      ).toMatchObject({
        status: 'needs_profile_completion',
        profile: { uid: 'g_u1', authProvider: 'google' },
      });
    });

    test('buildUserProfilePayload creates validNewUser-compliant customer and driver documents', () => {
      const cust = buildUserProfilePayload('u1', '  Test@Example.com ', 'customer', {
        fullName: '  Test User ',
        phone: '+919876543210',
      });
      expect(cust).toMatchObject({
        id: 'u1',
        email: 'test@example.com',
        role: 'customer',
        name: 'Test User',
        phone: '+919876543210',
        status: 'active',
        rating: 5,
        completedTrips: 0,
        reputationScore: 100,
        level: 1,
      });

      const drv = buildUserProfilePayload('d1', 'drv@example.com', 'driver', {
        fullName: 'Driver One',
        phone: '+919876543211',
        experience: 6,
      });
      expect(drv).toMatchObject({
        id: 'd1',
        role: 'driver',
        experienceYears: 6,
        verificationStatus: 'unverified',
        dailyRateLocal: 800,
        dailyRateOutstation: 1000,
        reputationScore: 100,
        level: 1,
      });
    });

    test('Email/password signup trims email, completes profile write, and rolls back Auth user if Firestore write fails', async () => {
      await AuthService.registerCustomer({
        fullName: 'QA Customer',
        email: '  qa_test@sparedriver.com  ',
        phone: '+919999900001',
        password: 'StrongPassword123',
      });

      expect(mockCreateUserWithEmail).toHaveBeenCalledWith(expect.anything(), 'qa_test@sparedriver.com', 'StrongPassword123');
      expect(mockUsersDb.get('new_pw_uid_1')?.role).toBe('customer');
      expect(isEmailPasswordSignupInFlight()).toBe(false);

      await AuthService.login('  qa_test@sparedriver.com ', 'StrongPassword123');
      expect(mockSignInWithEmail).toHaveBeenCalledWith(expect.anything(), 'qa_test@sparedriver.com', 'StrongPassword123');

      // Simulate Firestore permission-denied on setDoc -> Auth user must be rolled back cleanly
      mockSetDoc.mockRejectedValueOnce(Object.assign(new Error('PERMISSION_DENIED'), { code: 'firestore/permission-denied' }));
      await expect(
        AuthService.registerDriver({
          fullName: 'QA Driver',
          email: 'qa_fail@sparedriver.com',
          phone: '+919999900002',
          password: 'StrongPassword123',
          experience: 4,
        })
      ).rejects.toThrow('PERMISSION_DENIED');

      expect(mockDeleteUser).toHaveBeenCalledTimes(1);
      expect(isEmailPasswordSignupInFlight()).toBe(false);
    });

    test('V2 Sprint 1: Single-role phone_registry blocks duplicate signup across roles while keeping existing logins working', async () => {
      expect(checkPhoneRegistryConflict(undefined, 'driver')).toEqual({ blocked: false });
      expect(checkPhoneRegistryConflict('customer', 'driver')).toEqual({ blocked: true, existingRole: 'customer' });
      expect(checkPhoneRegistryConflict('driver', 'driver')).toEqual({ blocked: true, existingRole: 'driver' });

      // Existing account without a phone_registry entry can still log in cleanly
      mockPhoneRegistryDb.clear();
      await AuthService.login('test_driver1@gmail.com', 'TestPass@2026');
      expect(mockSignInWithEmail).toHaveBeenCalled();

      // Seed registry entry as 'customer' using minimal non-PII fields
      mockPhoneRegistryDb.set('9822999888', { role: 'customer', createdAt: '2026-12-20T00:00:00.000Z' });
      mockCreateUserWithEmail.mockClear();

      // Attempt new driver signup with the same phone -> blocked BEFORE creating Auth user
      await expect(
        AuthService.registerDriver({
          fullName: 'Duplicate Driver',
          email: 'dup_driver@example.com',
          phone: '+91 98229-99888',
          password: 'StrongPassword123',
          experience: 5,
        })
      ).rejects.toMatchObject({ code: 'auth/phone-already-registered', existingRole: 'customer' });
      expect(mockCreateUserWithEmail).not.toHaveBeenCalled();

      // Fresh phone succeeds and writes ONLY { role, createdAt } to phone_registry
      await AuthService.registerDriver({
        fullName: 'Fresh Driver',
        email: 'fresh_driver@example.com',
        phone: '+919822777666',
        password: 'StrongPassword123',
        experience: 5,
      });
      expect(mockPhoneRegistryDb.get('9822777666')).toEqual({
        role: 'driver',
        createdAt: expect.any(String),
      });
      expect(Object.keys(mockPhoneRegistryDb.get('9822777666')).sort()).toEqual(['createdAt', 'role']);
    });

    test('mapEmailAuthError maps auth and Firestore errors to valid trilingual keys', () => {
      const codes = [
        'auth/invalid-credential',
        'auth/wrong-password',
        'auth/user-not-found',
        'auth/invalid-email',
        'auth/user-disabled',
        'auth/email-already-in-use',
        'auth/phone-already-registered',
        'auth/weak-password',
        'auth/too-many-requests',
        'auth/network-request-failed',
        'firestore/permission-denied',
      ];
      for (const code of codes) {
        const mapped = mapEmailAuthError({ code });
        const key = mapped.translationKey as keyof typeof translations;
        expect(translations[key].en.trim().length).toBeGreaterThan(0);
        expect(translations[key].mr.trim().length).toBeGreaterThan(0);
        expect(translations[key].hi.trim().length).toBeGreaterThan(0);
      }
    });
  });
});
