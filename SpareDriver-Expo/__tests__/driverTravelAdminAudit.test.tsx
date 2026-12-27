/** Sprint 2 audit: Driver, Travel Company and Admin bugs stay fixed; a failed load never looks like "nothing here". */
import React from 'react';
import renderer, { act } from 'react-test-renderer';

let mockFail = false;
/** Resolves to the value, or rejects like an offline phone while `mockFail` is set. */
const mockRead = async (value: unknown) => {
  if (mockFail) throw new Error('[firestore/unavailable] raw backend text');
  return value;
};

let mockDriver: any;
let mockCompany: any;
let mockBookings: any[] = [];
let mockCars: any[] = [];
let mockBlocks: any[] = [];
let mockPending: any[] = [];
let mockUsers: any[] = [];
let mockReport: any;
let mockTrips: number | null = 7;
let mockLiveStatus = 'pending';
const mockAddBlock = jest.fn(async (..._args: unknown[]) => {});
const mockUpdateProfile = jest.fn(async (..._args: unknown[]) => {});
const mockUpdatePhone = jest.fn(async (..._args: unknown[]) => {});
const mockUpdateRates = jest.fn();
const mockReview = jest.fn();
const mockDriverDecision = jest.fn();
const mockReportStatus = jest.fn(async (..._args: unknown[]) => {});
const mockAlert = jest.fn();

jest.mock('../src/utils/appDialog', () => ({
  ...jest.requireActual('../src/utils/appDialog'),
  appAlert: (...args: unknown[]) => mockAlert(...args),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
jest.mock('expo-location', () => ({}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-notifications', () => ({ AndroidNotificationPriority: {} }));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn(), useIsFocused: () => true }));
jest.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'me' } }) }));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  updateDoc: async () => {},
  arrayUnion: jest.fn(),
  arrayRemove: jest.fn(),
}));
jest.mock('../src/components/LocationPicker', () => ({ LocationPicker: 'LocationPicker' }));
jest.mock('../src/components/PhoneChangeOtpCard', () => ({ PhoneChangeOtpCard: 'PhoneChangeOtpCard' }));
jest.mock('../src/components/DigiLockerSandboxModal', () => ({ DigiLockerSandboxModal: 'DigiLockerSandboxModal' }));
jest.mock('../src/components/fleet/FleetBroadcastModal', () => ({ FleetBroadcastModal: 'FleetBroadcastModal' }));
jest.mock('../src/utils/phoneOtpService', () => ({
  ...jest.requireActual('../src/utils/phoneOtpService'),
  isPhoneOtpVerified: () => true,
}));
jest.mock('../src/hooks/useAppearanceSummary', () => ({ useAppearanceSummary: () => '' }));
jest.mock('../src/hooks/useTravelCompany', () => ({ useTravelCompany: () => mockCompany }));
jest.mock('../src/hooks/useLiveRateCard', () => {
  const { DEFAULT_STANDARD_RATE_CARD } = jest.requireActual('../src/utils/pricingUtils');
  return { useLiveRateCard: () => DEFAULT_STANDARD_RATE_CARD };
});
jest.mock('../src/services/rateCardService', () => {
  const { DEFAULT_STANDARD_RATE_CARD: card } = jest.requireActual('../src/utils/pricingUtils');
  return {
    DEFAULT_STANDARD_RATE_CARD: card,
    RateCardService: {
      getRateCard: async () => card,
      getCachedRateCard: () => card,
      getRateCardForBooking: () => mockRead(card),
      updateRateCard: (...args: unknown[]) => mockUpdateRates(...args),
    },
  };
});
jest.mock('../src/services/bookingService', () => ({
  BookingService: {
    getCustomerBookings: () => mockRead(mockBookings),
    getCustomerTripStats: async () => null,
    getBookingById: () => mockRead(undefined),
    subscribeToUserBookings: (_uid: string, _role: string, next: any, fail: any) => {
      if (mockFail) fail(new Error('offline'));
      else next(mockBookings);
      return () => {};
    },
  },
}));
jest.mock('../src/services/driverService', () => ({
  DriverService: {
    getDriverById: () => mockRead(mockDriver),
    getDriverVerificationDocuments: () => mockRead([]),
    updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
    updateVerifiedPhone: (...args: unknown[]) => mockUpdatePhone(...args),
  },
}));
jest.mock('../src/services/userPrivateService', () => ({
  UserPrivateService: { getIdentityNumbers: async () => ({}), getUpiId: async () => null },
}));
jest.mock('../src/services/availabilityService', () => ({
  ...jest.requireActual('../src/services/availabilityService'),
  AvailabilityService: {
    getDriverBlocks: () => mockRead(mockBlocks),
    addBlock: (...args: unknown[]) => mockAddBlock(...args),
    deleteBlock: async () => {},
  },
}));
jest.mock('../src/services/travelCompanyService', () => ({
  TravelCompanyService: {
    listFleetVehicles: () => mockRead(mockCars),
    getTravelCompanyVerification: () => mockRead({ status: mockLiveStatus }),
    getPendingVerifications: () => mockRead(mockPending),
    getPendingVerificationCount: () => mockRead(0),
    approveTravelCompanyVerification: (...args: unknown[]) => mockReview(...args),
    subscribeCompanyBroadcasts: () => () => {},
    subscribeDriverLiveShare: () => () => {},
  },
}));
jest.mock('../src/services/preferredDriversService', () => ({
  PreferredDriversService: { getPreferredDriverIds: async () => [] },
}));
jest.mock('../src/services/customerService', () => ({ CustomerService: { getCustomerProfile: async () => ({ name: 'Asha' }) } }));
jest.mock('../src/services/customerVerificationService', () => ({
  MIN_REJECTION_REASON_LENGTH: 5,
  CustomerVerificationService: {
    getPending: () => mockRead(mockPending),
    getPendingCount: () => mockRead(0),
    review: (...args: unknown[]) => mockReview(...args),
  },
}));
jest.mock('../src/services/reviewService', () => ({ ReviewService: { getDriverReviews: async () => [] } }));
jest.mock('../src/services/outstationGateService', () => ({
  OutstationGateService: { getFromBookings: async () => null, setFastTrack: async () => {} },
}));
jest.mock('../src/services/authService', () => ({ AuthService: { logout: jest.fn() } }));
jest.mock('../src/services/adminService', () => ({
  AdminService: {
    getStatistics: () =>
      mockRead({ totalUsers: 10, customers: 4, drivers: 3, pendingVerifications: 0, activeBookings: 0, completedBookings: 0, openReports: 0 }),
    getAllBookings: () => mockRead(mockBookings),
    getUsers: () => mockRead(mockUsers),
    getUserById: () => mockRead(mockUsers[0]),
    getUserLiveActivity: async () => ({ avgRating: 0, reviewCount: 0, completedTrips: mockTrips }),
    getPendingVerifications: () => mockRead(mockPending),
    getDriverVerificationDocuments: () => mockRead([]),
    getReports: () => mockRead(mockReport ? [mockReport] : []),
    getReportById: () => mockRead(mockReport),
    updateVerificationStatus: (...args: unknown[]) => mockDriverDecision(...args),
    updateReportStatus: (...args: unknown[]) => mockReportStatus(...args),
  },
}));

