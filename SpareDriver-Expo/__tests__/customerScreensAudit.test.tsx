/** Sprint 1 audit: every auth and customer screen renders, and the bugs found there stay fixed. */
import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
jest.mock('expo-location', () => ({}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-notifications', () => ({ AndroidNotificationPriority: {} }));
jest.mock('expo-status-bar', () => ({ StatusBar: 'StatusBar' }));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn(), useIsFocused: () => true }));
jest.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'cust-1' } }) }));
const mockSetDoc = jest.fn();
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: () => ({ id: 'rep-1' }),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
}));
jest.mock('../src/components/LocationPicker', () => ({ LocationPicker: 'LocationPicker' }));
jest.mock('../src/components/TripMapView', () => ({ TripMapView: 'TripMapView' }));
jest.mock('../src/components/ScheduleDateTimePicker', () => ({
  ...jest.requireActual('../src/components/ScheduleDateTimePicker'),
  ScheduleDateTimePicker: 'ScheduleDateTimePicker',
}));
jest.mock('../src/components/DriverTrustPassportModal', () => ({ TrustPassportChip: 'TrustPassportChip' }));
jest.mock('../src/components/TrustedContactsModal', () => ({ TrustedContactsModal: 'TrustedContactsModal' }));
let mockCompany: any = null;
jest.mock('../src/hooks/useTravelCompany', () => ({ useTravelCompany: () => mockCompany }));
jest.mock('../src/hooks/useLiveRateCard', () => {
  const { DEFAULT_STANDARD_RATE_CARD } = jest.requireActual('../src/utils/pricingUtils');
  return { useLiveRateCard: () => DEFAULT_STANDARD_RATE_CARD };
});
jest.mock('../src/services/rateCardService', () => {
  const { DEFAULT_STANDARD_RATE_CARD: card } = jest.requireActual('../src/utils/pricingUtils');
  return { RateCardService: { getActiveRateCard: async () => card, getRateCard: async () => card, getCachedRateCard: () => card } };
});
const mockRoad = jest.fn();
jest.mock('../src/utils/roadDistanceUtils', () => ({
  ...jest.requireActual('../src/utils/roadDistanceUtils'),
  fetchRealRoadDistanceKm: () => mockRoad(),
}));
const mockBookings = jest.fn();
const mockMyDrivers = jest.fn();
jest.mock('../src/services/bookingService', () => ({
  BookingService: {
    newRequestId: () => 'r1',
    getCustomerBookings: (...args: unknown[]) => mockBookings(...args),
    getActiveCustomerBookings: async () => [],
    getMyDrivers: (...args: unknown[]) => mockMyDrivers(...args),
    getCustomerTripStats: async () => ({ total: 0, completed: 0, cancelled: 0 }),
  },
}));
jest.mock('../src/services/customerRetentionService', () => {
  const { evaluateCustomerLoyalty } = jest.requireActual('../src/utils/retentionAndLoyaltyUtils');
  return { CustomerRetentionService: { load: async () => ({ loyalty: evaluateCustomerLoyalty(0), rebook: null, avoidedDriverIds: null }) } };
});
jest.mock('../src/services/preferredDriversService', () => ({
  PreferredDriversService: { getPreferredDriverIds: async () => [], getPreferredDriversWithLiveStatus: async () => [] },
}));
jest.mock('../src/services/twoWayReviewService', () => ({
  TwoWayReviewService: {
    getCustomerReputationSummary: async () => null,
    getCustomerAvoidedByDriverIds: async () => new Set(),
  },
}));
const mockUpdateProfile = jest.fn(async (..._args: unknown[]) => {});
const mockUpdatePhone = jest.fn(async (..._args: unknown[]) => {});
jest.mock('../src/services/customerService', () => ({
  CustomerService: {
    getCustomerProfile: async () => ({ id: 'cust-1', name: 'Asha', phoneVerified: true }),
    updateCustomerProfile: (...args: unknown[]) => mockUpdateProfile(...args),
    updateVerifiedPhone: (...args: unknown[]) => mockUpdatePhone(...args),
  },
}));
jest.mock('../src/services/customerVerificationService', () => ({ CustomerVerificationService: { get: async () => null } }));
const mockContact = jest.fn();
jest.mock('../src/services/userPrivateService', () => ({
  UserPrivateService: {
    getPrivateGarage: async () => ({ savedCars: [], defaultPickupArea: '' }),
    getEmergencyContact: () => mockContact(),
  },
}));
const mockNotifs = jest.fn();
const mockMarkRead = jest.fn();
jest.mock('../src/services/notificationService', () => ({
  NotificationService: { getUserNotifications: (...a: unknown[]) => mockNotifs(...a), markAsRead: () => mockMarkRead(), markAllAsRead: jest.fn() },
}));
const mockSearch = jest.fn();
const mockDriver = { id: 'd1', name: 'Ravi', reviewCount: 0, verificationStatus: 'verified', experienceYears: 4, completedTrips: 2 };
jest.mock('../src/services/driverService', () => ({
  DriverService: { getAvailableDrivers: (...a: unknown[]) => mockSearch(...a), getDriverById: async () => mockDriver },
}));
jest.mock('../src/services/outstationGateService', () => ({ OutstationGateService: { withEligibility: async (d: unknown) => d } }));
const mockSubmitReview = jest.fn();
jest.mock('../src/services/reviewService', () => ({
  ReviewService: { getDriverReviews: async () => [], submitReview: () => mockSubmitReview() },
}));
jest.mock('../src/services/referenceService', () => ({ ReferenceService: { getDriverReferences: async () => [] } }));
jest.mock('../src/services/aiSummaryService', () => ({ MIN_REVIEWS_FOR_SUMMARY: 3 }));
jest.mock('../src/services/travelCompanyService', () => ({
  TravelCompanyService: { getCompanyBookings: async () => [], listFleetVehicles: async () => [] },
}));
jest.mock('../src/services/authService', () => ({
  AuthService: { checkPhoneRegistered: async () => ({ registered: false }), resetPassword: async () => {}, login: jest.fn() },
  mapEmailAuthError: () => ({ translationKey: 'error' }),
  mapGoogleSignInError: () => ({ translationKey: 'error' }),
}));
jest.mock('../src/utils/phoneOtpService', () => ({
  ...jest.requireActual('../src/utils/phoneOtpService'),
  sendRegistrationOtp: async () => ({ ok: true, deliveredVia: 'notification' }),
  verifyRegistrationOtp: () => ({ ok: true }),
  isPhoneOtpVerified: () => true,
}));

