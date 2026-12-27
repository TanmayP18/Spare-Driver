import React from 'react';
import renderer, { act } from 'react-test-renderer';

const DAY = 24 * 60 * 60 * 1000;
const isoDay = (offset: number) => new Date(Date.now() + 5.5 * 60 * 60 * 1000 + offset * DAY).toISOString().slice(0, 10);

let mockBooking: any;
let mockDriver: any;
let mockCompany: any;
let mockBookings: any[] = [];
let mockBlocks: any[] = [];
let mockStats: any;
const mockOwnerCount = jest.fn();
const mockCompanyCount = jest.fn();
const mockAccept = jest.fn(async () => {});
const mockConsent = jest.fn(async () => {});
const mockBlockDay = jest.fn(async () => {});
const mockDeleteBlock = jest.fn(async () => {});
const mockSos = jest.fn(async (_report: any) => 'sent');
const mockSelfie = jest.fn();
const mockPhoto = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: async () => ({ status: 'granted' }),
  getCurrentPositionAsync: async () => ({ coords: { latitude: 16.7, longitude: 74.2 } }),
  getLastKnownPositionAsync: async () => null,
}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-notifications', () => ({}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => ({ currentUser: { uid: 'drv-1', displayName: 'Ravi' } }),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn(),
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: async () => ({ docs: [] }),
  onSnapshot: (_ref: unknown, next: any) => {
    next({ exists: () => true, id: 'booking-123', data: () => mockBooking, docs: [] });
    return () => {};
  },
}));
jest.mock('../src/utils/handoverPhotoPicker', () => ({
  captureLiveDriverSelfie: () => mockSelfie(),
  promptForHandoverDataUri: () => mockPhoto(),
}));
jest.mock('../src/utils/sosUtils', () => ({
  ...jest.requireActual('../src/utils/sosUtils'),
  submitSosReport: (report: any) => mockSos(report),
}));
jest.mock('../src/utils/legalTermsContent', () => ({
  ...jest.requireActual('../src/utils/legalTermsContent'),
  recordTermsConsent: (...args: any[]) => (mockConsent as any)(...args),
}));
jest.mock('../src/components/TripMapView', () => ({ TripMapView: 'TripMapView' }));
jest.mock('../src/components/BookingChatModal', () => ({ BookingChatModal: 'BookingChatModal' }));
jest.mock('../src/components/ShareTripSafetySheet', () => ({ ShareTripSafetySheet: 'ShareTripSafetySheet' }));
jest.mock('../src/components/LiveSharingBanner', () => ({ LiveSharingBanner: 'LiveSharingBanner' }));
jest.mock('../src/components/SafetyCheckInBanner', () => ({ SafetyCheckInBanner: 'SafetyCheckInBanner' }));
jest.mock('../src/components/LiveTripMeterCard', () => ({ LiveTripMeterCard: 'LiveTripMeterCard' }));
jest.mock('../src/components/TrustedContactsModal', () => ({ TrustedContactsModal: 'TrustedContactsModal' }));
jest.mock('../src/components/fleet/FleetBroadcastModal', () => ({ FleetBroadcastModal: 'FleetBroadcastModal' }));
jest.mock('../src/components/AppearanceCustomizationCard', () => ({
  AppearanceCustomizationCard: 'AppearanceCustomizationCard',
  FONT_LABELS: { modern: 'phAppearance', classic: 'phAppearance', rounded: 'phAppearance', system: 'phAppearance' },
}));
jest.mock('../src/hooks/useTravelCompany', () => ({ useTravelCompany: () => mockCompany }));
jest.mock('../src/hooks/useLiveRateCard', () => {
  const { DEFAULT_STANDARD_RATE_CARD } = jest.requireActual('../src/utils/pricingUtils');
  return { useLiveRateCard: () => DEFAULT_STANDARD_RATE_CARD };
});
jest.mock('../src/services/bookingService', () => ({
  BookingService: {
    getPrivateTripDetails: async () => null,
    getDriverLiveMetrics: async () => ({
      completedTrips: 12,
      activeTrips: 1,
      completionRate: 100,
      cancelledByDriver: 0,
      recentCompletedLast30Days: 3,
      uniqueCustomerCount: 5,
    }),
    getDriverRequests: async () => mockBookings,
    getDriverBookings: async () => mockBookings,
    getBookingById: async () => mockBooking,
    getCustomerTripStats: async () => ({ total: 4, completed: 3, cancelled: 0 }),
    acceptBookingViaServer: (...args: any[]) => (mockAccept as any)(...args),
    subscribeToUserBookings: (_uid: string, _role: string, next: any) => {
      next(mockBookings);
      return () => {};
    },
  },
}));
jest.mock('../src/services/driverService', () => ({ DriverService: { getDriverById: async () => mockDriver } }));
jest.mock('../src/services/customerService', () => ({
  CustomerService: { getCustomerProfile: async () => ({ id: 'cust-1', name: 'Asha', phoneVerified: true }) },
}));
jest.mock('../src/services/twoWayReviewService', () => ({
  TwoWayReviewService: {
    getDriverAvoidedCustomerIds: async () => new Set(),
    getCustomerReputationSummary: async () => null,
    getDriverReviewForBooking: async () => null,
    getCustomerReviewForBooking: async () => null,
  },
}));
jest.mock('../src/services/outstationGateService', () => ({
  OutstationGateService: {
    getFromBookings: async () => {
      const { evaluateOutstationEligibility } = jest.requireActual('../src/utils/outstationGateUtils');
      return evaluateOutstationEligibility({ completedLocalTrips: 6, averageRating: 4.8, reviewCount: 4 });
    },
  },
}));
jest.mock('../src/services/availabilityService', () => ({
  ...jest.requireActual('../src/services/availabilityService'),
  AvailabilityService: {
    getBlocksForDate: async () => mockBlocks,
    blockFullDay: (...args: any[]) => (mockBlockDay as any)(...args),
    deleteBlock: (...args: any[]) => (mockDeleteBlock as any)(...args),
  },
}));
jest.mock('../src/services/travelCompanyService', () => ({
  TravelCompanyService: {
    getTravelCompanyVerification: async () => ({ status: 'pending' }),
    getPendingVerificationCount: () => mockCompanyCount(),
    subscribeCompanyBroadcasts: () => () => {},
    subscribeOpenFleetBroadcastsForDriver: () => () => {},
    subscribeDriverLiveShare: () => () => {},
  },
}));
jest.mock('../src/services/preferredDriversService', () => ({
  PreferredDriversService: { getPreferredDriverIds: async () => [] },
}));
jest.mock('../src/services/customerVerificationService', () => ({
  CustomerVerificationService: { getPendingCount: () => mockOwnerCount() },
}));
jest.mock('../src/services/adminService', () => ({ AdminService: { getStatistics: async () => mockStats } }));
jest.mock('../src/services/authService', () => ({ AuthService: { logout: jest.fn() } }));

