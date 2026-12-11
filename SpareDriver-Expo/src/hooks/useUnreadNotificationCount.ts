import { useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { NotificationService } from '../services/notificationService';
import type { Notification } from '../types';

/**
 * Shared, ref-counted unread-notification count.
 *
 * Every mounted bell reads from ONE Firestore listener per signed-in uid.
 * The listener is created by the first subscriber, torn down when the last
 * subscriber unmounts, and re-pointed when the auth user changes, so no
 * duplicate or leaked snapshot listeners survive navigation or sign-out.
 */
type Listener = (count: number) => void;
export type NewUnreadListener = (added: Notification[], isInitial: boolean) => void;

const listeners = new Set<Listener>();
const newUnreadListeners = new Set<NewUnreadListener>();
const refCount = () => listeners.size + newUnreadListeners.size;
let currentCount = 0;
let currentUid: string | null = null;
let unsubscribeSnapshot: (() => void) | null = null;
let unsubscribeAuth: (() => void) | null = null;

const emit = (count: number) => {
  currentCount = count;
  listeners.forEach((l) => l(count));
};

const attachForUid = (uid: string | null) => {
  if (uid === currentUid && unsubscribeSnapshot) return;
  unsubscribeSnapshot?.();
  unsubscribeSnapshot = null;
  currentUid = uid;
  if (!uid) {
    emit(0);
    return;
  }
  unsubscribeSnapshot = NotificationService.subscribeToUnreadCount(uid, emit, (added, isInitial) => {
    newUnreadListeners.forEach((l) => {
      try {
        l(added, isInitial);
      } catch (e) {
        console.warn('[UnreadNotifications] listener failed', e);
      }
    });
  });
};

const start = () => {
  attachForUid(getAuth().currentUser?.uid ?? null);
  unsubscribeAuth = onAuthStateChanged(getAuth(), (user) => attachForUid(user?.uid ?? null));
};

const stop = () => {
  unsubscribeAuth?.();
  unsubscribeAuth = null;
  unsubscribeSnapshot?.();
  unsubscribeSnapshot = null;
  currentUid = null;
  currentCount = 0;
};

export const useUnreadNotificationCount = (): number => {
  const [count, setCount] = useState(currentCount);

  useEffect(() => {
    listeners.add(setCount);
    if (refCount() === 1) start();
    setCount(currentCount);
    return () => {
      listeners.delete(setCount);
      if (refCount() === 0) stop();
    };
  }, []);

  return count;
};

/**
 * Joins the same shared unread listener (no extra Firestore listener) and
 * receives the notification docs newly added to the unread set. The first
 * snapshot after each (re)attach is flagged `isInitial`.
 */
export const subscribeToNewUnreadNotifications = (cb: NewUnreadListener): (() => void) => {
  newUnreadListeners.add(cb);
  if (refCount() === 1) start();
  return () => {
    newUnreadListeners.delete(cb);
    if (refCount() === 0) stop();
  };
};
