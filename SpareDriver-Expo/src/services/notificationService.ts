import { getFirestore, collection, doc, setDoc, query, where, getDocs, updateDoc, writeBatch, orderBy } from '@react-native-firebase/firestore';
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

  getUserNotifications: async (uid: string): Promise<Notification[]> => {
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
      return [];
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