import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { ForgotPasswordScreen } from '../src/screens/auth/ForgotPasswordScreen';
import { LoginScreen } from '../src/screens/auth/LoginScreen';
import { RegisterFormScreen } from '../src/screens/auth/RegisterFormScreen';
import { RegisterRoleScreen } from '../src/screens/auth/RegisterRoleScreen';
import { AvailableDrivers } from '../src/screens/customer/AvailableDrivers';
import { BookingHistory } from '../src/screens/customer/BookingHistory';
import { BookingRequestSent } from '../src/screens/customer/BookingRequestSent';
import { BookingReview } from '../src/screens/customer/BookingReview';
import { CustomerHome } from '../src/screens/customer/CustomerHome';
import { CustomerGarage, CustomerSafety, CustomerVerification } from '../src/screens/customer/CustomerSettings';
import { DriverProfile } from '../src/screens/customer/DriverProfile';
import { EditCustomerProfile } from '../src/screens/customer/EditCustomerProfile';
import { MyDrivers } from '../src/screens/customer/MyDrivers';
import { Notifications } from '../src/screens/customer/Notifications';
import { ReportUser } from '../src/screens/customer/ReportUser';
import { TripRequirements } from '../src/screens/customer/TripRequirements';
import { WriteReview } from '../src/screens/customer/WriteReview';
import { formatIstDateTime } from '../src/utils/istFormat';

