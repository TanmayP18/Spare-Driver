import React from 'react';
import { Image, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('../src/context/ThemeContext', () => {
  const { lightColors } = jest.requireActual('../src/theme');
  return { useAppTheme: () => ({ colors: lightColors, isDark: false }) };
});
jest.mock('../src/context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));
jest.mock('../src/utils/handoverPhotoPicker', () => ({ promptForHandoverDataUri: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
jest.mock('@react-native-firebase/firestore', () => ({}));

import { LiveTripMeterCard } from '../src/components/LiveTripMeterCard';
import { PostTripSignOffCard } from '../src/components/PostTripSignOffCard';
import { PreTripHandoverGateCard } from '../src/components/PreTripHandoverGateCard';
import { SafeArrivalCard } from '../src/components/SafeArrivalCard';
import { Booking, PostTripHandover, PreTripHandover } from '../src/types';

const pre: PreTripHandover = {
  startOdometerKm: 42000,
  dashboardFuelPhotoUri: 'data:start',
  conditionStatus: 'pre_existing_marks',
  preExistingMarksNote: 'Rear door scratch',
  essentialsCheck: { rcInsurancePucPresent: true, fastagActive: false, spareWheelAndJackPresent: true },
  submittedAt: '2026-12-26T04:00:00.000Z',
  submittedBy: 'drv',
};
const post: PostTripHandover = {
  startOdometerKm: 42000,
  endOdometerKm: 42150,
  totalDistanceKm: 150,
  odometerPhotoUri: 'data:end',
  submittedAt: '2026-12-26T12:00:00.000Z',
  submittedBy: 'drv',
  customerSignOffStatus: 'confirmed_ok',
};

const render = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  const images = tree.root.findAllByType(Image).map(node => (node.props.source as { uri: string }).uri);
  const text = tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat(3).join(''))
    .join('\n');
  return { tree, images, text };
};

describe('safety suite cards', () => {
  test('sign-off compares start and end dashboards with the marks note', () => {
    const { images, text } = render(
      <PostTripSignOffCard handover={post} preTripHandover={pre} role="customer" canCustomerAct={false} />,
    );
    expect(images).toEqual(['data:start', 'data:end']);
    expect(text).toContain('"driven":150');
    expect(text).toContain('Rear door scratch');
  });

  test('sign-off on a legacy booking shows only the ending photo', () => {
    const { images } = render(<PostTripSignOffCard handover={post} role="driver" canCustomerAct={false} />);
    expect(images).toEqual(['data:end']);
  });

  test('gate shows the confirm action until locked', () => {
    const props = { handover: pre, tripStarted: false, checked: false, onToggleChecked: jest.fn(), onConfirm: jest.fn() };
    const open = render(<PreTripHandoverGateCard {...props} />);
    expect(open.text).toContain('ptGateConfirmBtn');
    expect(open.text).toContain('ptStatusNotConfirmed');
    const locked = render(
      <PreTripHandoverGateCard
        {...props}
        tripStarted
        confirmation={{ confirmed: true, confirmedAt: '2026-12-26T04:30:00.000Z', confirmedBy: 'cust' }}
      />,
    );
    expect(locked.text).toContain('"time":"10:00"');
    expect(locked.text).not.toContain('ptGateConfirmBtn');
  });

  test('safe arrival: driver button, customer nothing, badge for both once done', () => {
    const active = { status: 'in_progress', tripType: 'local' } as Booking;
    expect(render(<SafeArrivalCard booking={active} onCheckIn={jest.fn()} />).text).toContain('safeArrivalBtn');
    expect(render(<SafeArrivalCard booking={active} />).text).toBe('');
    const done = { ...active, driverSafeArrivalCheckIn: { checkedInAt: '2026-12-26T17:00:00.000Z', checkedInBy: 'd' } };
    expect(render(<SafeArrivalCard booking={done} />).text).toContain('"time":"22:30"');
  });
});

describe('final settlement receipt', () => {
  const settled = (tolls?: number) =>
    ({
      id: 'b1',
      status: 'completed',
      date: '27 Dec 2026',
      startTime: '09:00 AM',
      agreedPrice: 1477,
      foodAllowanceAmount: 500,
      completionConfirmation: { status: 'confirmed', ...(tolls ? { tollOrExtraCharges: tolls } : {}) },
      finalSettlement: {
        startedAt: '2026-12-27T03:30:00.000Z',
        elapsedMinutes: 630,
        dutyThresholdMinutes: 480,
        baseWageExcludingFood: 977,
        foodAllowanceAmount: 500,
        overtimeHours: 3,
        overtimeAmount: 300,
        extensionAddedDays: 0,
        extensionExtraTotal: 0,
        grossTotal: 1777,
        driverDepositAdvance: 200,
        platformFeePaid: 10,
        balancePayableToDriver: 1577,
        totalDistanceDrivenKm: 40,
        mealsProvidedByCustomer: false,
      },
    }) as unknown as Booking;

  test('counts the tolls the driver paid in the cash the customer owes', () => {
    const { text } = render(<LiveTripMeterCard booking={settled(120)} role="driver" />);
    expect(text).toContain('tollsAndParkingLabel');
    expect(text).toContain('+₹120');
    expect(text).toContain('₹1,697');
    expect(text).toContain('₹1,897');
  });

  test('leaves the settlement unchanged without tolls', () => {
    const { text } = render(<LiveTripMeterCard booking={settled()} role="customer" />);
    expect(text).not.toContain('tollsAndParkingLabel');
    expect(text).toContain('₹1,577');
    expect(text).toContain('₹1,777');
  });
});
