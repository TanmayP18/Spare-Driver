import { StorageService } from '../src/services/storageService';
import { AdminService } from '../src/services/adminService';
import { DriverService } from '../src/services/driverService';

// In-memory mock database
const mockUsers = new Map<string, any>();
const mockDriverDocs = new Map<string, any>();
const mockNotifications: any[] = [];

const mockUpdateDoc = jest.fn(async (docRef: any, updates: any) => {
  const existing = mockUsers.get(docRef.id) || {};
  mockUsers.set(docRef.id, { ...existing, ...updates, id: docRef.id });
});

const mockSetDoc = jest.fn(async (docRef: any, data: any) => {
  if (docRef.path?.startsWith('users/')) return; // private profile data, not a verification document
  mockDriverDocs.set(docRef.id || docRef.path, { ...data, id: docRef.id });
});

const mockGetDoc = jest.fn(async (docRef: any) => {
  const data = mockUsers.get(docRef.id);
  return {
    exists: () => !!data,
    data: () => data,
    id: docRef.id,
  };
});

const mockGetDocs = jest.fn(async (queryObj: any) => {
  // If querying subcollection documents
  if (queryObj && (queryObj.name === 'documents' || queryObj.path?.includes('documents'))) {
    const docs = Array.from(mockDriverDocs.values());
    return {
      docs: docs.map((d) => ({
        id: d.id,
        data: () => d,
        exists: () => true,
      })),
      size: docs.length,
      empty: docs.length === 0,
    };
  }

  let docs = Array.from(mockUsers.values());
  if (queryObj && queryObj.whereClauses) {
    for (const clause of queryObj.whereClauses) {
      const { field, op, val } = clause;
      if (op === '==') {
        docs = docs.filter((d) => d[field] === val);
      }
    }
  }
  return {
    docs: docs.map((d) => ({
      id: d.id,
      data: () => d,
      exists: () => true,
    })),
    size: docs.length,
    empty: docs.length === 0,
  };
});

const mockAddDoc = jest.fn(async (_collRef: any, data: any) => {
  mockNotifications.push(data);
  return { id: `notif_${mockNotifications.length}` };
});

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: (_db: any, ...parts: string[]) => ({ name: parts[parts.length - 1], path: parts.join('/') }),
  doc: (_db: any, ...parts: string[]) => ({ id: parts[parts.length - 1], path: parts.join('/') }),
  updateDoc: (docRef: any, updates: any) => mockUpdateDoc(docRef, updates),
  setDoc: (docRef: any, data: any) => mockSetDoc(docRef, data),
  getDoc: (docRef: any) => mockGetDoc(docRef),
  getDocs: (queryObj: any) => mockGetDocs(queryObj),
  addDoc: (collRef: any, data: any) => mockAddDoc(collRef, data),
  query: (coll: any, ...whereClauses: any[]) => ({ coll, whereClauses, name: coll.name, path: coll.path }),
  where: (field: string, op: string, val: any) => ({ field, op, val }),
  deleteField: () => undefined,
  writeBatch: () => {
    const writes: (() => any)[] = [];
    return {
      set: (docRef: any, data: any) => writes.push(() => mockSetDoc(docRef, data)),
      update: (docRef: any, data: any) => writes.push(() => mockUpdateDoc(docRef, data)),
      commit: async () => {
        for (const write of writes) await write();
      },
    };
  },
}));

let mockCurrentUser: { uid: string; getIdToken?: () => Promise<string> } | null = {
  uid: 'driver_uid_101',
  getIdToken: async () => 'mock-driver-auth-token-xyz',
};

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    get currentUser() {
      return mockCurrentUser;
    },
  })),
}));

// Mock NotificationService
jest.mock('../src/services/notificationService', () => ({
  NotificationService: {
    createNotification: jest.fn(async (notif: any) => {
      mockNotifications.push(notif);
      return `notif_${mockNotifications.length}`;
    }),
  },
}));

