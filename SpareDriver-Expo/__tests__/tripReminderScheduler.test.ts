const mockCache = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => (mockCache.has(k) ? mockCache.get(k)! : null)),
  setItem: jest.fn(async (k: string, v: string) => {
    mockCache.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockCache.delete(k);
  }),
}));

import * as Notifications from 'expo-notifications';
import {
  cancelAllUserTripReminders,
  computeReminderTriggers,
  parsePickupTime,
  reminderStorageKey,
  syncUserTripReminders,
  ReminderSourceBooking,
} from '../src/utils/tripReminderScheduler';

const N = Notifications as any;

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${Object.values(params).join('|')}` : key;

// Wednesday 10 June 2026, 10:00 local time.
const NOW = new Date(2026, 5, 10, 10, 0, 0, 0);

const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m, d, h, min, 0, 0);

const booking = (over: Partial<ReminderSourceBooking> = {}): ReminderSourceBooking => ({
  id: 'b1',
  status: 'confirmed',
  startDate: '2026-06-15',
  startTime: '09:00 AM',
  driverSummary: { name: 'Ravi' },
  pickupArea: 'Kothrud',
  destinationArea: 'Hinjewadi',
  ...over,
});

const input = (over: Record<string, any> = {}) => ({
  id: 'b1',
  status: 'confirmed',
  startDate: '2026-06-15',
  pickupTime: '09:00 AM',
  ...over,
});

beforeEach(() => {
  mockCache.clear();
  N.__resetMock();
  jest.clearAllMocks();
});

describe('parsePickupTime', () => {
  it('parses 12h and 24h formats', () => {
    expect(parsePickupTime('09:00 AM')).toEqual({ hours: 9, minutes: 0 });
    expect(parsePickupTime('02:30 PM')).toEqual({ hours: 14, minutes: 30 });
    expect(parsePickupTime('12:15 AM')).toEqual({ hours: 0, minutes: 15 });
    expect(parsePickupTime('12:00 PM')).toEqual({ hours: 12, minutes: 0 });
    expect(parsePickupTime('18:45')).toEqual({ hours: 18, minutes: 45 });
  });

  it('returns null for missing or invalid times', () => {
    expect(parsePickupTime(undefined)).toBeNull();
    expect(parsePickupTime('')).toBeNull();
    expect(parsePickupTime('soon')).toBeNull();
    expect(parsePickupTime('25:00')).toBeNull();
  });
});

describe('computeReminderTriggers', () => {
  it('fires the day-before reminder at 18:00 on the previous day', () => {
    const r = computeReminderTriggers(input(), NOW);
    expect(r.dayBeforeAt).toEqual(at(2026, 5, 14, 18));
  });

  it('fires the day-of reminder 2h before a 09:00 AM pickup (07:00)', () => {
    expect(computeReminderTriggers(input(), NOW).dayOfAt).toEqual(at(2026, 5, 15, 7));
  });

  it('uses 2h before 02:30 PM and 18:45 pickups', () => {
    expect(computeReminderTriggers(input({ pickupTime: '02:30 PM' }), NOW).dayOfAt).toEqual(at(2026, 5, 15, 12, 30));
    expect(computeReminderTriggers(input({ pickupTime: '18:45' }), NOW).dayOfAt).toEqual(at(2026, 5, 15, 16, 45));
  });

  it('clamps an early pickup (06:30 AM) to 06:00', () => {
    expect(computeReminderTriggers(input({ pickupTime: '06:30 AM' }), NOW).dayOfAt).toEqual(at(2026, 5, 15, 6));
  });

  it('defaults to 07:00 when the pickup time is missing', () => {
    expect(computeReminderTriggers(input({ pickupTime: null }), NOW).dayOfAt).toEqual(at(2026, 5, 15, 7));
  });

  it('for a trip today in 3h: no day-before, day-of set 2h before pickup', () => {
    const r = computeReminderTriggers(input({ startDate: '2026-06-10', pickupTime: '01:00 PM' }), NOW);
    expect(r.dayBeforeAt).toBeNull();
    expect(r.dayOfAt).toEqual(at(2026, 5, 10, 11));
  });

  it('skips triggers that are within 60 seconds of now', () => {
    const almost = new Date(at(2026, 5, 14, 18).getTime() - 30_000);
    expect(computeReminderTriggers(input(), almost).dayBeforeAt).toBeNull();
  });

  it.each(['pending', 'cancelled', 'completed', 'expired', 'rejected', 'in_progress', undefined])(
    'returns no triggers for status %s',
    status => {
      expect(computeReminderTriggers(input({ status }), NOW)).toEqual({ dayBeforeAt: null, dayOfAt: null });
    },
  );

  it('accepts the accepted status and DD-Mon-YYYY dates', () => {
    const r = computeReminderTriggers(input({ status: 'accepted', startDate: '15 Jun 2026' }), NOW);
    expect(r.dayBeforeAt).toEqual(at(2026, 5, 14, 18));
  });
});

describe('syncUserTripReminders', () => {
  it('schedules both reminders once, on the trip-reminders channel, with no duplicates', async () => {
    await syncUserTripReminders('u1', 'customer', [booking()], t, NOW);
    await syncUserTripReminders('u1', 'customer', [booking()], t, NOW);
    await Promise.all([
      syncUserTripReminders('u1', 'customer', [booking()], t, NOW),
      syncUserTripReminders('u1', 'customer', [booking()], t, NOW),
    ]);

    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    const scheduled = [...N.__getScheduled().values()];
    expect(scheduled).toHaveLength(2);
    for (const req of scheduled) {
      expect(req.trigger.type).toBe(N.SchedulableTriggerInputTypes.DATE);
      expect(req.trigger.channelId).toBe('trip-reminders');
      expect(req.content.data.bookingId).toBe('b1');
      expect(req.content.data.role).toBe('customer');
      expect(req.content.sound).toBe('default');
    }
    const dates = scheduled.map((r: any) => new Date(r.trigger.date).getTime()).sort();
    expect(dates).toEqual([at(2026, 5, 14, 18).getTime(), at(2026, 5, 15, 7).getTime()]);

    const stored = JSON.parse(mockCache.get(reminderStorageKey('u1'))!);
    expect(Object.keys(stored)).toEqual(['b1']);
  });

  it('uses role-specific localized copy', async () => {
    await syncUserTripReminders('u2', 'driver', [booking({ customerName: 'Asha' })], t, NOW);
    const titles = [...N.__getScheduled().values()].map((r: any) => r.content.title);
    expect(titles.every((x: string) => x.startsWith('reminder_driver_'))).toBe(true);
  });

  it('reschedules when the trip time changes', async () => {
    await syncUserTripReminders('u1', 'customer', [booking()], t, NOW);
    await syncUserTripReminders('u1', 'customer', [booking({ startTime: '02:30 PM' })], t, NOW);
    const scheduled = [...N.__getScheduled().values()];
    expect(scheduled).toHaveLength(2);
    const dayOf = scheduled.find((r: any) => r.content.data.type === 'trip_reminder_dayOf');
    expect(new Date(dayOf.trigger.date)).toEqual(at(2026, 5, 15, 12, 30));
  });

  it.each(['cancelled', 'completed', 'expired'])('cancels reminders when the booking becomes %s', async status => {
    await syncUserTripReminders('u1', 'customer', [booking()], t, NOW);
    expect(N.__getScheduled().size).toBe(2);

    await syncUserTripReminders('u1', 'customer', [booking({ status })], t, NOW);
    expect(N.__getScheduled().size).toBe(0);
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
    expect(mockCache.has(reminderStorageKey('u1'))).toBe(false);
  });

  it('cancels reminders for bookings that disappear from the list', async () => {
    await syncUserTripReminders('u1', 'customer', [booking(), booking({ id: 'b2' })], t, NOW);
    expect(N.__getScheduled().size).toBe(4);
    await syncUserTripReminders('u1', 'customer', [booking({ id: 'b2' })], t, NOW);
    expect(N.__getScheduled().size).toBe(2);
  });
});

describe('cancelAllUserTripReminders', () => {
  it('cancels every reminder for the user and clears storage', async () => {
    await syncUserTripReminders('u1', 'customer', [booking(), booking({ id: 'b2' })], t, NOW);
    await syncUserTripReminders('u9', 'driver', [booking({ id: 'b9' })], t, NOW);
    expect(N.__getScheduled().size).toBe(6);

    await cancelAllUserTripReminders('u1');
    expect(N.__getScheduled().size).toBe(2);
    expect(mockCache.has(reminderStorageKey('u1'))).toBe(false);
    expect(mockCache.has(reminderStorageKey('u9'))).toBe(true);
  });

  it('is a no-op without a uid', async () => {
    await expect(cancelAllUserTripReminders(null)).resolves.toBeUndefined();
  });
});
