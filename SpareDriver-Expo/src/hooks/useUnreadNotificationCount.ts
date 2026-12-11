import { useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { NotificationService } from '../services/notificationService';

/**
 * Shared, ref-counted unread-notification count.
 *
 * Every mounted bell reads from ONE Firestore listener per signed-in uid.
 * The listener is created by the first subscriber, torn down when the last
 * subscriber unmounts, and re-pointed when the auth user changes, so no
 * duplicate or leaked snapshot listeners survive navigation or sign-out.
 */
type Listener = (count: number) => void;

const listeners = new Set<Listener>();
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
  unsubscribeSnapshot = NotificationService.subscribeToUnreadCount(uid, emit);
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
    if (listeners.size === 1) start();
    setCount(currentCount);
    return () => {
      listeners.delete(setCount);
      if (listeners.size === 0) stop();
    };
  }, []);

  return count;
};
