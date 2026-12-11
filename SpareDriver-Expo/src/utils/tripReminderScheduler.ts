/**
 * Day-Before / Day-Of trip reminders, scheduled as OS-level local
 * notifications so they fire even when the app is closed.
 *
 * - Day-Before: 18:00 local time on (startDate - 1 day).
 * - Day-Of:     pickup - 2h, never earlier than 06:00 (07:00 when the pickup
 *               time is missing or unparseable).
 * - Only confirmed bookings get reminders; anything else (pending, cancelled,
 *   completed, in progress, expired...) has its reminders cancelled.
 * - Bookkeeping lives in AsyncStorage (`@spare_driver_reminders_${uid}`):
 *   bookingId -> { signature, dayBeforeNotificationId?, dayOfNotificationId? }
 *   so a re-sync never double-schedules and changes reschedule cleanly.
 */
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseBookingCalendarDate } from './bookingLifecycleUtils';
import {
  NOTIFICATION_CHANNELS,
  NotificationRole,
  ensureNotificationChannels,
} from './localNotificationService';

export type ReminderTranslateFn = (key: string, params?: Record<string, string | number>) => string;

/** Statuses that represent a confirmed, still-upcoming trip. */
export const REMINDER_ELIGIBLE_STATUSES: readonly string[] = ['accepted', 'confirmed'];

const DAY_BEFORE_HOUR = 18;
const DAY_OF_LEAD_MS = 2 * 60 * 60 * 1000;
const DAY_OF_EARLIEST_HOUR = 6;
const DAY_OF_DEFAULT_HOUR = 7;
const MIN_LEAD_MS = 60 * 1000;

export interface ReminderBookingInput {
  id: string;
  startDate?: string | null;
  pickupTime?: string | null;
  status?: string | null;
}

export interface ReminderTriggers {
  dayBeforeAt: Date | null;
  dayOfAt: Date | null;
}

/**
 * Parses "09:00 AM", "9:00am", "02:30 PM", "18:45", "9 PM" or "9.30 am".
 * Returns null for missing or unparseable input.
 */
export function parsePickupTime(raw?: string | null): { hours: number; minutes: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*([AaPp])\.?\s*[Mm]?\.?$|^(\d{1,2})[:.](\d{2})$/);
  if (!m) return null;
  let hours: number;
  let minutes: number;
  if (m[4] !== undefined) {
    hours = Number(m[4]);
    minutes = Number(m[5]);
    if (hours > 23) return null;
  } else {
    hours = Number(m[1]);
    minutes = m[2] !== undefined ? Number(m[2]) : 0;
    if (hours < 1 || hours > 12) return null;
    const pm = m[3].toLowerCase() === 'p';
    if (hours === 12) hours = pm ? 12 : 0;
    else if (pm) hours += 12;
  }
  if (minutes > 59 || Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return { hours, minutes };
}

export function isReminderEligibleStatus(status?: string | null): boolean {
  return !!status && REMINDER_ELIGIBLE_STATUSES.includes(status);
}

export function computeReminderTriggers(
  booking: ReminderBookingInput,
  now: Date = new Date(),
): ReminderTriggers {
  const none: ReminderTriggers = { dayBeforeAt: null, dayOfAt: null };
  if (!booking || !isReminderEligibleStatus(booking.status)) return none;

  const day = parseBookingCalendarDate(booking.startDate);
  if (!day) return none;

  const threshold = now.getTime() + MIN_LEAD_MS;

  const dayBefore = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, DAY_BEFORE_HOUR, 0, 0, 0);

  const time = parsePickupTime(booking.pickupTime);
  let dayOf: Date;
  if (time) {
    const pickup = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.hours, time.minutes, 0, 0);
    const earliest = new Date(day.getFullYear(), day.getMonth(), day.getDate(), DAY_OF_EARLIEST_HOUR, 0, 0, 0);
    const lead = new Date(pickup.getTime() - DAY_OF_LEAD_MS);
    dayOf = lead.getTime() < earliest.getTime() ? earliest : lead;
    // A pre-dawn pickup (before 06:00) would put the clamped reminder after the
    // pickup itself; keep the plain 2h lead in that case.
    if (dayOf.getTime() >= pickup.getTime()) dayOf = lead;
  } else {
    dayOf = new Date(day.getFullYear(), day.getMonth(), day.getDate(), DAY_OF_DEFAULT_HOUR, 0, 0, 0);
  }

  return {
    dayBeforeAt: dayBefore.getTime() > threshold ? dayBefore : null,
    dayOfAt: dayOf.getTime() > threshold ? dayOf : null,
  };
}