import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { CarHandoverModal } from '../src/components/CarHandoverModal';
import { PostTripHandoverModal } from '../src/components/PostTripHandoverModal';
import { SosPanicModal } from '../src/components/SosPanicModal';
import { AdminHome } from '../src/screens/admin/AdminHome';
import { DriverBookingDetails } from '../src/screens/driver/DriverBookingDetails';
import { DriverHome } from '../src/screens/driver/DriverHome';
import { DriverProfile } from '../src/screens/driver/DriverProfile';
import { FleetDispatchDashboard } from '../src/screens/travel/FleetDispatchDashboard';
import { BookingRequests } from '../src/screens/driver/BookingRequests';
import { RequestDetails } from '../src/screens/driver/RequestDetails';
import { TravelCompanyProfile } from '../src/screens/travel/TravelCompanyProfile';
import { findFullDayBlocks, isMultiDayBlock } from '../src/services/availabilityService';
import { filterVisibleRequests, pickCurrentTrip } from '../src/utils/driverRequestUtils';

const nav = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  setParams: jest.fn(),
  setOptions: jest.fn(),
  addListener: jest.fn(() => () => {}),
});

let tree: renderer.ReactTestRenderer;
const flush = () => act(async () => {});
const mount = async (children: React.ReactNode) => {
  await act(async () => {
    tree = renderer.create(
      <LanguageProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </LanguageProvider>,
    );
  });
  await flush();
};
const byId = (id: string) => tree.root.findAll((n) => n.props.testID === id);
const press = async (id: string) => {
  await act(async () => {
    byId(id).find((n) => typeof n.props.onPress === 'function')!.props.onPress();
  });
  await flush();
};
const read = (node: any): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(read).join(' ') : node ? read(node.children) : '';
const text = () => read(tree.toJSON());
const textIn = (id: string) => {
  const collect = (n: any): string => (typeof n === 'string' ? n : n.children.map(collect).join(' '));
  return byId(id).length ? collect(byId(id)[0]) : '';
};
const has = (type: string) => tree.root.findAll((n) => (n.type as unknown) === type).length > 0;
const isDisabled = (id: string) => byId(id).some((n) => n.props.disabled === true);

