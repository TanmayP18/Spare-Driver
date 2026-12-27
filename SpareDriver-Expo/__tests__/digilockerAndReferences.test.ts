import { DigiLockerService } from '../src/services/digilockerService';
import { formatPrivacySafeName, formatMonthYear } from '../src/services/referenceService';

// Mock react-native-firebase
jest.mock('@react-native-firebase/firestore', () => {
  const store = new Map();
  return {
    getFirestore: jest.fn(() => ({})),
    collection: jest.fn((db, name) => ({ path: name })),
    doc: jest.fn((...args) => {
      const path = args.length === 3 ? `${args[1]}/${args[2]}` : (args[0]?.path ? `${args[0].path}/doc-123` : 'doc-123');
      return { path, id: 'mock-doc-id' };
    }),
    getDoc: jest.fn(async (docRef) => ({
      exists: () => store.has(docRef.path),
      data: () => store.get(docRef.path),
    })),
    setDoc: jest.fn(async (docRef, data) => {
      store.set(docRef.path, data);
    }),
    updateDoc: jest.fn(async (docRef, data) => {
      const existing = store.get(docRef.path) || {};
      store.set(docRef.path, { ...existing, ...data });
    }),
    getDocs: jest.fn(async () => ({ docs: [] })),
    query: jest.fn((c) => c),
    where: jest.fn(),
  };
});

describe('FEATURE 2 — DigiLocker Driver Verification Scaffolding', () => {
  test('inspects DigiLocker/Setu configuration and accurately reports missing credentials', () => {
    const config = DigiLockerService.checkDigiLockerConfig();
    expect(config.provider).toContain('Setu / DigiLocker');
    // In local dev/test environment without credentials, properly flags missing keys
    expect(config.isConfigured).toBe(false);
    expect(config.missingKeys).toContain('SETU_CLIENT_ID');
    expect(config.missingKeys).toContain('SETU_CLIENT_SECRET');
    expect(config.missingKeys).toContain('SETU_PRODUCT_INSTANCE_ID');
    expect(config.message).toContain('Missing keys: SETU_CLIENT_ID, SETU_CLIENT_SECRET, SETU_PRODUCT_INSTANCE_ID');
  });

  test('enforces explicit consent before creating DigiLocker verification session', async () => {
    await expect(
      DigiLockerService.createVerificationSession('drv-101', 'Amit Gaikwad', false)
    ).rejects.toThrow('User consent is mandatory');
  });

  test('creates session with 15-minute expiration and requires human admin review', async () => {
    const session = await DigiLockerService.createVerificationSession('drv-101', 'Amit Gaikwad', true);

    expect(session).toBeDefined();
    expect(session.driverId).toBe('drv-101');
    expect(session.consentGiven).toBe(true);
    expect(session.status).toBe('awaiting_credentials');
    expect(session.requiresAdminReview).toBe(true);

    const createdMs = new Date(session.createdAt).getTime();
    const expiresMs = new Date(session.expiresAt).getTime();
    const diffMinutes = Math.round((expiresMs - createdMs) / (60 * 1000));
    expect(diffMinutes).toBe(15);
  });
});

describe('FEATURE 4 — Customer Reviews & Previous Customer References', () => {
  describe('Privacy-Safe Customer Display Formatting', () => {
    test('formats full name into first name and last initial', () => {
      expect(formatPrivacySafeName('Rahul Sharma')).toBe('Rahul S.');
      expect(formatPrivacySafeName('Priya S. Patil')).toBe('Priya P.');
      expect(formatPrivacySafeName('Sachin')).toBe('Sachin');
      expect(formatPrivacySafeName('')).toBe('Verified Customer');
      expect(formatPrivacySafeName('   ')).toBe('Verified Customer');
    });

    test('never exposes customer phone number or private identity', () => {
      const safe = formatPrivacySafeName('Rohan Kulkarni');
      expect(safe).not.toContain('Kulkarni');
      expect(safe).toBe('Rohan K.');
    });

    test('formats trip date into readable Month Year format', () => {
      expect(formatMonthYear('2026-10-23T10:00:00.000Z')).toBe('October 2026');
      expect(formatMonthYear('2026-05-15')).toBe('May 2026');
    });

    it('reads the app\'s own "27 Dec 2026" dates without the engine date parser (Hermes returns Invalid Date)', () => {
      const RealDate = Date;
      const parse = jest.spyOn(global, 'Date').mockImplementation(((...args: any[]) =>
        typeof args[0] === 'string' ? new RealDate(NaN) : new (RealDate as any)(...args)) as any);
      const label = formatMonthYear('27 Dec 2026');
      const unreadable = formatMonthYear('someday');
      parse.mockRestore();
      expect(label).toBe('December 2026');
      expect(unreadable).toBe('Recent Trip');
    });
  });
});
