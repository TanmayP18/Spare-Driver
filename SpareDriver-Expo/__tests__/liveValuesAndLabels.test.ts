import * as fs from 'fs';
import * as path from 'path';
import { AdminService } from '../src/services/adminService';
import { RateCardService } from '../src/services/rateCardService';
import { withLiveRatings } from '../src/services/driverRatingService';
import { translations } from '../src/i18n/translations';
import { summarizeCustomerTrips } from '../src/utils/bookingLifecycleUtils';
import { getRatingLabel } from '../src/utils/driverReviewRatings';
import { DEFAULT_STANDARD_RATE_CARD, formatCurrency } from '../src/utils/pricingUtils';
import { buildDailyRateTiers } from '../src/utils/rateCardUtils';

let mockDocs: Record<string, any[]> = {};
let mockFail: string[] = [];
let mockEmit: ((snap: any) => void) | undefined;

jest.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'admin' } }) }));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  collection: (_db: any, name: string) => ({ name }),
  doc: (_db: any, ...parts: string[]) => ({ path: parts.join('/') }),
  where: (field: string, op: string, val: any) => ({ field, op, val }),
  query: (coll: any, ...clauses: any[]) => ({ name: coll.name, clauses }),
  getDocs: async (q: any) => {
    if (mockFail.includes(q.name)) throw new Error('offline');
    const docs = (mockDocs[q.name] || []).filter((d) =>
      (q.clauses || []).every((c: any) => (c.op === 'in' ? c.val.includes(d[c.field]) : d[c.field] === c.val))
    );
    return { docs: docs.map((d) => ({ id: d.id, data: () => d })) };
  },
  onSnapshot: (_ref: any, next: any) => {
    mockEmit = next;
    return () => {};
  },
}));
jest.mock('../src/services/notificationService', () => ({ NotificationService: {} }));

const src = (file: string) => fs.readFileSync(path.resolve(__dirname, '../src', file), 'utf8');
const LANGS = ['en', 'mr', 'hi'] as const;

beforeEach(() => {
  mockDocs = {};
  mockFail = [];
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('#8 DriverProfile daily rates', () => {
  it('never yields a blank amount, even without driver rates or a rate card', () => {
    for (const driver of [null, undefined, {}, { rateCard: { local: 0, multiDay: NaN } }]) {
      const tiers = buildDailyRateTiers(driver as any, null);
      expect(tiers.map((x) => x.tier)).toEqual(['local', 'multiDay', 'outstation']);
      for (const { amount } of tiers) expect(formatCurrency(amount)).toMatch(/^₹[1-9]/);
    }
  });

  it('uses the driver rates and follows a raised Admin floor', () => {
    const driver = { rateCard: { local: 950, multiDay: 1100, outstation: 1300 } };
    const amounts = (card: any) => buildDailyRateTiers(driver, card).map((x) => x.amount);
    expect(amounts(DEFAULT_STANDARD_RATE_CARD)).toEqual([950, 1100, 1300]);
    expect(amounts({ ...DEFAULT_STANDARD_RATE_CARD, dailyRateLocal: 1000 })).toEqual([1000, 1100, 1300]);
  });

  it('marks only the tier that applies to the trip, and none without a trip', () => {
    const applied = (trip?: any) =>
      buildDailyRateTiers({}, null, trip).filter((x) => x.appliesToTrip).map((x) => x.tier);
    expect(applied()).toEqual([]);
    expect(applied({ tripType: 'local', daysCount: 1 })).toEqual(['local']);
    expect(applied({ tripType: 'outstation' })).toEqual(['outstation']);
    expect(applied({ tripType: 'outstation', daysCount: 3 })).toEqual(['outstation']);
    expect(applied({ tripType: 'local', daysCount: 3 })).toEqual(['multiDay']);
  });

  it('has no trip estimate left on the screen', () => {
    expect(src('screens/customer/DriverProfile.tsx')).not.toMatch(/estimate\.total|estimateLabel|ctaPrice/);
  });
});

describe('#12 static labels are never truncated', () => {
  it('shared buttons and badges have no line limit', () => {
    for (const file of ['components/PrimaryButton.tsx', 'components/StatusBadge.tsx', 'components/SectionHeader.tsx']) {
      expect(src(file)).not.toContain('numberOfLines');
    }
  });
});

describe('#20 live values', () => {
  it('interpolates rates in every language instead of hardcoding them', () => {
    const expected: Record<string, string[]> = {
      platformStandardRatesSummary: ['{local}', '{outstation}', '{food}', '{hours}'],
      monthlyReportCardSub: ['{food}'],
      haltMealsAllowance: ['{rate}'],
      meterOvertimeChargedLabel: ['{hours}', '{rate}'],
      maxBudgetPlaceholder: ['{rate}'],
      localDayRate: ['{hours}'],
      errFoodAllowanceMin: ['{min}'],
      adminRateBannerNotice: ['{max}'],
    };
    for (const [key, params] of Object.entries(expected)) {
      for (const lang of LANGS) {
        const text = (translations as any)[key][lang];
        for (const param of params) expect(text).toContain(param);
        expect(text).not.toMatch(/₹|[0-9०-९]{3,}/);
      }
    }
  });

  it('pushes Admin rate changes to subscribers', () => {
    const seen: number[] = [];
    RateCardService.subscribeRateCard((card) => seen.push(card.foodAllowancePerDay));
    mockEmit!({ exists: () => true, data: () => ({ foodAllowancePerDay: 650 }) });
    expect(seen).toEqual([650]);
    expect(RateCardService.getCachedRateCard().foodAllowancePerDay).toBe(650);
  });

  it('gives Admin the same live rating as customers and drivers', async () => {
    mockDocs.reviews = [
      { id: 'r1', bookingId: 'b1', reviewerUid: 'c1', revieweeUid: 'd1', rating: 3, createdAt: '2026-01-02T00:00:00Z' },
      { id: 'r2', bookingId: 'b2', reviewerUid: 'c2', revieweeUid: 'd1', rating: 4, createdAt: '2026-01-03T00:00:00Z' },
    ];
    const stored = { id: 'd1', name: 'D', role: 'driver', status: 'active', rating: 5, reviewCount: 40, completedTrips: 9 };
    const admin = await AdminService.getUserLiveActivity(stored as any);
    const [customerView] = await withLiveRatings([{ ...stored, avgRating: stored.rating }]);
    expect(admin).toMatchObject({ avgRating: 3.5, reviewCount: 2 });
    expect(getRatingLabel(admin, 'New')).toBe(getRatingLabel(customerView, 'New'));
  });

  it('counts completed trips live and keeps seeded history as a lower bound', async () => {
    const done = (id: string) => ({ id, driverId: 'd1', status: 'completed' });
    mockDocs.bookings = [done('1'), done('2'), { id: '3', driverId: 'd1', status: 'rejected' }];
    const trips = async (completedTrips: number) =>
      (await AdminService.getUserLiveActivity({ id: 'd1', role: 'driver', completedTrips } as any)).completedTrips;
    expect(await trips(0)).toBe(2);
    expect(await trips(30)).toBe(30);
    mockFail = ['bookings', 'reviews'];
    expect(await trips(5)).toBe(5);
  });

  it('derives customer profile counters from bookings', () => {
    const statuses = ['completed', 'completed', 'cancelled_by_customer', 'cancelled_by_driver', 'rejected', 'accepted'];
    expect(summarizeCustomerTrips(statuses.map((status) => ({ status })))).toEqual({ total: 6, completed: 2, cancelled: 2 });
  });
});
