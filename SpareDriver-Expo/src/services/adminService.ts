import { getFirestore, collection, doc, getDoc, getDocs, updateDoc, query, where, writeBatch } from '@react-native-firebase/firestore';
import { UserSummary, Report, AdminStats } from '../types';

export const AdminService = {
  getUsers: async (): Promise<UserSummary[]> => {
    try {
      const db = getFirestore();
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as UserSummary));
    } catch (e) {
      console.error("Error getting users:", e);
      return [];
    }
  },

  getUserById: async (uid: string): Promise<UserSummary | null> => {
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) return { id: snap.id, ...snap.data() } as UserSummary;
      return null;
    } catch (e) {
      console.error("Error getting user by id:", e);
      return null;
    }
  },

  getPendingVerifications: async (): Promise<any[]> => {
    try {
      const db = getFirestore();
      // For V1, getting drivers where verificationStatus == 'pending'
      const q = query(collection(db, 'users'), where('role', '==', 'driver'), where('verificationStatus', '==', 'pending'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error("Error getting verifications:", e);
      return [];
    }
  },

  updateVerificationStatus: async (uid: string, status: 'verified' | 'rejected' | 'suspended'): Promise<void> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'users', uid), { verificationStatus: status });
      
      // Notify the driver
      import('./notificationService').then(({ NotificationService }) => {
        NotificationService.createNotification({
          recipientUid: uid,
          type: 'verification',
          title: 'Verification Update',
          message: `Your profile verification status is now ${status}.`,
          titleKey: 'notif_verification_title',
          messageKey: 'notif_verification_body',
          params: { status },
        });
      });
    } catch (e) {
      console.error("Error updating verification:", e);
      throw e;
    }
  },

  getReports: async (): Promise<Report[]> => {
    try {
      const db = getFirestore();
      const snap = await getDocs(collection(db, 'reports'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Report));
    } catch (e) {
      console.error("Error getting reports:", e);
      return [];
    }
  },

  getReportById: async (reportId: string): Promise<Report | null> => {
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'reports', reportId));
      if (snap.exists()) return { id: snap.id, ...snap.data() } as Report;
      return null;
    } catch (e) {
      console.error("Error getting report by id:", e);
      return null;
    }
  },

  updateReportStatus: async (reportId: string, status: Report['status']): Promise<void> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'reports', reportId), { status });
    } catch (e) {
      console.error("Error updating report status:", e);
      throw e;
    }
  },

  getStatistics: async (): Promise<AdminStats> => {
    try {
      const db = getFirestore();
      
      const usersSnap = await getDocs(collection(db, 'users'));
      const users = usersSnap.docs.map(d => d.data() as UserSummary);
      const totalUsers = users.length;
      const customers = users.filter(u => u.role === 'customer').length;
      const drivers = users.filter(u => u.role === 'driver').length;
      const pendingVerifications = users.filter(u => u.verificationStatus === 'pending').length;

      const bookingsSnap = await getDocs(collection(db, 'bookings'));
      const bookings = bookingsSnap.docs.map(d => d.data());
      const activeBookings = bookings.filter(b => b.status === 'accepted' || b.status === 'in_progress').length;
      const completedBookings = bookings.filter(b => b.status === 'completed').length;

      const reportsSnap = await getDocs(collection(db, 'reports'));
      const reports = reportsSnap.docs.map(d => d.data());
      const openReports = reports.filter(r => r.status === 'open').length;

      return {
        totalUsers,
        customers,
        drivers,
        pendingVerifications,
        activeBookings,
        completedBookings,
        openReports
      };
    } catch (e) {
      console.error("Error getting stats:", e);
      return {
        totalUsers: 0, customers: 0, drivers: 0,
        pendingVerifications: 0, activeBookings: 0, completedBookings: 0, openReports: 0
      };
    }
  }
};