import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { translations } from '../src/i18n/translations';
import { AdminBookings } from '../src/screens/admin/AdminBookings';
import { AdminHome } from '../src/screens/admin/AdminHome';
import { AdminRateCard } from '../src/screens/admin/AdminRateCard';
import { AdminStatistics } from '../src/screens/admin/AdminStatistics';
import { CustomerVerifications } from '../src/screens/admin/CustomerVerifications';
import { ReportDetails } from '../src/screens/admin/ReportDetails';
import { ReportsList } from '../src/screens/admin/ReportsList';
import { TravelCompanyVerificationsScreen } from '../src/screens/admin/TravelCompanyVerificationsScreen';
import { UserDetails } from '../src/screens/admin/UserDetails';
import { UserManagement } from '../src/screens/admin/UserManagement';
import { VerificationDetails } from '../src/screens/admin/VerificationDetails';
import { VerificationQueue } from '../src/screens/admin/VerificationQueue';
import { AvailabilityManager } from '../src/screens/driver/AvailabilityManager';
import { EditDriverProfile } from '../src/screens/driver/EditDriverProfile';
import { VerificationUI } from '../src/screens/driver/VerificationUI';
import { FleetDispatchDashboard } from '../src/screens/travel/FleetDispatchDashboard';
import { FleetGarageScreen } from '../src/screens/travel/FleetGarageScreen';
import { FleetLedgerScreen } from '../src/screens/travel/FleetLedgerScreen';
import { TravelCompanyProfile } from '../src/screens/travel/TravelCompanyProfile';
import { actionErrorKey } from '../src/utils/actionErrorText';
import { formatIstDate, formatIstTime } from '../src/utils/istFormat';
import { addDaysToIsoDate, getTodayIST } from '../src/utils/tripDateGateUtils';