const baseBooking = {
  id: 'booking-123',
  customerId: 'cust-1',
  driverId: 'drv-1',
  customerName: 'Asha',
  tripType: 'local',
  date: isoDay(0),
  startTime: '09:00 AM',
  pickupLocation: 'Pune',
  destination: 'Mumbai',
  indicativePrice: 1000,
  agreedPrice: 1000,
  confirmationDepositAmount: 210,
  platformFee: 10,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSos.mockResolvedValue('sent');
  mockOwnerCount.mockResolvedValue(0);
  mockCompanyCount.mockResolvedValue(0);
  mockBookings = [];
  mockBlocks = [];
  mockStats = { totalUsers: 9, pendingVerifications: 0, activeBookings: 2, openReports: 0 };
  mockDriver = {
    id: 'drv-1',
    name: 'Ravi',
    initials: 'R',
    role: 'driver',
    verificationStatus: 'verified',
    avgRating: 4.8,
    reviewCount: 4,
    experienceYears: 6,
    completedTrips: 12,
  };
  mockCompany = {
    id: 'drv-1',
    companyName: 'Sai Travels',
    contactPersonName: 'Meera',
    cityArea: 'Kolhapur',
    fleetSize: 4,
    travelCompanyVerified: true,
  };
});
afterEach(() => act(() => tree?.unmount()));

