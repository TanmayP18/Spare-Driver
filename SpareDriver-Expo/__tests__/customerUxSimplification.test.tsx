import React from 'react';
import renderer, { act } from 'react-test-renderer';

let mockBooking: any;
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
}));
jest.mock('expo-location', () => ({}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-notifications', () => ({}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn(), useIsFocused: () => true }));
let mockReviewed = false;
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => ({ currentUser: { uid: 'cust-1', displayName: 'Asha' } }),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn(),
  onSnapshot: (_ref: unknown, next: any) => {
    next({ exists: () => true, id: 'booking-123', data: () => mockBooking });
    return () => {};
  },
}));
jest.mock('../src/components/LocationPicker', () => ({ LocationPicker: 'LocationPicker' }));
jest.mock('../src/components/TripMapView', () => ({ TripMapView: 'TripMapView' }));
jest.mock('../src/components/BookingChatModal', () => ({ BookingChatModal: 'BookingChatModal' }));
jest.mock('../src/components/RazorpayCheckoutModal', () => ({ RazorpayCheckoutModal: 'RazorpayCheckoutModal' }));
jest.mock('../src/components/CarHandoverModal', () => ({
  CarHandoverModal: 'CarHandoverModal',
  CarHandoverRow: 'CarHandoverRow',
}));
jest.mock('../src/components/ShareTripSafetySheet', () => ({ ShareTripSafetySheet: 'ShareTripSafetySheet' }));
jest.mock('../src/components/LiveSharingBanner', () => ({ LiveSharingBanner: 'LiveSharingBanner' }));
jest.mock('../src/components/SosPanicModal', () => ({ SosPanicModal: 'SosPanicModal' }));
jest.mock('../src/components/EmergencyShareCard', () => ({ EmergencyShareCard: 'EmergencyShareCard' }));
jest.mock('../src/components/DriverTrustPassportModal', () => ({ TrustPassportChip: 'TrustPassportChip' }));
jest.mock('../src/components/DriverIdentityVerifyCard', () => ({ DriverIdentityVerifyCard: 'DriverIdentityVerifyCard' }));
jest.mock('../src/components/PreTripHandoverGateCard', () => ({ PreTripHandoverGateCard: 'PreTripHandoverGateCard' }));
jest.mock('../src/components/LiveTripMeterCard', () => ({ LiveTripMeterCard: 'LiveTripMeterCard' }));
jest.mock('../src/hooks/useTravelCompany', () => ({ useTravelCompany: () => null }));
jest.mock('../src/hooks/useLiveRateCard', () => {
  const { DEFAULT_STANDARD_RATE_CARD } = jest.requireActual('../src/utils/pricingUtils');
  return { useLiveRateCard: () => DEFAULT_STANDARD_RATE_CARD };
});
jest.mock('../src/services/rateCardService', () => {
  const { DEFAULT_STANDARD_RATE_CARD } = jest.requireActual('../src/utils/pricingUtils');
  return {
    RateCardService: {
      getActiveRateCard: async () => DEFAULT_STANDARD_RATE_CARD,
      getRateCard: async () => DEFAULT_STANDARD_RATE_CARD,
      getCachedRateCard: () => DEFAULT_STANDARD_RATE_CARD,
      subscribeToRateCard: () => () => {},
    },
  };
});
const mockGarage = jest.fn();
jest.mock('../src/services/userPrivateService', () => ({
  UserPrivateService: { getPrivateGarage: () => mockGarage(), getEmergencyContact: async () => null },
}));
jest.mock('../src/services/bookingService', () => ({
  BookingService: {
    newRequestId: () => 'r1',
    createBookingRequest: jest.fn(),
    getCustomerTripStats: async () => ({ total: 3, completed: 2, cancelled: 1 }),
    getPrivateTripDetails: async () => null,
    getMyDrivers: async () => [
      { id: 'd1', name: 'Ravi', tripsWithMe: 2, reviewCount: 0 },
      { id: 'd2', name: 'Hidden', tripsWithMe: 1, reviewCount: 0 },
    ],
  },
}));
jest.mock('../src/services/preferredDriversService', () => ({
  PreferredDriversService: {
    getPreferredDriverIds: async () => ['d3'],
    getPreferredDriversWithLiveStatus: async () => [
      { driver: { id: 'd3', name: 'Meera', reviewCount: 0 }, availability: 'busy' },
    ],
    togglePreferredDriver: jest.fn(),
  },
}));
jest.mock('../src/services/twoWayReviewService', () => ({
  TwoWayReviewService: {
    getCustomerReputationSummary: async () => null,
    getCustomerAvoidedByDriverIds: async () => ['d2'],
    getCustomerReviewForBooking: async () => mockReviewed,
    getDriverReviewForBooking: async () => null,
  },
}));
jest.mock('../src/services/customerService', () => ({
  CustomerService: { getCustomerProfile: async () => ({ id: 'cust-1', name: 'Asha', phoneVerified: true }) },
}));
jest.mock('../src/services/driverService', () => ({ DriverService: { getDriverById: async () => null } }));
jest.mock('../src/services/travelCompanyService', () => ({
  TravelCompanyService: { getCompanyBookings: async () => [], listFleetVehicles: async () => [] },
}));
jest.mock('../src/services/authService', () => ({ AuthService: { logout: jest.fn() } }));