const today = getTodayIST();
const nav = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  setParams: jest.fn(),
  setOptions: jest.fn(),
  addListener: jest.fn(() => () => {}),
});
let navigation = nav();
let tree: renderer.ReactTestRenderer;
const flush = () => act(async () => {});
const mount = async (Screen: React.ComponentType<any>, params: object = {}) => {
  await act(async () => {
    tree = renderer.create(
      <LanguageProvider>
        <ThemeProvider>
          <Screen navigation={navigation} route={{ params }} />
        </ThemeProvider>
      </LanguageProvider>,
    );
  });
  await flush();
};
const byId = (id: string) => tree.root.findAll((n) => n.props.testID === id);
const has = (id: string) => byId(id).length > 0;
const handler = (id: string, prop: string) => byId(id).find((n) => typeof n.props[prop] === 'function')!.props[prop];
const press = async (id: string) => {
  await act(async () => {
    handler(id, 'onPress')();
  });
  await flush();
};
const type = (id: string, value: string) => act(async () => handler(id, 'onChangeText')(value));
const read = (node: any): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(read).join(' ') : node ? read(node.children) : '';
const text = () => read(tree.toJSON());
/** Presses the confirm button of the last dialog this many times in the same tick. */
const confirmDialog = async (times = 1) => {
  const confirm = mockAlert.mock.calls.at(-1)![2].at(-1).onPress;
  await act(async () => {
    for (let i = 0; i < times; i += 1) confirm();
  });
  await flush();
};
const slow = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

const trip = (over: object = {}) => ({
  id: 'trip-1',
  customerId: 'me',
  driverId: 'drv-1',
  customerName: 'Asha',
  tripType: 'local',
  status: 'accepted',
  date: today,
  startDate: today,
  endDate: today,
  startTime: '9:00 AM',
  durationDays: 1,
  totalAmount: 1400,
  pickupArea: 'Pune',
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  navigation = nav();
  mockFail = false;
  mockTrips = 7;
  mockLiveStatus = 'pending';
  mockBookings = [];
  mockCars = [];
  mockBlocks = [];
  mockPending = [];
  mockReport = null;
  mockUsers = [{ id: 'u1', name: 'Ravi', role: 'driver', status: 'active', verificationStatus: 'pending' }];
  mockDriver = { id: 'me', name: 'Ravi', phone: '9876543210', experienceYears: 5, verificationStatus: 'none', localAreas: ['Pune'] };
  mockCompany = {
    id: 'me',
    companyName: 'Sahyadri Tours',
    contactPersonName: 'Neha',
    phone: '9876543210',
    cityArea: 'Pune',
    fleetSize: 4,
    travelCompanyVerified: true,
  };
  mockUpdateRates.mockImplementation(async (rates: object) => ({ ...rates, version: 2, updatedAt: new Date().toISOString() }));
  mockReview.mockImplementation(slow);
  mockDriverDecision.mockImplementation(slow);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  jest.restoreAllMocks();
});

describe('a failed load shows Retry, never an empty or editable screen', () => {
  it.each<[string, React.ComponentType<any>]>([
    ['AvailabilityManager', AvailabilityManager],
    ['VerificationUI', VerificationUI],
    ['FleetGarageScreen', FleetGarageScreen],
    ['FleetDispatchDashboard', FleetDispatchDashboard],
    ['FleetLedgerScreen', FleetLedgerScreen],
    ['AdminBookings', AdminBookings],
    ['AdminRateCard', AdminRateCard],
    ['AdminStatistics', AdminStatistics],
    ['CustomerVerifications', CustomerVerifications],
    ['TravelCompanyVerificationsScreen', TravelCompanyVerificationsScreen],
    ['VerificationQueue', VerificationQueue],
    ['VerificationDetails', VerificationDetails],
    ['UserManagement', UserManagement],
    ['UserDetails', UserDetails],
    ['ReportsList', ReportsList],
    ['ReportDetails', ReportDetails],
  ])('%s', async (_name, Screen) => {
    mockFail = true;
    mockReport = { id: 'r1', category: 'other', status: 'open', date: today, reporterName: 'A', reportedUserName: 'B' };
    await mount(Screen, { userId: 'u1', reportId: 'r1' });
    expect(has('load-failed')).toBe(true);
    expect(text()).not.toContain('raw backend text');
    mockFail = false;
    await act(async () => {
      tree.root.findAll((n) => n.props.testID === 'load-failed')[0]
        .findAll((n) => typeof n.props.onPress === 'function')[0].props.onPress();
    });
    await flush();
    expect(has('load-failed')).toBe(false);
  });

  it('AdminHome says "Not loaded" and offers a retry instead of a zero', async () => {
    mockFail = true;
    await mount(AdminHome);
    expect(text()).toContain('Not loaded');
    expect(text()).not.toContain('Nothing is waiting for you.');
    mockFail = false;
    await press('admin-counts-retry');
    expect(text()).not.toContain('Not loaded');
    expect(text()).toContain('Nothing is waiting for you.');
  });
});