describe('driver hub and home', () => {
  it('opens every driver setting in one tap', async () => {
    const navigation = nav();
    await mount(<DriverProfile navigation={navigation} />);
    for (const row of ['rates', 'earnings', 'skills', 'reviews', 'verification', 'appearance']) {
      await press(`driver-row-${row}`);
    }
    expect(navigation.navigate.mock.calls.map((c) => c[0])).toEqual([
      'DriverRates',
      'MonthlyEarningsReport',
      'DriverSkills',
      'DriverReviews',
      'VerificationUI',
      'DriverAppearance',
    ]);
    expect(text()).toContain('4.8');
    expect(has('AppearanceCustomizationCard')).toBe(false);
  });

  it('shows the running trip and jumps to requests', async () => {
    mockBookings = [
      { ...baseBooking, id: 'later', status: 'accepted', date: isoDay(1) },
      { ...baseBooking, id: 'now', status: 'in_progress' },
      { ...baseBooking, id: 'new', status: 'requested', date: isoDay(3) },
    ];
    const navigation = nav();
    await mount(<DriverHome navigation={navigation} />);
    await press('driver-current-trip');
    expect(navigation.navigate).toHaveBeenCalledWith('DriverBookingDetails', { bookingId: 'now' });
    await press('driver-requests-summary');
    expect(navigation.navigate).toHaveBeenCalledWith('Requests', { segment: 'bookings' });
  });

  it('turns today off with a full-day block, and back on by removing it', async () => {
    const toggle = (value: boolean) =>
      act(async () => {
        byId('driver-availability-switch').find((n) => n.props.onValueChange)!.props.onValueChange(value);
      });
    await mount(<DriverHome navigation={nav()} />);
    await toggle(false);
    expect(mockBlockDay).toHaveBeenCalledWith('drv-1', isoDay(0), expect.any(String));

    act(() => tree.unmount());
    mockBlocks = [
      { id: 'b1', driverId: 'drv-1', type: 'UNAVAILABLE', date: isoDay(0), startTime: '00:00', endTime: '23:59' },
    ];
    await mount(<DriverHome navigation={nav()} />);
    await toggle(true);
    expect(mockDeleteBlock).toHaveBeenCalledWith('b1');
  });

  it('never opens other days or booked trips when today is switched back on', async () => {
    const today = isoDay(0);
    const block = { id: 'b', driverId: 'drv-1', type: 'UNAVAILABLE', date: today, startTime: '00:00', endTime: '23:59' } as any;
    expect(findFullDayBlocks([block], today)).toHaveLength(1);
    expect(findFullDayBlocks([{ ...block, type: 'BOOKED' }], today)).toHaveLength(0);
    expect(findFullDayBlocks([{ ...block, startTime: '14:00' }], today)).toHaveLength(0);
    expect(isMultiDayBlock(block)).toBe(false);
    expect(isMultiDayBlock({ ...block, endDate: isoDay(2) })).toBe(true);
  });

  it('keeps the request rules in one place for the list, home and badge', () => {
    const access = { driver: null, avoidedCustomerIds: new Set(['bad']), outstationUnlocked: false };
    const make = (extra: object) => ({ ...baseBooking, status: 'requested', ...extra }) as any;
    const visible = filterVisibleRequests(
      [make({ id: 'ok' }), make({ id: 'avoided', customerId: 'bad' }), make({ id: 'far', tripType: 'outstation' })],
      access,
    );
    expect(visible.map((b) => b.id)).toEqual(['ok']);
    expect(pickCurrentTrip([make({ id: 'only-requested' })])).toBeNull();
  });
});

describe('answering a request', () => {
  it('never accepts before the terms are ticked, and says so beside the button', async () => {
    mockBooking = { ...baseBooking, status: 'requested', agreedPrice: undefined, date: isoDay(2) };
    await mount(<RequestDetails route={{ params: { requestId: 'booking-123', bookingId: 'booking-123' } }} navigation={nav()} />);
    expect(textIn('request-summary')).toMatch(/200.*800.*0% commission/);
    expect(byId('driver-request-terms-consent').some((n) => n.props.checked === true)).toBe(false);
    expect(byId('accept-consent-hint').length).toBeGreaterThan(0);

    await press('accept-request');
    expect(mockAccept).not.toHaveBeenCalled();
    expect(mockConsent).not.toHaveBeenCalled();

    await act(async () => {
      byId('driver-request-terms-consent').find((n) => typeof n.props.onChange === 'function')!.props.onChange(true);
    });
    expect(byId('accept-consent-hint')).toHaveLength(0);
    await press('accept-request');
    expect(mockConsent).toHaveBeenCalledWith('driver_accept', 'booking-123');
    expect(mockAccept).toHaveBeenCalledTimes(1);
  });

  it('keeps bookings and convoy broadcasts on separate tabs', async () => {
    mockBookings = [{ ...baseBooking, id: 'new', status: 'requested', date: isoDay(3) }];
    await mount(<BookingRequests navigation={nav()} route={{ params: {} }} />);
    expect(text()).toContain('Booking requests (1)');
    expect(text()).toContain('Asha');
    await press('segment-convoys');
    expect(text()).not.toContain('Asha');
  });
});