import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { RegisterFormScreen } from '../src/screens/auth/RegisterFormScreen';
import { BookingDetails } from '../src/screens/customer/BookingDetails';
import { BookingReview } from '../src/screens/customer/BookingReview';
import { CustomerProfile } from '../src/screens/customer/CustomerProfile';
import { MyDrivers } from '../src/screens/customer/MyDrivers';
import { TripRequirements } from '../src/screens/customer/TripRequirements';

const nav = () => ({ navigate: jest.fn(), goBack: jest.fn(), addListener: jest.fn(() => () => {}), setOptions: jest.fn() });

let tree: renderer.ReactTestRenderer;
const mount = async (children: React.ReactNode) => {
  await act(async () => {
    tree = renderer.create(
      <LanguageProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </LanguageProvider>,
    );
  });
  await act(async () => {});
};
const byId = (id: string) => tree.root.findAll((n) => n.props.testID === id);
const press = (id: string) =>
  act(async () => {
    byId(id).find((n) => typeof n.props.onPress === 'function')!.props.onPress();
  });
const text = () => {
  const read = (node: any): string =>
    typeof node === 'string' ? node : Array.isArray(node) ? node.map(read).join(' ') : node ? read(node.children) : '';
  return read(tree.toJSON());
};
const has = (type: string) => tree.root.findAll((n) => (n.type as unknown) === type).length > 0;

beforeEach(() => {
  mockGarage.mockResolvedValue({ savedCars: [], defaultPickupArea: null });
});
afterEach(() => act(() => tree.unmount()));

it('opens each profile setting in one tap and shows its current state', async () => {
  const navigation = nav();
  await mount(<CustomerProfile navigation={navigation} />);
  await press('profile-row-garage');
  await press('profile-row-safety');
  await press('profile-row-verification');
  await press('profile-row-appearance');
  await press('profile-row-drivers');
  expect(navigation.navigate.mock.calls.map((c) => c[0])).toEqual([
    'CustomerGarage',
    'CustomerSafety',
    'CustomerVerification',
    'CustomerAppearance',
    'MyDrivers',
  ]);
  expect(text()).toContain('Level 1');
});

it('lists known drivers without the ones who avoid this customer, and blocks a busy one', async () => {
  const navigation = nav();
  await mount(<MyDrivers navigation={navigation} />);
  expect(text()).toContain('Ravi');
  expect(text()).not.toContain('Hidden');
  expect(byId('my-driver-book-d3')[0].props.disabled).toBe(true);
  await press('my-driver-book-d1');
  expect(navigation.navigate).toHaveBeenCalledWith('TripRequirements', {
    preselectedDriver: expect.objectContaining({ id: 'd1' }),
  });
});

it('uses the default garage car and says what is missing before continuing', async () => {
  mockGarage.mockResolvedValue({
    savedCars: [
      { id: 'c1', carModel: 'Swift', registrationNumber: 'MH12AB1234', transmission: 'manual', vehicleType: 'hatchback' },
    ],
    defaultPickupArea: null,
  });
  const navigation = nav();
  await mount(<TripRequirements route={{ params: {} }} navigation={navigation} />);
  expect(byId('use-other-car').length).toBeGreaterThan(0);
  await press('trip-continue');
  expect(byId('trip-errors-hint').length).toBeGreaterThan(0);
  expect(navigation.navigate).not.toHaveBeenCalled();
});

