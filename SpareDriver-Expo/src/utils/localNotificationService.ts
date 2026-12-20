/**
 * Local (on-device) notification layer for Spare Driver.
 *
 * - Shows native Android heads-up banners for new in-app notifications
 *   (bookings, chat, payments, safety) while the app is running.
 * - Owns the three Android notification channels. All are Importance MAX so
 *   Android renders them as heads-up pop-ups with sound + vibration.
 * - Never throws: every entry point degrades silently so notification
 *   problems can never block login or crash a screen.
 */
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const NOTIFICATION_CHANNELS = {
  tripUpdates: 'trip-updates',
  tripReminders: 'trip-reminders',
  safetyAlerts: 'safety-alerts',
} as const;

export type NotificationChannelId =
  (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

export type NotificationRole = 'customer' | 'driver';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

const PRESENTED_STORAGE_KEY = '@spare_driver_presented_notifications';
const PRESENTED_CAP = 200;

const EMOJI_RE = /(?:[←-⇿⌀-➿⬀-⯿\u{1F000}-\u{1FAFF}]|️|‍)/gu;

export const stripEmojis = (s?: string | null): string =>
  (s || '').replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();

// ─── Handler + channels ─────────────────────────────────────────────────────

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerConfigured = true;
  } catch (e) {
    console.warn('[LocalNotifications] setNotificationHandler failed', e);
  }
}

let channelsPromise: Promise<void> | null = null;

export function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!channelsPromise) {
    const common = {
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
      showBadge: true,
    };
    channelsPromise = Promise.all([
      Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.tripUpdates, {
        ...common,
        name: 'Trip Updates & Messages',
        description: 'Booking requests, confirmations, payments and chat messages.',
      }),
      Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.tripReminders, {
        ...common,
        name: 'Trip Reminders',
        description: 'Day-before and day-of reminders for your confirmed trips.',
      }),
      Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.safetyAlerts, {
        ...common,
        name: 'Safety & SOS Alerts',
        description: 'Urgent trip safety and SOS alerts.',
        bypassDnd: true,
      }),
    ])
      .then(() => undefined)
      .catch(e => {
        channelsPromise = null; // allow a later retry
        console.warn('[LocalNotifications] channel setup failed', e);
      });
  }
  return channelsPromise;
}

/** Sets the foreground handler and creates channels. Safe to call repeatedly. */
export async function initializeLocalNotifications(): Promise<void> {
  configureNotificationHandler();
  await ensureNotificationChannels();
}

// ─── Permissions ────────────────────────────────────────────────────────────

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  try {
    const res = await Notifications.getPermissionsAsync();
    if (res.granted || res.status === 'granted') return 'granted';
    if (res.status === 'denied' && !res.canAskAgain) return 'denied';
    return res.status === 'denied' ? 'denied' : 'undetermined';
  } catch {
    return 'undetermined';
  }
}

/**
 * Requests POST_NOTIFICATIONS (Android 13+) if it has not been decided yet.
 * Resolves `true` when notifications may be shown. Never throws.
 */
export async function ensureNotificationPermissions(): Promise<boolean> {
  try {
    // Channels must exist before the Android 13 prompt can be shown.
    await ensureNotificationChannels();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.status === 'granted') return true;
    if (current.canAskAgain === false) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return !!(requested.granted || requested.status === 'granted');
  } catch (e) {
    console.warn('[LocalNotifications] permission check failed', e);
    return false;
  }
}

// ─── Heads-up presentation with de-duplication ──────────────────────────────

const presentedIds = new Set<string>();
let presentedOrder: string[] = [];
let presentedLoaded: Promise<void> | null = null;

function loadPresented(): Promise<void> {
  if (!presentedLoaded) {
    presentedLoaded = AsyncStorage.getItem(PRESENTED_STORAGE_KEY)
      .then(raw => {
        const list = raw ? (JSON.parse(raw) as unknown) : [];
        if (Array.isArray(list)) {
          list.forEach(id => {
            if (typeof id === 'string' && !presentedIds.has(id)) {
              presentedIds.add(id);
              presentedOrder.push(id);
            }
          });
        }
      })
      .catch(() => undefined);
  }
  return presentedLoaded;
}

function rememberPresented(ids: string[], persist: boolean): void {
  let changed = false;
  ids.forEach(id => {
    if (!id || presentedIds.has(id)) return;
    presentedIds.add(id);
    presentedOrder.push(id);
    changed = true;
  });
  if (presentedOrder.length > PRESENTED_CAP) {
    const dropped = presentedOrder.slice(0, presentedOrder.length - PRESENTED_CAP);
    presentedOrder = presentedOrder.slice(-PRESENTED_CAP);
    dropped.forEach(id => presentedIds.delete(id));
  }
  if (changed && persist) {
    AsyncStorage.setItem(PRESENTED_STORAGE_KEY, JSON.stringify(presentedOrder)).catch(
      () => undefined,
    );
  }
}

/**
 * Marks notifications as already seen without showing a banner (used for the
 * initial Firestore snapshot, so opening the app never replays old alerts).
 */
export function markNotificationsSeen(ids: string[]): void {
  rememberPresented(ids, false);
}

export function isSafetyNotificationType(type?: string | null): boolean {
  return !!type && /(sos|safety|emergency|panic)/i.test(type);
}

export interface HeadsUpNotificationInput {
  /** Firestore notification id: used for de-duplication. */
  id: string;
  type?: string;
  title: string;
  body: string;
  bookingId?: string | null;
  role?: NotificationRole | null;
}

/** Shows an immediate heads-up banner. Returns the local notification id or null. */
export async function presentHeadsUpNotification(
  notification: HeadsUpNotificationInput,
): Promise<string | null> {
  try {
    if (!notification?.id) return null;
    await loadPresented();
    if (presentedIds.has(notification.id)) return null;
    // Reserve the id before the async schedule call so concurrent callers can't double-post.
    rememberPresented([notification.id], true);

    const title = stripEmojis(notification.title) || 'Spare Driver';
    const body = stripEmojis(notification.body);
    const channelId = isSafetyNotificationType(notification.type)
      ? NOTIFICATION_CHANNELS.safetyAlerts
      : NOTIFICATION_CHANNELS.tripUpdates;

    configureNotificationHandler();
    await ensureNotificationChannels();

    const data: Record<string, string> = {
      notificationId: notification.id,
      type: notification.type || 'general',
    };
    if (notification.bookingId) data.bookingId = notification.bookingId;
    if (notification.role) data.role = notification.role;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: Platform.OS === 'android' ? { channelId } : null,
    });
  } catch (e) {
    console.warn('[LocalNotifications] present failed', e);
    return null;
  }
}

/** Test helper: clears in-memory de-duplication state. */
export function __resetLocalNotificationStateForTests(): void {
  presentedIds.clear();
  presentedOrder = [];
  presentedLoaded = null;
  channelsPromise = null;
  handlerConfigured = false;
}