const nav = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  reset: jest.fn(),
  canGoBack: () => true,
  addListener: jest.fn(() => () => {}),
});
const flush = () => act(async () => {});
let tree: renderer.ReactTestRenderer;
const mount = async (node: React.ReactNode) => {
  await act(async () => {
    tree = renderer.create(
      <LanguageProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </LanguageProvider>,
    );
  });
  await flush();
};
const byId = (id: string) => tree.root.findAll((n) => n.props.testID === id);
const prop = (id: string, name: string) => byId(id).find((n) => n.props[name] !== undefined)?.props[name];
const press = async (id: string) => {
  await act(async () => prop(id, 'onPress')());
  await flush();
};
const type = (id: string, value: string) => act(async () => prop(id, 'onChangeText')(value));
const text = () => {
  const read = (n: any): string =>
    typeof n === 'string' ? n : Array.isArray(n) ? n.map(read).join(' ') : n ? read(n.children) : '';
  return read(tree.toJSON());
};

beforeEach(() => {
  mockCompany = null;
  [mockBookings, mockMyDrivers, mockNotifs, mockSearch].forEach((m) => m.mockReset().mockResolvedValue([]));
  mockContact.mockReset().mockResolvedValue(null);
  mockRoad.mockReset().mockResolvedValue(null);
  mockSetDoc.mockReset().mockResolvedValue(undefined);
  mockSubmitReview.mockReset();
  mockUpdateProfile.mockClear();
  mockUpdatePhone.mockClear();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.restoreAllMocks();
});

const search = { tripType: 'local', date: '1 Jan 2030', time: '09:00 AM', duration: '8', vehicleType: 'sedan', transmission: 'manual' };
const booking = { id: 'b1', customerId: 'cust-1', driverId: 'd1', date: '1 Jan 2030', startTime: '09:00 AM', status: 'requested', driverSummary: { name: 'Ravi' } };

it.each<[string, (n: any) => React.ReactElement, RegExp]>([
  ['Login', (n) => <LoginScreen navigation={n} />, /Forgot/],
  ['Forgot password', (n) => <ForgotPasswordScreen navigation={n} />, /Open the link we send/],
  ['Role choice', (n) => <RegisterRoleScreen navigation={n} />, /Join Spare Driver/],
  ['Sign-up', (n) => <RegisterFormScreen navigation={n} route={{ params: { role: 'driver' } }} />, /Step 1 of 3/],
  ['Home', (n) => <CustomerHome navigation={n} />, /How it works[\s\S]*₹210/],
  ['Request sent', (n) => <BookingRequestSent navigation={n} route={{ params: { booking } }} />, /Request Sent/],
  ['Driver profile', (n) => <DriverProfile navigation={n} route={{ params: { driverId: 'd1' } }} />, /Ravi/],
  ['Garage', () => <CustomerGarage />, /No cars saved yet/],
  ['Verification', () => <CustomerVerification />, /Build trust with drivers/],
  ['Safety', () => <CustomerSafety />, /Keep your family informed/],
  ['Write review', (n) => <WriteReview navigation={n} route={{ params: { booking } }} />, /How was your trip with Ravi/],
])('%s renders with its guidance', async (_name, build, expected) => {
  await mount(build(nav()));
  expect(text()).toMatch(expected);
});