describe('empty screens name the next step', () => {
  it.each<[string, React.ComponentType<any>, string]>([
    ['calendar', AvailabilityManager, 'calendar-empty-action'],
    ['garage', FleetGarageScreen, 'garage-empty-action'],
    ['dispatch', FleetDispatchDashboard, 'dispatch-empty-action'],
    ['ledger', FleetLedgerScreen, 'ledger-empty-action'],
    ['driver queue', VerificationQueue, 'verification-queue-empty'],
    ['owner queue', CustomerVerifications, 'owners-empty'],
    ['company queue', TravelCompanyVerificationsScreen, 'companies-empty'],
    ['reports', ReportsList, 'reports-empty'],
    ['bookings', AdminBookings, 'admin-bookings-empty'],
  ])('%s', async (_name, Screen, id) => {
    await mount(Screen);
    expect(has(id)).toBe(true);
  });

  it('review queues say everything is caught up', async () => {
    await mount(VerificationQueue);
    expect(text()).toContain('All caught up: 0 pending verifications');
  });
});

describe('Driver', () => {
  it('blocks a whole day from today by default, once per double tap', async () => {
    mockAddBlock.mockImplementation(slow);
    await mount(AvailabilityManager);
    await press('calendar-add');
    await act(async () => {
      handler('calendar-save', 'onPress')();
      handler('calendar-save', 'onPress')();
    });
    expect(mockAddBlock).toHaveBeenCalledTimes(1);
    expect(mockAddBlock.mock.calls[0][0]).toMatchObject({
      startDate: today,
      endDate: today,
      startTime: '00:00',
      endTime: '23:59',
    });
  });

  it('shows today as off inside a multi-day block and hides past blocks', async () => {
    const block = (id: string, from: number, to: number) => ({
      id,
      driverId: 'me',
      type: 'UNAVAILABLE',
      date: addDaysToIsoDate(today, from),
      startDate: addDaysToIsoDate(today, from),
      endDate: addDaysToIsoDate(today, to),
      startTime: '00:00',
      endTime: '23:59',
    });
    mockBlocks = [block('now', -1, 1), block('old', -9, -8)];
    await mount(AvailabilityManager);
    expect(has('block-delete-now')).toBe(true);
    expect(has('block-delete-old')).toBe(false);
    expect(text()).toContain(translations.s2CalTodayOff.en);
  });

  it('saves a changed phone only after OTP, through the verified path', async () => {
    await mount(EditDriverProfile, { profile: mockDriver });
    await type('edit-phone', '9123456780');
    await press('edit-save');
    expect(mockUpdatePhone).not.toHaveBeenCalled();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
    const card = tree.root.find((n) => (n.type as unknown) === 'PhoneChangeOtpCard');
    await act(async () => card.props.onVerified());
    await press('edit-save');
    expect(mockUpdatePhone).toHaveBeenCalledTimes(1);
    expect(mockUpdatePhone.mock.calls[0][2]).toBe('9123456780');
  });

  it('refuses an impossible experience value', async () => {
    await mount(EditDriverProfile, { profile: mockDriver });
    await type('edit-experience', '99');
    await press('edit-save');
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('never shows raw backend text for a failed action', () => {
    const key = actionErrorKey(new Error('[firestore/permission-denied] secret'), 'profileUpdateError');
    expect(translations[key as keyof typeof translations].en).not.toContain('firestore');
  });

  it('formats timestamps in Indian time on any phone', () => {
    expect(formatIstDate('2026-12-10T20:00:00Z')).toBe('11 Dec 2026');
    expect(formatIstTime('2026-12-10T20:00:00Z')).toMatch(/1:30/);
  });
});

describe('Travel company', () => {
  it('does not call an unreadable verification "pending"', async () => {
    mockCompany.travelCompanyVerified = false;
    mockFail = true;
    await mount(TravelCompanyProfile);
    expect(has('company-status-unknown')).toBe(true);
    mockFail = false;
    mockLiveStatus = 'rejected';
    await press('company-status-retry');
    expect(has('company-resubmit')).toBe(true);
  });

  it('locks dispatch and convoy until approval and points to the garage', async () => {
    mockCompany.travelCompanyVerified = false;
    await mount(FleetDispatchDashboard);
    for (const id of ['dispatch-car', 'broadcast-need']) expect(byId(id)[0].props.disabled).toBe(true);
    await press('dispatch-empty-action');
    expect(navigation.navigate).not.toHaveBeenCalledWith('TripRequirements');
  });

  it('explains why approved company details are read-only', async () => {
    await mount(TravelCompanyProfile);
    await press('company-row-details');
    expect(has('company-details-lock')).toBe(true);
  });

  it('puts settled Outstation fare with a single overtime charge in the ledger', async () => {
    mockBookings = [
      trip({
        status: 'completed',
        isTravelCompanyBooking: true,
        tripType: 'outstation',
        carModel: 'Innova',
        completedAt: new Date().toISOString(),
        finalSettlement: { grossTotal: 3150, overtimeAmount: 150, overtimeHours: 1, balancePayableToDriver: 2950 },
      }),
    ];
    await mount(FleetLedgerScreen);
    expect(has('ledger-row-trip-1')).toBe(true);
    expect(text()).toContain('3,150');
    expect(text()).not.toContain('3,300');
  });
});

describe('Admin', () => {
  it('separates live from past and expired bookings and searches them', async () => {
    mockBookings = [
      trip({ id: 'live-trip' }),
      trip({ id: 'old-request', status: 'requested', date: '2026-01-05', startDate: '2026-01-05', endDate: '2026-01-05' }),
      trip({ id: 'done-trip', status: 'completed', customerName: 'Bala', finalSettlement: { grossTotal: 1550 } }),
    ];
    await mount(AdminBookings);
    expect(text()).toContain('Live (1)');
    expect(text()).toContain('Past (2)');
    await type('admin-bookings-search', 'bala');
    expect(has('admin-bookings-no-match')).toBe(true);
  });

  it('explains the three rate tiers and publishes once per double tap', async () => {
    mockUpdateRates.mockImplementation(() => new Promise(() => {}));
    await mount(AdminRateCard);
    for (const key of ['s2TierLocal', 's2TierMultiDay', 's2TierOutstation'] as const) {
      expect(text()).toContain(translations[key].en);
    }
    await act(async () => {
      handler('admin-rate-save', 'onPress')();
      handler('admin-rate-save', 'onPress')();
    });
    expect(mockUpdateRates).toHaveBeenCalledTimes(1);
  });

  it('counts companies and admins in the user split', async () => {
    await mount(AdminStatistics);
    expect(text()).toContain('Companies and admins (3)');
  });

  it('shows an unread trip count as not loaded, never 0', async () => {
    mockTrips = null;
    await mount(UserDetails, { userId: 'u1' });
    expect(text()).toContain('Not loaded');
    expect(has('user-activity-retry')).toBe(true);
  });

  it('approves a driver once and warns when documents are missing', async () => {
    mockDriver.photoUrl = 'data:image/jpeg;base64,x';
    await mount(VerificationDetails, { userId: 'u1' });
    await press('driver-approve');
    expect(mockAlert.mock.calls.at(-1)![1]).toContain(translations.s2ApproveNoDocs.en);
    await confirmDialog(2);
    expect(mockDriverDecision).toHaveBeenCalledTimes(1);
  });

  it('asks before closing a report, and warns when its trip did not load', async () => {
    mockReport = { id: 'r1', category: 'harassment', status: 'open', date: today, bookingId: 'b1', reporterName: 'A', reportedUserName: 'B' };
    await mount(ReportDetails, { reportId: 'r1' });
    expect(text()).toContain('Harassment');
    expect(has('report-linked-failed')).toBe(true);
    const resolve = tree.root.findAll((n) => n.props.title === 'Resolve Incident' && n.props.onPress)[0];
    await act(async () => resolve.props.onPress());
    expect(mockReportStatus).not.toHaveBeenCalled();
    await confirmDialog();
    expect(mockReportStatus).toHaveBeenCalledWith('r1', 'resolved');
  });
});

it('every Sprint 2 text exists in English, Marathi and Hindi with the same placeholders', () => {
  const slots = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join();
  const entries = Object.entries(translations).filter(([key]) => key.startsWith('s2'));
  expect(entries.length).toBeGreaterThan(100);
  for (const [key, { en, mr, hi }] of entries as [string, Record<string, string>][]) {
    expect([key, Boolean(en && mr && hi), slots(mr), slots(hi)]).toEqual([key, true, slots(en), slots(en)]);
  }
});