describe('DriverBookingDetails by trip stage', () => {
  const open = async (extra: object) => {
    mockBooking = { ...baseBooking, ...extra };
    await mount(<DriverBookingDetails route={{ params: { bookingId: baseBooking.id } }} navigation={nav()} />);
  };

  it('waits for the deposit with the trip summary collapsed', async () => {
    await open({ status: 'awaiting_confirmation_payment' });
    expect(textIn('stage-awaiting-deposit')).toContain('210');
    expect(byId('stage-start')).toHaveLength(0);
    expect(byId('driver-trip-details').some((n) => n.props.accessibilityState?.expanded === false)).toBe(true);
  });

  it('puts Start Trip first, and locks it before the trip date', async () => {
    await open({ status: 'accepted' });
    expect(byId('stage-start').length).toBeGreaterThan(0);
    expect(isDisabled('start-trip')).toBe(false);
    act(() => tree.unmount());
    await open({ status: 'accepted', date: isoDay(3) });
    expect(isDisabled('start-trip')).toBe(true);
  });

  it('shows the meter, four actions and a pinned SOS track during a trip', async () => {
    await open({ status: 'in_progress' });
    expect(has('LiveTripMeterCard')).toBe(true);
    for (const id of ['grid-chat', 'grid-share', 'grid-reached', 'grid-end-trip', 'pinned-sos-track']) {
      expect(byId(id).length).toBeGreaterThan(0);
    }
    expect(isDisabled('grid-end-trip')).toBe(false);
  });

  it('shows the full settlement once completed', async () => {
    await open({ status: 'completed', completedAt: new Date().toISOString() });
    const settlement = textIn('stage-settlement');
    expect(settlement).toMatch(/200/);
    expect(settlement).toMatch(/800/);
    expect(byId('pinned-sos-track')).toHaveLength(0);
  });
});

it('sends an already confirmed SOS once, with the position, and offers 112', async () => {
  await mount(<SosPanicModal visible alreadyConfirmed onClose={jest.fn()} role="driver" bookingId="booking-123" />);
  await flush();
  expect(mockSos).toHaveBeenCalledTimes(1);
  expect(mockSos.mock.calls[0][0]).toMatchObject({ bookingId: 'booking-123', lat: 16.7, lng: 74.2 });
  expect(byId('sos-call-112').length).toBeGreaterThan(0);
});

it('still asks for the slide when SOS is opened from a button', async () => {
  await mount(<SosPanicModal visible onClose={jest.fn()} role="driver" bookingId="booking-123" />);
  expect(mockSos).not.toHaveBeenCalled();
  expect(byId('sos-slide-track').length).toBeGreaterThan(0);
});

it('names what the start handover still needs and unlocks submit only when complete', async () => {
  mockSelfie.mockResolvedValue('data:image/jpeg;base64,AAAA');
  mockPhoto.mockResolvedValue('data:image/jpeg;base64,BBBB');
  const onSubmitStart = jest.fn(async () => true);
  await mount(<CarHandoverModal visible onClose={jest.fn()} bookingId="b1" onSubmitStart={onSubmitStart} />);
  expect(textIn('pre-trip-missing')).toContain('live selfie');
  expect(textIn('pre-trip-missing')).toContain('RC, Insurance and PUC');
  expect(isDisabled('pre-trip-submit')).toBe(true);
  expect(byId('hoStepOtp-done').length).toBeGreaterThan(0);
  expect(byId('hoStepSelfie-pending').length).toBeGreaterThan(0);

  await press('pre-trip-selfie');
  expect(byId('hoStepSelfie-done').length).toBeGreaterThan(0);
  await press('pre-trip-dashboard');
  await act(async () => {
    byId('car-handover-odometer').find((n) => n.props.onChangeText)!.props.onChangeText('45210');
  });
  await press('pre-trip-condition-no_visible_marks');
  expect(isDisabled('pre-trip-submit')).toBe(true);
  await press('pre-trip-essential-rcInsurancePucPresent');
  expect(textIn('pre-trip-missing')).toBe('');
  expect(isDisabled('pre-trip-submit')).toBe(false);
  await press('pre-trip-submit');
  expect(onSubmitStart).toHaveBeenCalledTimes(1);
});

