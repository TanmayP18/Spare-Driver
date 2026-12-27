const mockDocs: Record<string, Record<string, any>> = {};
const mockSnap = (id: string, data: any) => ({ id, exists: () => data !== undefined, data: () => data });

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  collection: (_db: any, name: string) => name,
  doc: (_db: any, name: string, id: string) => ({ name, id }),
  getDocs: async (name: string) => {
    if (!mockDocs[name]) throw new Error('permission-denied');
    return { docs: Object.entries(mockDocs[name]).map(([id, data]) => mockSnap(id, data)) };
  },
  getDoc: async (ref: any) => mockSnap(ref.id, mockDocs[ref.name]?.[ref.id]),
}));
jest.mock('../src/services/notificationService', () => ({ NotificationService: {} }));
jest.mock('../src/services/driverRatingService', () => ({ getLiveDriverRatings: jest.fn() }));

import { AdminService } from '../src/services/adminService';

const PAST = { status: 'accepted', date: '1 Oct 2026', startDate: '1 Oct 2026', endDate: '1 Oct 2026' };

beforeEach(() => {
  mockDocs.users = { c1: { name: 'Asha' }, d1: { name: 'Ravi' }, d2: { email: 'sunil@example.test' } };
  mockDocs.reports = {
    r1: { reporterUid: 'c1', reportedUserId: 'd1', category: 'other', status: 'open', createdAt: '2026-10-04T20:00:00.000Z' },
    r2: { reporterUid: 'gone', reportedUserId: 'd2', category: 'other', status: 'open' },
  };
  mockDocs.bookings = {
    b1: { ...PAST, customerId: 'c1', driverId: 'd1', createdAt: '2026-10-01' },
    b2: { status: 'in_progress', customerId: 'gone', driverId: 'gone', createdAt: '2026-10-02' },
  };
});

describe('Admin display fields for records that store ids only', () => {
  it('fills in report names and the IST filing date', async () => {
    const [r1, r2] = await AdminService.getReports();
    expect(r1).toMatchObject({ reporterName: 'Asha', reportedUserName: 'Ravi', date: '5 Oct 2026' });
    expect(r2).toMatchObject({ reporterName: '-', reportedUserName: 'sunil@example.test', date: '-' });
    expect(await AdminService.getReportById('r1')).toMatchObject({ reporterName: 'Asha', date: '5 Oct 2026' });
    expect(await AdminService.getReportById('missing')).toBeNull();
  });

  it('names both parties on bookings, newest first', async () => {
    const [b2, b1] = await AdminService.getAllBookings();
    expect(b1).toMatchObject({ id: 'b1', customerName: 'Asha', driverName: 'Ravi' });
    expect(b2.driverName).toBeUndefined();
  });

  it('still lists reports when the user names cannot be read', async () => {
    delete mockDocs.users;
    expect((await AdminService.getReports())[0].reporterName).toBe('-');
  });

  it('does not count expired bookings as active', async () => {
    expect((await AdminService.getStatistics()).activeBookings).toBe(1);
  });
});