it('keeps sign-up on the first step until the mobile number is verified', async () => {
  await mount(<RegisterFormScreen route={{ params: { role: 'customer' } }} navigation={nav()} />);
  expect(text()).toContain('Step 1 of 2');
  await press('register-primary');
  expect(text()).toContain('Step 1 of 2');
});

it('keeps the booking request blocked until the terms are ticked', async () => {
  await mount(
    <BookingReview
      navigation={nav()}
      route={{
        params: {
          driver: { id: 'd1', name: 'Ravi', reviewCount: 0 },
          searchParams: { date: '2030-01-01', tripType: 'local', vehicleType: 'sedan', transmission: 'manual', time: '09:00 AM' },
        },
      }}
    />,
  );
  expect(byId('consent-hint').length).toBeGreaterThan(0);
  expect(byId('booking-review-terms-consent').some((n) => n.props.checked === true)).toBe(false);
});

describe('BookingDetails by trip stage', () => {
  const base = {
    id: 'booking-123',
    customerId: 'cust-1',
    driverId: 'd1',
    date: '2030-01-01',
    startTime: '09:00 AM',
    pickupLocation: 'Pune',
    destination: 'Mumbai',
    driverSummary: { name: 'Ravi' },
    indicativePrice: 1000,
  };
  const open = async (extra: object) => {
    mockBooking = { ...base, ...extra };
    await mount(<BookingDetails route={{ params: { bookingId: base.id } }} navigation={nav()} />);
  };
  const handover = { driverStartSelfie: { photoUri: 'x' }, preTripHandover: { photos: [] } };

  it('keeps an unconfirmed handover open during a trip', async () => {
    await open({ status: 'in_progress', ...handover });
    expect(has('PreTripHandoverGateCard')).toBe(true);
    expect(byId('details-handover-proof')).toHaveLength(0);
    expect(has('LiveTripMeterCard')).toBe(true);
    expect(has('EmergencyShareCard')).toBe(true);
    expect(has('SosPanicModal')).toBe(true);
  });

  it('moves a confirmed handover into the proof card', async () => {
    await open({ status: 'in_progress', ...handover, preTripCustomerConfirmation: { confirmed: true } });
    expect(has('PreTripHandoverGateCard')).toBe(false);
    await press('details-handover-proof');
    expect(has('PreTripHandoverGateCard')).toBe(true);
    expect(has('DriverIdentityVerifyCard')).toBe(true);
  });

  it('shows the pay card with the full upfront split while payment is due', async () => {
    await open({ status: 'awaiting_confirmation_payment', paymentDeadlineAt: '2030-01-01T00:00:00.000Z' });
    expect(text()).toMatch(/200/);
    expect(text()).toMatch(/210/);
  });

  it('does not take a payment after the payment window has closed', async () => {
    await open({ status: 'awaiting_confirmation_payment', paymentDeadlineAt: '2030-01-01T00:00:00.000Z' });
    expect(byId('pay-window-closed')).toHaveLength(0);
    await open({ status: 'awaiting_confirmation_payment', paymentDeadlineAt: '2020-01-01T00:00:00.000Z' });
    expect(byId('pay-window-closed').length).toBeGreaterThan(0);
    expect(text()).toMatch(/The time to pay has run out/);
  });

  it('offers the start OTP to share only until the trip starts', async () => {
    const trip = {
      bookingMode: 'guardian',
      guardianDetails: { passengerName: 'Guest', passengerPhone: '9000000000' },
    };
    await open({ ...trip, status: 'accepted' });
    expect(text()).toMatch(/Share Start-Trip OTP/);
    await open({ ...trip, status: 'completed', completedAt: '2030-01-01T09:00:00.000Z' });
    expect(text()).not.toMatch(/Share Start-Trip OTP/);
  });

  it('offers a review once, and only for a trip long enough to qualify', async () => {
    const trip = { status: 'completed', tripStartedAt: '2030-01-01T04:00:00.000Z' };
    await open({ ...trip, completedAt: '2030-01-01T09:00:00.000Z' });
    expect(text()).toMatch(/Write a Review/);
    await open({ ...trip, completedAt: '2030-01-01T04:30:00.000Z' });
    expect(text()).not.toMatch(/Write a Review/);
    mockReviewed = true;
    await open({ ...trip, completedAt: '2030-01-01T09:00:00.000Z' });
    mockReviewed = false;
    expect(text()).not.toMatch(/Write a Review/);
  });
});