it.each<[string, (n: any) => React.ReactElement, jest.Mock, string]>([
  ['Trips', (n) => <BookingHistory navigation={n} />, mockBookings, 'trips-empty'],
  ['My drivers', (n) => <MyDrivers navigation={n} />, mockMyDrivers, 'my-drivers-empty'],
  ['Notifications', (n) => <Notifications navigation={n} />, mockNotifs, 'notifications-empty'],
  ['Available drivers', (n) => <AvailableDrivers navigation={n} route={{ params: { searchParams: search } }} />, mockSearch, 'drivers-empty'],
])('%s: a failed load offers a retry and is never shown as an empty list', async (_name, build, load, emptyId) => {
  const n = nav();
  load.mockReset().mockRejectedValue(new Error('offline'));
  await mount(build(n));
  expect(byId('load-failed').length).toBeGreaterThan(0);
  expect(byId(emptyId)).toHaveLength(0);
  load.mockResolvedValue([]);
  await press('load-failed-action');
  expect(byId('load-failed')).toHaveLength(0);
  await press(`${emptyId}-action`);
  expect(n.navigate.mock.calls.length + n.goBack.mock.calls.length).toBe(1);
});

it('does not offer to replace an emergency contact that failed to load', async () => {
  mockContact.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ name: 'Baba', phone: '9876543210' });
  await mount(<CustomerSafety />);
  expect(text()).toContain('Try again');
  await press('emergency-contact-edit');
  expect(text()).toContain('Baba');
});

it('opens the trip from a notification even when marking it read hangs', async () => {
  mockNotifs.mockResolvedValue([{ id: 'n1', type: 'booking_accepted', title: 'T', message: 'M', bookingId: 'b1', read: false, createdAt: '2026-12-27T03:35:00.000Z' }]);
  mockMarkRead.mockReturnValue(new Promise(() => {}));
  const n = nav();
  await mount(<Notifications navigation={n} />);
  expect(text()).toContain('27 Dec 2026, 9:05 AM');
  await act(async () => tree.root.findAll((x) => x.props.accessibilityLabel?.includes?.('. ') && x.props.onPress)[0].props.onPress());
  expect(n.navigate).toHaveBeenCalledWith('BookingDetails', { bookingId: 'b1', autoOpenChat: false });
});

it('lets a travel company send a booking request', async () => {
  await mount(
    <BookingReview
      navigation={nav()}
      route={{ params: { driver: mockDriver, searchParams: { ...search, isTravelCompanyBooking: true, companyName: 'Asha Travels' } } }}
    />,
  );
  expect(prop('review-send', 'disabled')).toBe(true);
  const consent = byId('booking-review-terms-consent').find((x) => x.props.onChange)!;
  await act(async () => consent.props.onChange(true));
  expect(prop('review-send', 'disabled')).toBe(false);
});