// ─── Copy ───────────────────────────────────────────────────────────────────

/** Booking shape accepted by the sync: a subset of `Booking` (all optional). */
export interface ReminderSourceBooking {
  id: string;
  status?: string | null;
  startDate?: string | null;
  date?: string | null;
  startTime?: string | null;
  estimatedPickupTime?: string | null;
  pickupTime?: string | null;
  customerName?: string | null;
  customerSummary?: { name?: string | null } | null;
  driverSummary?: { name?: string | null } | null;
  driverName?: string | null;
  pickupArea?: string | null;
  pickupLocation?: string | null;
  destinationArea?: string | null;
  destination?: string | null;
}

export function toReminderInput(b: ReminderSourceBooking): ReminderBookingInput {
  return {
    id: b.id,
    status: b.status,
    startDate: b.startDate || b.date || null,
    pickupTime: b.pickupTime || b.estimatedPickupTime || b.startTime || null,
  };
}

const clean = (s?: string | null) => (typeof s === 'string' ? s.trim() : '');

export function buildReminderContent(
  booking: ReminderSourceBooking,
  role: NotificationRole,
  kind: 'dayBefore' | 'dayOf',
  t: ReminderTranslateFn,
): { title: string; body: string } {
  const name =
    role === 'customer'
      ? clean(booking.driverSummary?.name) || clean(booking.driverName) || t('reminder_driverFallback')
      : clean(booking.customerSummary?.name) || clean(booking.customerName) || t('reminder_customerFallback');

  const rawTime = clean(booking.pickupTime) || clean(booking.estimatedPickupTime) || clean(booking.startTime);
  const time = rawTime || t('reminder_timeFallback');

  const from = clean(booking.pickupArea) || clean(booking.pickupLocation);
  const to = clean(booking.destinationArea) || clean(booking.destination);
  const route = from && to ? `${from} → ${to}` : from || to || t('reminder_routeFallback');

  const params = { name, time, route };
  if (role === 'customer') {
    return kind === 'dayBefore'
      ? { title: t('reminder_customer_dayBefore_title'), body: t('reminder_customer_dayBefore_body', params) }
      : { title: t('reminder_customer_dayOf_title'), body: t('reminder_customer_dayOf_body', params) };
  }
  return kind === 'dayBefore'
    ? { title: t('reminder_driver_dayBefore_title'), body: t('reminder_driver_dayBefore_body', params) }
    : { title: t('reminder_driver_dayOf_title'), body: t('reminder_driver_dayOf_body', params) };
}

// ─── Storage + scheduling ───────────────────────────────────────────────────

export interface ReminderRecord {
  signature: string;
  dayBeforeNotificationId?: string;
  dayOfNotificationId?: string;
}

export type ReminderMap = Record<string, ReminderRecord>;

export const reminderStorageKey = (uid: string) => `@spare_driver_reminders_${uid}`;

async function loadMap(uid: string): Promise<ReminderMap> {
  try {
    const raw = await AsyncStorage.getItem(reminderStorageKey(uid));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function saveMap(uid: string, map: ReminderMap): Promise<void> {
  try {
    if (Object.keys(map).length === 0) await AsyncStorage.removeItem(reminderStorageKey(uid));
    else await AsyncStorage.setItem(reminderStorageKey(uid), JSON.stringify(map));
  } catch (e) {
    console.warn('[TripReminders] save failed', e);
  }
}

async function cancelRecord(record?: ReminderRecord): Promise<void> {
  if (!record) return;
  const ids = [record.dayBeforeNotificationId, record.dayOfNotificationId].filter(Boolean) as string[];
  await Promise.all(
    ids.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)),
  );
}