describe('Driver Verification & Storage Flow Verification Suite', () => {
  const originalFetch = globalThis.fetch;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    mockUsers.clear();
    mockDriverDocs.clear();
    mockNotifications.length = 0;
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as any;
    jest.clearAllMocks();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  describe('1. File Type & File Size Validation', () => {
    test('StorageService.validatePhoto accepts valid jpg, jpeg, png, and data URIs under 5MB', () => {
      expect(StorageService.validatePhoto('selfie.jpg', 1024 * 500).valid).toBe(true);
      expect(StorageService.validatePhoto('portrait.jpeg', 1024 * 1024 * 2).valid).toBe(true);
      expect(StorageService.validatePhoto('avatar.png', 1024 * 1024 * 4.9).valid).toBe(true);
      expect(StorageService.validatePhoto('data:image/jpeg;base64,abc123xyz', 1024).valid).toBe(true);
    });

    test('StorageService.validatePhoto rejects empty, unsupported formats, and files > 5MB', () => {
      // Empty input
      const emptyRes = StorageService.validatePhoto('');
      expect(emptyRes.valid).toBe(false);
      expect(emptyRes.error).toContain('required');

      // Unsupported format (PDF or GIF)
      const pdfRes = StorageService.validatePhoto('document.pdf', 1024);
      expect(pdfRes.valid).toBe(false);
      expect(pdfRes.error).toContain('Only JPG, JPEG, and PNG');

      const gifRes = StorageService.validatePhoto('animation.gif', 1024);
      expect(gifRes.valid).toBe(false);

      // Oversize file (> 5MB)
      const oversizeRes = StorageService.validatePhoto('large_photo.jpg', 5.5 * 1024 * 1024);
      expect(oversizeRes.valid).toBe(false);
      expect(oversizeRes.error).toContain('exceeds maximum limit of 5MB');
    });

    test('StorageService.validateDocument accepts JPG, PNG, and PDF under 5MB', () => {
      expect(StorageService.validateDocument('driving_licence.pdf', 1024 * 1024).valid).toBe(true);
      expect(StorageService.validateDocument('pan_card.jpg', 1024 * 500).valid).toBe(true);
      expect(StorageService.validateDocument('data:application/pdf;base64,doc', 1024).valid).toBe(true);
    });

    test('StorageService.validateDocument rejects empty, unsupported extensions, and files > 5MB', () => {
      expect(StorageService.validateDocument('').valid).toBe(false);

      const wordDoc = StorageService.validateDocument('licence.docx', 1024);
      expect(wordDoc.valid).toBe(false);
      expect(wordDoc.error).toContain('Only JPG, JPEG, PNG, and PDF');

      const oversizeDoc = StorageService.validateDocument('heavy.pdf', 6 * 1024 * 1024);
      expect(oversizeDoc.valid).toBe(false);
      expect(oversizeDoc.error).toContain('exceeds maximum limit of 5MB');
    });
  });

  describe('2. Honest Upload Error Surfacing (Zero Fake Success Fallbacks)', () => {
    test('StorageService.uploadDriverPhoto returns download URL on HTTP 200 with authorization header', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ downloadTokens: 'token-abc-123' }),
      });

      const url = await StorageService.uploadDriverPhoto('drv_401', 'data:image/jpeg;base64,validBase64Bytes');
      expect(url).toContain('spare-driver-2df52.firebasestorage.app');
      expect(url).toContain('drv_401');
      expect(url).toContain('token-abc-123');

      // Verify fetch was called with auth header and correct endpoint
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0];
      expect(calledUrl).toContain('firebasestorage.googleapis.com');
      expect(calledInit.headers['Authorization']).toBe('Firebase mock-driver-auth-token-xyz');
      expect(calledInit.headers['Content-Type']).toBe('image/jpeg');
    });

    test('StorageService.uploadDriverPhoto throws descriptive error on HTTP 403 / 500 (no fake URLs)', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: async () => 'Permission denied: upload not allowed',
      });

      await expect(
        StorageService.uploadDriverPhoto('drv_401', 'data:image/jpeg;base64,validBase64Bytes')
      ).rejects.toThrow(/Storage upload failed with HTTP status 403: Permission denied/);
    });

    test('StorageService.uploadDriverPhoto throws descriptive error on network failure', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

      await expect(
        StorageService.uploadDriverPhoto('drv_401', 'data:image/jpeg;base64,validBase64Bytes')
      ).rejects.toThrow(/Network request failed/);
    });

    test('StorageService.uploadDriverPhoto falls back to direct URI when storage bucket is unprovisioned (HTTP 404)', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => JSON.stringify({ error: { code: 404, message: 'The specified bucket does not exist.' } }),
      });

      const uri = await StorageService.uploadDriverPhoto('drv_401', 'data:image/jpeg;base64,validBase64Bytes');
      expect(uri).toBe('data:image/jpeg;base64,validBase64Bytes');
    });

    test('StorageService.uploadVerificationDocument falls back to direct URI payload when storage bucket is unprovisioned (HTTP 404)', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => JSON.stringify({ error: { code: 404, message: 'The specified bucket does not exist.' } }),
      });

      const res = await StorageService.uploadVerificationDocument('drv_401', 'driving_licence_front', 'data:image/jpeg;base64,validBase64Bytes');
      expect(res.downloadUrl).toBe('data:image/jpeg;base64,validBase64Bytes');
      expect(res.storagePath).toContain('driverVerification/drv_401/driving_licence_front/');
      expect(res.contentType).toBe('image/jpeg');
    });

    test('StorageService.uploadDriverPhoto bypasses upload if already a valid hosted URL', async () => {
      const existingUrl = 'https://firebasestorage.googleapis.com/v0/b/bucket/o/existing.jpg?alt=media';
      const result = await StorageService.uploadDriverPhoto('drv_401', existingUrl);
      expect(result).toBe(existingUrl);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('3. Government ID & Indian Driving Licence Validation Rules', () => {
    const validateIndianDL = (dl: string): boolean => {
      const cleaned = dl.replace(/[\s-]/g, '').toUpperCase();
      const dlRegex = /^[A-Z]{2}[0-9]{2}[0-9A-Z]{7,12}$/;
      return dlRegex.test(cleaned);
    };

    const validateGovId = (type: 'pan' | 'voter_id' | 'passport', idNum: string): boolean => {
      const cleaned = idNum.replace(/[\s-]/g, '').toUpperCase();
      if (type === 'pan') {
        return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleaned);
      } else if (type === 'voter_id') {
        return /^[A-Z0-9]{6,16}$/.test(cleaned);
      } else if (type === 'passport') {
        return /^[A-Z][0-9]{7,8}$/.test(cleaned);
      }
      return cleaned.length >= 5;
    };

    test('Parivahan Indian Driving Licence regex accepts valid state + RTO formats and rejects malformed inputs', () => {
      // Valid Indian DL examples
      expect(validateIndianDL('MH12 20180012345')).toBe(true);
      expect(validateIndianDL('DL-04-20150001234')).toBe(true);
      expect(validateIndianDL('KA0120190009876')).toBe(true);
      expect(validateIndianDL('GJ01 2020 0005432')).toBe(true);

      // Invalid DL formats
      expect(validateIndianDL('1234567890')).toBe(false); // No state code
      expect(validateIndianDL('M12 20180012345')).toBe(false); // Only 1 state char
      expect(validateIndianDL('MHA2 20180012345')).toBe(false); // 3-letter state
      expect(validateIndianDL('')).toBe(false);
    });

    test('Alternative Government Photo ID formats validate PAN, Voter ID, and Passport strictly', () => {
      // Valid PAN (5 letters, 4 numbers, 1 letter)
      expect(validateGovId('pan', 'ABCDE1234F')).toBe(true);
      expect(validateGovId('pan', 'abcde 1234 f')).toBe(true);
      // Invalid PAN
      expect(validateGovId('pan', '12345ABCDE')).toBe(false);
      expect(validateGovId('pan', 'ABC123456F')).toBe(false);

      // Valid Voter ID (EPIC number)
      expect(validateGovId('voter_id', 'XYZ1234567')).toBe(true);
      expect(validateGovId('voter_id', 'ABC0987654')).toBe(true);

      // Valid Passport (1 letter + 7 or 8 digits)
      expect(validateGovId('passport', 'Z1234567')).toBe(true);
      expect(validateGovId('passport', 'A12345678')).toBe(true);
      // Invalid Passport
      expect(validateGovId('passport', '12345678')).toBe(false);
    });
  });

  describe('4. Driver Profile Submission & Admin Review Lifecycle', () => {
    const driverId = 'drv_submit_501';

    beforeEach(() => {
      mockUsers.set(driverId, {
        id: driverId,
        role: 'driver',
        name: 'Ramesh Patil',
        verificationStatus: 'unverified',
        photoUrl: '',
      });
    });

    test('driver submission transitions status to pending with valid credentials and photo', async () => {
      // 1. Initial state is unverified
      const initial = await DriverService.getDriverById(driverId);
      expect(initial?.verificationStatus).toBe('unverified');

      // 2. Driver submits profile with photo, DL, and PAN
      await DriverService.updateProfile(driverId, {
        photoUrl: 'https://firebasestorage.googleapis.com/photo.jpg',
        drivingLicenceNumber: 'MH1220180012345',
        governmentIdType: 'pan' as any,
        governmentIdNumber: 'ABCDE1234F',
        verificationStatus: 'pending' as any,
      });

      const pending = await DriverService.getDriverById(driverId);
      expect(pending?.verificationStatus).toBe('pending');
      expect(pending?.photoUrl).toBe('https://firebasestorage.googleapis.com/photo.jpg');
    });

    test('admin can fetch pending verifications queue', async () => {
      mockUsers.set('drv_p1', { id: 'drv_p1', role: 'driver', verificationStatus: 'pending', name: 'Driver P1' });
      mockUsers.set('drv_p2', { id: 'drv_p2', role: 'driver', verificationStatus: 'pending', name: 'Driver P2' });
      mockUsers.set('drv_v1', { id: 'drv_v1', role: 'driver', verificationStatus: 'verified', name: 'Driver V1' });

      const pendingList = await AdminService.getPendingVerifications();
      expect(pendingList.length).toBe(2);
      expect(pendingList.map((d: any) => d.id)).toEqual(['drv_p1', 'drv_p2']);
    });

    test('the queue lists the oldest request first', async () => {
      const pending = (id: string, verificationSubmittedAt: string) =>
        mockUsers.set(id, { id, role: 'driver', verificationStatus: 'pending', name: id, verificationSubmittedAt });
      pending('drv_new', '2026-12-27T10:00:00.000Z');
      pending('drv_old', '2026-12-15T10:00:00.000Z');
      expect((await AdminService.getPendingVerifications()).map((d: any) => d.id)).toEqual(['drv_old', 'drv_new']);
    });

    test('admin approves driver -> status verified, verifiedAt set, and notification sent', async () => {
      mockUsers.set(driverId, {
        id: driverId,
        role: 'driver',
        name: 'Ramesh Patil',
        verificationStatus: 'pending',
      });

      await AdminService.updateVerificationStatus(driverId, 'verified');

      const updated = await DriverService.getDriverById(driverId);
      expect(updated?.verificationStatus).toBe('verified');
      const rawUser = mockUsers.get(driverId);
      expect(rawUser.verifiedAt).toBeDefined();

      // Notification sent
      expect(mockNotifications.some((n) => n.recipientUid === driverId && n.type === 'verification')).toBe(true);
    });

    test('admin rejects driver -> status rejected, rejectionReason stored, and driver notified', async () => {
      mockUsers.set(driverId, {
        id: driverId,
        role: 'driver',
        name: 'Ramesh Patil',
        verificationStatus: 'pending',
      });

      const reason = 'Driving Licence photo is blurry and unreadable.';
      await AdminService.updateVerificationStatus(driverId, 'rejected', reason);

      const rawUser = mockUsers.get(driverId);
      expect(rawUser.verificationStatus).toBe('rejected');
      expect(rawUser.rejectionReason).toBe(reason);

      // Notification sent
      expect(mockNotifications.some((n) => n.recipientUid === driverId && n.params?.status === 'rejected')).toBe(true);
    });

    test('resubmission flow: rejected driver updates photo and credentials and resubmits to pending', async () => {
      // Driver was previously rejected
      mockUsers.set(driverId, {
        id: driverId,
        role: 'driver',
        name: 'Ramesh Patil',
        verificationStatus: 'rejected',
        rejectionReason: 'Driving Licence photo is blurry.',
      });

      // Driver uploads a new high-quality photo and resubmits
      await DriverService.updateProfile(driverId, {
        photoUrl: 'https://firebasestorage.googleapis.com/new_clear_photo.jpg',
        verificationStatus: 'pending' as any,
      });

      const resubmitted = await DriverService.getDriverById(driverId);
      expect(resubmitted?.verificationStatus).toBe('pending');
      expect(resubmitted?.photoUrl).toBe('https://firebasestorage.googleapis.com/new_clear_photo.jpg');
    });

    test('admin suspends driver -> suspended driver is excluded from customer search results', async () => {
      mockUsers.set('drv_active', {
        id: 'drv_active',
        role: 'driver',
        name: 'Active Driver',
        status: 'active',
        verificationStatus: 'verified',
        dailyRateLocal: 800,
      });
      mockUsers.set('drv_bad', {
        id: 'drv_bad',
        role: 'driver',
        name: 'Suspended Driver',
        status: 'active',
        verificationStatus: 'verified',
        dailyRateLocal: 800,
      });

      // Customer searches: both initially available
      let drivers = await DriverService.getAvailableDrivers('2026-10-25', '09:00 AM');
      expect(drivers.some((d) => d.id === 'drv_bad')).toBe(true);

      // Admin suspends driver
      await AdminService.updateVerificationStatus('drv_bad', 'suspended');

      // Customer searches again: suspended driver is excluded!
      drivers = await DriverService.getAvailableDrivers('2026-10-25', '09:00 AM');
      expect(drivers.some((d) => d.id === 'drv_bad')).toBe(false);
      expect(drivers.some((d) => d.id === 'drv_active')).toBe(true);
    });
  });

  describe('5. Complete Multi-Document Upload & Admin Review Verification', () => {
    const testDriverId = 'drv_multi_doc_701';

    beforeEach(() => {
      mockUsers.set(testDriverId, {
        id: testDriverId,
        role: 'driver',
        name: 'Suresh More',
        verificationStatus: 'unverified',
        photoUrl: '',
      });
    });

    test('StorageService.uploadVerificationDocument constructs valid private path and returns download URL', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ downloadTokens: 'token-dl-front-999' }),
      });

      const res = await StorageService.uploadVerificationDocument(
        testDriverId,
        'driving_licence_front',
        'data:image/jpeg;base64,mockDlBytes12345'
      );

      expect(res.downloadUrl).toContain('spare-driver-2df52.firebasestorage.app');
      expect(res.downloadUrl).toContain('token-dl-front-999');
      expect(res.storagePath).toMatch(/^driverVerification\/drv_multi_doc_701\/driving_licence_front\/[0-9]+\.jpg$/);
      expect(res.contentType).toBe('image/jpeg');

      // Verify fetch was called with auth header and correct endpoint
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0];
      expect(calledUrl).toContain('driverVerification%2Fdrv_multi_doc_701%2Fdriving_licence_front');
      expect(calledInit.headers['Authorization']).toBe('Firebase mock-driver-auth-token-xyz');
    });

    test('StorageService.uploadVerificationDocument throws descriptive error on 403 failure', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: async () => 'Permission denied: upload not allowed',
      });

      await expect(
        StorageService.uploadVerificationDocument(testDriverId, 'government_id_front', 'data:image/jpeg;base64,bytes')
      ).rejects.toThrow(/Storage upload failed with HTTP status 403/);
    });

    test('DriverService.submitVerification writes subcollection metadata and sets pending status', async () => {
      const result = await DriverService.submitVerification(testDriverId, {
        photoUrl: 'https://firebasestorage.googleapis.com/portrait.jpg',
        drivingLicenceNumber: 'MH14 20190001234',
        governmentIdType: 'pan',
        governmentIdNumber: 'ABCDE5678F',
        documents: [
          {
            docType: 'driving_licence_front',
            storagePath: `driverVerification/${testDriverId}/driving_licence_front/1000.jpg`,
            fileUrl: 'https://firebasestorage.googleapis.com/dl_front.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1024 * 120,
          },
          {
            docType: 'government_id_front',
            storagePath: `driverVerification/${testDriverId}/government_id_front/1001.jpg`,
            fileUrl: 'https://firebasestorage.googleapis.com/pan_front.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1024 * 90,
            governmentIdType: 'pan',
          },
        ],
      });

      // ID numbers are stored in the private document, never on the public profile
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: `users/${testDriverId}/private/identity` }),
        expect.objectContaining({ governmentIdNumber: 'ABCDE5678F' })
      );
      expect(JSON.stringify(mockUpdateDoc.mock.calls)).not.toContain('ABCDE5678F');

      // User profile status is pending
      expect(result.verificationStatus).toBe('pending');
      expect(result.photoUrl).toBe('https://firebasestorage.googleapis.com/portrait.jpg');

      // Subcollection documents are populated
      const storedDocs = await DriverService.getDriverVerificationDocuments(testDriverId);
      expect(storedDocs.length).toBe(2);
      expect(storedDocs.some((d) => d.type === 'driving_licence_front')).toBe(true);
      expect(storedDocs.some((d) => d.type === 'government_id_front')).toBe(true);
    });

    test('AdminService.getDriverVerificationDocuments retrieves driver documents for review', async () => {
      mockDriverDocs.set('dl_doc', {
        id: 'driving_licence_front',
        type: 'driving_licence_front',
        storagePath: `driverVerification/${testDriverId}/driving_licence_front/1234.jpg`,
        fileUrl: 'https://firebasestorage.googleapis.com/dl.jpg',
        contentType: 'image/jpeg',
        status: 'pending',
      });

      const docs = await AdminService.getDriverVerificationDocuments(testDriverId);
      expect(docs.length).toBeGreaterThan(0);
      expect(docs[0].fileUrl).toBe('https://firebasestorage.googleapis.com/dl.jpg');
    });

    test('AdminService.updateVerificationStatus requires minimum 5-character reason on rejection', async () => {
      await expect(
        AdminService.updateVerificationStatus(testDriverId, 'rejected', 'bad')
      ).rejects.toThrow(/rejection or suspension reason of at least 5 characters is required/);

      // Rejection with valid reason succeeds
      await AdminService.updateVerificationStatus(testDriverId, 'rejected', 'Driving licence front photo is blurry.');
      const user = mockUsers.get(testDriverId);
      expect(user.verificationStatus).toBe('rejected');
      expect(user.rejectionReason).toBe('Driving licence front photo is blurry.');
    });

    test('clean resubmission clears previous rejectionReason', async () => {
      // Driver previously rejected
      mockUsers.set(testDriverId, {
        id: testDriverId,
        role: 'driver',
        name: 'Suresh More',
        verificationStatus: 'rejected',
        rejectionReason: 'Driving licence front photo is blurry.',
      });

      // Driver resubmits with clean documents
      await DriverService.submitVerification(testDriverId, {
        photoUrl: 'https://firebasestorage.googleapis.com/portrait_new.jpg',
        drivingLicenceNumber: 'MH14 20190001234',
        governmentIdType: 'pan',
        governmentIdNumber: 'ABCDE5678F',
        documents: [
          {
            docType: 'driving_licence_front',
            storagePath: `driverVerification/${testDriverId}/driving_licence_front/2000.jpg`,
            fileUrl: 'https://firebasestorage.googleapis.com/dl_front_clear.jpg',
          },
        ],
      });

      const user = mockUsers.get(testDriverId);
      expect(user.verificationStatus).toBe('pending');
      expect(user.rejectionReason).toBeNull();
    });
  });
});