describe('trip form', () => {
  const place = (area: string, lat: number, lng: number) => ({ area, address: area, lat, lng });
  const setPlaces = async () => {
    const pickers = () => tree.root.findAll((n) => (n.type as unknown) === 'LocationPicker');
    await act(async () => pickers()[0].props.onChange(place('Rajarampuri', 16.697, 74.243)));
    await act(async () => pickers()[1].props.onChange(place('Shahupuri', 16.705, 74.233)));
  };
  const schedule = () => tree.root.find((n) => (n.type as unknown) === 'ScheduleDateTimePicker').props;
  const pad = (v: number) => String(v).padStart(2, '0');

  it('waits for the road distance, because it decides Local or Outstation', async () => {
    jest.useFakeTimers();
    try {
      let finish: (v: unknown) => void = () => {};
      mockRoad.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      const n = nav();
      await mount(<TripRequirements navigation={n} route={{ params: {} }} />);
      await act(async () => schedule().onChangeStart('2030-01-01'));
      await setPlaces();
      expect(prop('trip-continue', 'disabled')).toBe(true);
      await press('trip-continue');
      expect(n.navigate).not.toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      await act(async () => finish({ distanceKm: 41, durationMinutes: 60, source: 'osrm' }));
      await press('trip-continue');
      expect(n.navigate.mock.calls[0][1].searchParams).toMatchObject({ tripType: 'outstation', distanceKm: 41 });

      // Back to a short route: the trip returns to Local on its own.
      mockRoad.mockResolvedValue({ distanceKm: 4, durationMinutes: 10, source: 'osrm' });
      await act(async () =>
        tree.root.findAll((x) => (x.type as unknown) === 'LocationPicker')[1].props.onChange(place('Station', 16.703, 74.236)),
      );
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      await flush();
      await press('trip-continue');
      expect(n.navigate.mock.calls[1][1].searchParams.tripType).toBe('local');
    } finally {
      jest.useRealTimers();
    }
  });

  it('refuses a start time that is already over today', async () => {
    jest.useFakeTimers({ now: new Date(2029, 5, 10, 15, 0) });
    try {
      const n = nav();
      await mount(<TripRequirements navigation={n} route={{ params: {} }} />);
      const today = new Date();
      await act(async () =>
        schedule().onChangeStart(`${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`),
      );
      await press('trip-continue');
      expect(schedule().startError).toMatch(/already passed/);
      await act(async () => schedule().onChangeTime(new Date(2029, 5, 10, 18, 0)));
      await press('trip-continue');
      expect(schedule().startError).toBeFalsy();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('reports', () => {
  const open = async () => {
    await mount(<ReportUser navigation={nav()} route={{ params: { reportedUserId: 'd1', bookingId: 'b1' } }} />);
    const pressables = tree.root.findAll((n) => typeof n.type !== 'string' && typeof n.props.onPress === 'function');
    await act(async () => pressables[0].props.onPress());
    const submit = tree.root.findAll((n) => n.props.title && n.props.onPress)[0];
    await act(async () => submit.props.onPress());
  };
  it('sends a description that Firestore accepts when the customer writes none', async () => {
    await open();
    const saved = mockSetDoc.mock.calls[0][1];
    expect(saved.description.length).toBeGreaterThanOrEqual(5);
    expect(saved).toMatchObject({ reportedUserId: 'd1', bookingId: 'b1', category: 'misconduct' });
  });
  it('never hides a failed save from the caller', async () => {
    mockSetDoc.mockRejectedValue(new Error('permission-denied'));
    const { ReportService } = jest.requireActual('../src/services/reportService');
    await expect(ReportService.submitReport({ reportedUserId: 'd1', category: 'other', description: 'details' })).rejects.toThrow();
    await mount(<CustomerGarage />);
  });
});

describe('edit profile', () => {
  const open = () =>
    mount(<EditCustomerProfile navigation={nav()} route={{ params: { profile: { name: 'Asha', phone: '+919876543210', email: 'a@b.in' } } }} />);

  it('saves a name alone without touching the verified number', async () => {
    await open();
    await type('edit-name', 'Asha Patil');
    await press('edit-save');
    expect(mockUpdateProfile).toHaveBeenCalledWith('cust-1', { name: 'Asha Patil' });
  });

  it('needs an OTP before a new number can be saved', async () => {
    await open();
    await type('edit-phone', '9123456780');
    expect(prop('edit-save', 'disabled')).toBe(true);
    await press('phone-change-send');
    await type('phone-change-code', '123456');
    await press('phone-change-verify');
    expect(byId('edit-phone-verified').length).toBeGreaterThan(0);
    await press('edit-save');
    expect(mockUpdatePhone).toHaveBeenCalledWith('cust-1', 'Asha', '9123456780');
  });
});

it('explains a refused review in the chosen language instead of raw service text', async () => {
  mockSubmitReview.mockRejectedValue(new Error('You have already reviewed this booking.'));
  await mount(<WriteReview navigation={nav()} route={{ params: { booking } }} />);
  await press('review-star-5');
  await press('review-submit');
  expect(text()).toContain('You have already reviewed this trip.');
});

it('formats instants in India time and tolerates bad input', () => {
  expect(formatIstDateTime('2026-12-31T20:00:00.000Z')).toBe('1 Jan 2027, 1:30 AM');
  expect(formatIstDateTime('nope')).toBe('');
  expect(formatIstDateTime(undefined)).toBe('');
});
