import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';

import { navigationRef } from '../navigation/navigationRef';
import { subscribeToNewUnreadNotifications } from './useUnreadNotificationCount';
import { BookingService } from '../services/bookingService';
import {
  NotificationRole,
  ensureNotificationPermissions,
  initializeLocalNotifications,
  markNotificationsSeen,
  presentHeadsUpNotification,
} from '../utils/localNotificationService';
import { ReminderSourceBooking, ReminderTranslateFn, syncUserTripReminders } from '../utils/tripReminderScheduler';
import { formatNotification } from '../utils/notificationLocalization';

type TapData = { bookingId?: string; role?: string } | undefined;

/**
 * Routes a notification tap to the booking (or the notifications inbox) for the given role.
 * Travel companies book as customers but have their own root navigator.
 */
export function navigateForNotificationTap(
  role: NotificationRole,
  data: TapData,
  root: string = role === 'driver' ? 'DriverApp' : 'CustomerApp',
): boolean {
  if (!navigationRef.isReady()) return false;
  const bookingId = typeof data?.bookingId === 'string' && data.bookingId ? data.bookingId : undefined;
  if (bookingId) {
    navigationRef.navigate(root, {
      screen: role === 'driver' ? 'DriverBookingDetails' : 'BookingDetails',
      params: { bookingId },
    });
  } else {
    navigationRef.navigate(root, { screen: role === 'driver' ? 'DriverNotifications' : 'Notifications' });
  }
  return true;
}

/**
 * Wires native notifications for a signed-in customer or driver:
 * heads-up pop-ups for new in-app notifications, day-before/day-of trip reminders
 * kept in sync with bookings, and tap-to-open navigation (including cold start).
 */
export function useNativeNotifications(
  uid: string | null | undefined,
  role: string | null | undefined,
  t: ReminderTranslateFn,
): void {
  const tRef = useRef(t);
  tRef.current = t;
  const bookingsRef = useRef<ReminderSourceBooking[] | null>(null);

  const isCompany = role === 'travel_company';
  const activeRole: NotificationRole | null =
    role === 'customer' || role === 'driver' ? role : isCompany ? 'customer' : null;
  const root = isCompany ? 'TravelCompanyApp' : undefined;

  useEffect(() => {
    if (!uid || !activeRole) return;
    let cancelled = false;
    bookingsRef.current = null;

    initializeLocalNotifications()
      .then(() => ensureNotificationPermissions())
      .catch(() => {});

    const unsubNotifs = subscribeToNewUnreadNotifications((added, isInitial) => {
      if (isInitial) {
        markNotificationsSeen(added.map(n => n.id));
        return;
      }
      added.forEach(n => {
        const { title, message } = formatNotification(n, tRef.current as any);
        presentHeadsUpNotification({
          id: n.id,
          type: n.type,
          title,
          body: message,
          bookingId: n.bookingId || n.relatedBookingId,
          role: activeRole,
        }).catch(() => {});
      });
    });

    const unsubBookings = BookingService.subscribeToUserBookings(uid, activeRole, bookings => {
      bookingsRef.current = bookings as ReminderSourceBooking[];
      syncUserTripReminders(uid, activeRole, bookingsRef.current, tRef.current).catch(() => {});
    });

    // Taps while the app is running or backgrounded.
    let tapTimer: ReturnType<typeof setTimeout> | undefined;
    const responseSub = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response?.notification?.request?.content?.data as TapData;
      if (!navigateForNotificationTap(activeRole, data, root)) {
        if (tapTimer) clearTimeout(tapTimer);
        tapTimer = setTimeout(() => navigateForNotificationTap(activeRole, data, root), 600);
      }
    });

    // Cold start: the tap that launched the app.
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    Notifications.getLastNotificationResponseAsync()
      .then(response => {
        if (cancelled || !response) return;
        const data = response.notification?.request?.content?.data as TapData;
        let attempts = 0;
        const tryNavigate = () => {
          if (cancelled) return;
          if (navigateForNotificationTap(activeRole, data, root)) {
            try { Notifications.clearLastNotificationResponse?.(); } catch {}
            return;
          }
          if (++attempts < 20) retryTimer = setTimeout(tryNavigate, 250);
        };
        tryNavigate();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (tapTimer) clearTimeout(tapTimer);
      unsubNotifs();
      unsubBookings();
      responseSub.remove();
    };
  }, [uid, activeRole, root]);

  // Language changed: rebuild reminder copy (signature changes trigger reschedule).
  useEffect(() => {
    if (!uid || !activeRole || !bookingsRef.current) return;
    syncUserTripReminders(uid, activeRole, bookingsRef.current, t).catch(() => {});
  }, [t, uid, activeRole]);
}
