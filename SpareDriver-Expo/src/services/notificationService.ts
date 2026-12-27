import { getFirestore, collection, doc, setDoc, query, where, getDocs, updateDoc, writeBatch, orderBy, onSnapshot } from '@react-native-firebase/firestore';
import { Notification } from '../types';

export const NotificationService = {
  createNotification: async (data: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<void> => {
    try {
      const db = getFirestore();
      const notifRef = doc(collection(db, 'notifications'));
      
      const bookingRefId = data.bookingId || data.relatedBookingId;
      const newNotif: Notification = {
        ...data,
        ...(bookingRefId ? { bookingId: bookingRefId, relatedBookingId: bookingRefId } : {}),
        id: notifRef.id,
        read: false,
        createdAt: new Date().toISOString()
      };
      
      await setDoc(notifRef, newNotif);
    } catch (e) {
      console.error("Error creating notification:", e);
    }
  },

  /** `throwOnError` lets a screen tell a failed read apart from an empty list. */
  getUserNotifications: async (uid: string, options?: { throwOnError?: boolean }): Promise<Notification[]> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'notifications'),
        where('recipientUid', '==', uid)
      );
      
      const snap = await getDocs(q);
      const notifications = snap.docs.map(d => d.data() as Notification);
      // Sort client-side if no index on createdAt is available yet
      return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.error("Error getting user notifications:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  /**
   * Realtime unread-count listener. Returns the unsubscribe function.
   * Equality-only filters, so no composite index is required.
   */
  /**
   * One listener for the unread set. `onAdded` (optional) receives the docs
   * that entered the unread set in each snapshot; `isInitial` is true for the
   * first snapshot so callers can treat pre-existing items as already seen.
   */
  subscribeToUnreadCount: (
    uid: string,
    onCount: (count: number) => void,
    onAdded?: (added: Notification[], isInitial: boolean) => void
  ): (() => void) => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'notifications'),
        where('recipientUid', '==', uid),
        where('read', '==', false)
      );
      let isInitial = true;
      return onSnapshot(
        q,
        (snap) => {
          onCount(snap ? snap.size : 0);
          if (onAdded && snap) {
            try {
              const added = snap
                .docChanges()
                .filter((c: any) => c.type === 'added')
                .map((c: any) => ({ ...(c.doc.data() as Notification), id: c.doc.id }));
              onAdded(added, isInitial);
            } catch (err) {
              console.warn('Error reading notification changes:', err);
            }
          }
          isInitial = false;
        },
        (e) => {
          console.error("Error listening to unread notifications:", e);
          onCount(0);
        }
      );
    } catch (e) {
      console.error("Error subscribing to unread notifications:", e);
      onCount(0);
      return () => {};
    }
  },

  markAsRead: async (notificationId: string): Promise<void> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch (e) {
      console.error("Error marking notification read:", e);
    }
  },

  markAllAsRead: async (uid: string): Promise<void> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'notifications'),
        where('recipientUid', '==', uid),
        where('read', '==', false)
      );
      
      const snap = await getDocs(q);
      if (snap.empty) return;
      
      const batch = writeBatch(db);
      snap.docs.forEach(d => {
        batch.update(d.ref, { read: true });
      });
      
      await batch.commit();
    } catch (e) {
      console.error("Error marking all notifications read:", e);
    }
  }
};