async function scheduleAt(
  date: Date,
  content: { title: string; body: string },
  bookingId: string,
  role: NotificationRole,
  kind: 'dayBefore' | 'dayOf',
): Promise<string | undefined> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        data: { bookingId, role, type: `trip_reminder_${kind}` },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: NOTIFICATION_CHANNELS.tripReminders,
      },
    });
  } catch (e) {
    console.warn('[TripReminders] schedule failed', e);
    return undefined;
  }
}

// Serialise work per uid so overlapping snapshot callbacks can't double-schedule.
const queues = new Map<string, Promise<unknown>>();
function enqueue<T>(uid: string, job: () => Promise<T>): Promise<T> {
  const prev = queues.get(uid) || Promise.resolve();
  const next = prev.catch(() => undefined).then(job);
  queues.set(uid, next);
  next.finally(() => {
    if (queues.get(uid) === next) queues.delete(uid);
  }).catch(() => undefined);
  return next;
}

/**
 * Brings scheduled reminders in line with the user's current bookings.
 * `bookings` must be the complete list for the user: any previously scheduled
 * booking that is missing or no longer eligible gets its reminders cancelled.
 */
export function syncUserTripReminders(
  uid: string,
  role: NotificationRole,
  bookings: ReminderSourceBooking[],
  translate: ReminderTranslateFn,
  now: Date = new Date(),
): Promise<ReminderMap> {
  return enqueue(uid, async () => {
    if (!uid) return {};
    await ensureNotificationChannels();
    const previous = await loadMap(uid);
    const next: ReminderMap = {};

    for (const booking of bookings || []) {
      if (!booking?.id) continue;
      const triggers = computeReminderTriggers(toReminderInput(booking), now);
      if (!triggers.dayBeforeAt && !triggers.dayOfAt) continue;

      const dayBeforeContent = triggers.dayBeforeAt
        ? buildReminderContent(booking, role, 'dayBefore', translate)
        : null;
      const dayOfContent = triggers.dayOfAt ? buildReminderContent(booking, role, 'dayOf', translate) : null;

      const signature = JSON.stringify([
        role,
        triggers.dayBeforeAt?.getTime() ?? null,
        triggers.dayOfAt?.getTime() ?? null,
        dayBeforeContent,
        dayOfContent,
      ]);

      const existing = previous[booking.id];
      if (existing && existing.signature === signature) {
        next[booking.id] = existing;
        continue;
      }

      await cancelRecord(existing);
      const record: ReminderRecord = { signature };
      if (triggers.dayBeforeAt && dayBeforeContent) {
        record.dayBeforeNotificationId = await scheduleAt(
          triggers.dayBeforeAt, dayBeforeContent, booking.id, role, 'dayBefore',
        );
      }
      if (triggers.dayOfAt && dayOfContent) {
        record.dayOfNotificationId = await scheduleAt(triggers.dayOfAt, dayOfContent, booking.id, role, 'dayOf');
      }
      next[booking.id] = record;
    }

    // Cancel reminders for bookings that are gone or no longer eligible.
    for (const [bookingId, record] of Object.entries(previous)) {
      if (!next[bookingId]) await cancelRecord(record);
    }

    await saveMap(uid, next);
    return next;
  });
}

/** Cancels every reminder scheduled for this user (called on logout). */
export function cancelAllUserTripReminders(uid?: string | null): Promise<void> {
  if (!uid) return Promise.resolve();
  return enqueue(uid, async () => {
    const map = await loadMap(uid);
    for (const record of Object.values(map)) await cancelRecord(record);
    try {
      await AsyncStorage.removeItem(reminderStorageKey(uid));
    } catch {
      // ignore
    }
  });
}