it('names what a car drop still needs before the trip can end', async () => {
  await mount(
    <PostTripHandoverModal
      visible
      onClose={jest.fn()}
      startOdometerKm={100}
      bookingMode="car_drop"
      carDropDetails={{ dropoffHandoverType: 'receiver' } as any}
      onSubmit={jest.fn()}
    />,
  );
  const hint = textIn('post-trip-missing');
  expect(hint).toContain('ending odometer');
  expect(hint).toContain('drop-off OTP');
  expect(hint).toContain('2 more');
  expect(isDisabled('post-trip-submit')).toBe(true);
});

describe('travel company', () => {
  it('blocks dispatch until verified and explains why', async () => {
    mockCompany.travelCompanyVerified = false;
    await mount(<FleetDispatchDashboard navigation={nav()} />);
    expect(byId('company-pending-banner').length).toBeGreaterThan(0);
    expect(isDisabled('dispatch-car')).toBe(true);
    expect(isDisabled('broadcast-need')).toBe(true);
  });

  it('shows live cars openly and past dispatches collapsed', async () => {
    mockBookings = [
      { ...baseBooking, id: 'live', customerId: 'drv-1', status: 'in_progress', carModel: 'Ertiga' },
      { ...baseBooking, id: 'old', customerId: 'drv-1', status: 'completed', date: isoDay(-9), carModel: 'Innova' },
    ];
    const navigation = nav();
    await mount(<FleetDispatchDashboard navigation={navigation} />);
    expect(byId('company-pending-banner')).toHaveLength(0);
    expect(textIn('volume-waiver-note')).toContain('/10');
    expect(text()).toContain('Ertiga');
    expect(text()).not.toContain('Innova');
    await press('past-dispatches');
    expect(text()).toContain('Innova');
    await press('fleet-open-live');
    expect(navigation.navigate).toHaveBeenCalledWith('BookingDetails', { bookingId: 'live' });
  });

  it('keeps company settings one tap away', async () => {
    const navigation = nav();
    await mount(<TravelCompanyProfile navigation={navigation} />);
    await press('company-row-appearance');
    await press('company-row-safety');
    expect(navigation.navigate.mock.calls.map((c) => c[0])).toEqual(['CompanyAppearance', 'CustomerSafety']);
    expect(has('AppearanceCustomizationCard')).toBe(false);
  });
});

describe('admin review queue', () => {
  it('surfaces every pending count and opens its queue', async () => {
    mockStats.pendingVerifications = 3;
    mockOwnerCount.mockResolvedValue(2);
    mockCompanyCount.mockResolvedValue(1);
    const navigation = nav();
    await mount(<AdminHome navigation={navigation} />);
    expect(textIn('review-drivers-count')).toBe('3');
    expect(textIn('review-owners-count')).toBe('2');
    expect(textIn('review-companies-count')).toBe('1');
    for (const id of ['review-drivers', 'review-owners', 'review-companies', 'admin-row-bookings', 'admin-row-appearance']) {
      await press(id);
    }
    expect(navigation.navigate.mock.calls.map((c) => c[0])).toEqual([
      'VerificationQueue',
      'CustomerVerifications',
      'TravelCompanyVerifications',
      'AdminBookings',
      'AdminAppearance',
    ]);
  });

  it('never shows a failed count as an empty queue', async () => {
    mockStats = { ...mockStats, loadFailed: true };
    mockOwnerCount.mockRejectedValue(new Error('offline'));
    await mount(<AdminHome navigation={nav()} />);
    expect(textIn('review-drivers-count')).toBe('Not loaded');
    expect(textIn('review-owners-count')).toBe('Not loaded');
    expect(textIn('review-companies-count')).toBe('0');
    expect(text()).not.toContain('Nothing is waiting');
  });
});
