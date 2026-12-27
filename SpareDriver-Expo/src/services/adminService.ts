import { getFirestore, collection, doc, getDoc, getDocs, updateDoc, query, where } from '@react-native-firebase/firestore';
import { Booking, UserSummary, Report, AdminStats, DriverVerificationDocument } from '../types';
import { NotificationService } from './notificationService';
import { getLiveDriverRatings } from './driverRatingService';
import { isActiveBooking } from '../utils/bookingLifecycleUtils';
import { CONFIRMATION_DEPOSIT, DRIVER_DEPOSIT_ADVANCE } from '../utils/pricingUtils';
import { formatIsoToDisplay } from '../utils/scheduleUtils';

export interface UserLiveActivity {
  avgRating: number;
  reviewCount: number;
  /** Null when trips could not be read and no count is stored, so an unknown is never shown as 0. */
  completedTrips: number | null;
}

/** A booking with the driver's name resolved for the Admin list. */
export type AdminBookingRow = Booking & { driverName?: string };

/** Display names by uid. Reports and bookings store ids only, so Admin screens look the names up. */
async function getUserNames(): Promise<Map<string, string>> {
  try {
    const snap = await getDocs(collection(getFirestore(), 'users'));
    return new Map(snap.docs.map((d) => [d.id, String(d.data().name || d.data().email || '')]));
  } catch (e) {
    console.warn('User names not loaded for Admin list:', e);
    return new Map();
  }
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function withReportDisplayFields(report: Report, names: Map<string, string>): Report {
  const filedAt = Date.parse(String(report.createdAt ?? ''));
  return {
    ...report,
    reporterName: report.reporterName || names.get(report.reporterUid || report.reporterId) || '-',
    reportedUserName: report.reportedUserName || names.get(report.reportedUserId) || '-',
    date:
      report.date ||
      (Number.isNaN(filedAt) ? '-' : formatIsoToDisplay(new Date(filedAt + IST_OFFSET_MS).toISOString().slice(0, 10))),
  };
}

interface ReadOptions {
  /** Rethrow a failed read, so a screen never shows it as an empty list or a missing record. */
  throwOnError?: boolean;
}

export const AdminService = {
  getUsers: async (options?: ReadOptions): Promise<UserSummary[]> => {
    try {
      const db = getFirestore();
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as UserSummary));
    } catch (e) {
      console.error("Error getting users:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getUserById: async (uid: string, options?: ReadOptions): Promise<UserSummary | null> => {
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) return { id: snap.id, ...snap.data() } as UserSummary;
      return null;
    } catch (e) {
      console.error("Error getting user by id:", e);
      if (options?.throwOnError) throw e;
      return null;
    }
  },

  /**
   * Rating and trip count computed from live `reviews` and `bookings`, through the same rating
   * pipeline as the customer and driver screens. Seeded trip history on the user doc is a lower
   * bound for the trip count, and the fallback when bookings cannot be read.
   */
  getUserLiveActivity: async (user: UserSummary & { reviewCount?: number }): Promise<UserLiveActivity> => {
    const isDriver = user.role === 'driver';
    const [ratings, liveTrips] = await Promise.all([
      isDriver ? getLiveDriverRatings([user]) : undefined,
      getDocs(
        query(collection(getFirestore(), 'bookings'), where(isDriver ? 'driverId' : 'customerId', '==', user.id))
      )
        .then((snap) => snap.docs.filter((d: any) => d.data().status === 'completed').length)
        .catch((e) => {
          console.warn('Live trip count unavailable, using stored count:', e);
          return null;
        }),
    ]);
    const rating = ratings?.get(user.id);
    return {
      avgRating: rating?.averageRating ?? 0,
      reviewCount: rating?.uniqueReviewCount ?? 0,
      completedTrips: liveTrips === null ? Number(user.completedTrips) || null : Math.max(Number(user.completedTrips) || 0, liveTrips),
    };
  },

  updateUserStatus: async (uid: string, status: 'active' | 'suspended'): Promise<void> => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'users', uid), { status });
    } catch (e) {
      console.error("Error updating user status:", e);
      throw e;
    }
  },

  getPendingVerifications: async (options?: ReadOptions): Promise<any[]> => {
    try {
      const db = getFirestore();
      // For V1, getting drivers where verificationStatus == 'pending'
      const q = query(collection(db, 'users'), where('role', '==', 'driver'), where('verificationStatus', '==', 'pending'));
      const snap = await getDocs(q);
      // Oldest request first. A record without a date has waited longest.
      return snap.docs
        .map(d => ({ id: d.id, ...d.data() }) as any)
        .sort((a, b) => String(a.verificationSubmittedAt ?? '').localeCompare(String(b.verificationSubmittedAt ?? '')));
    } catch (e) {
      console.error("Error getting verifications:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getDriverVerificationDocuments: async (uid: string, options?: ReadOptions): Promise<DriverVerificationDocument[]> => {
    try {
      const db = getFirestore();
      const snap = await getDocs(collection(db, 'driverVerifications', uid, 'documents'));
      return snap.docs.map((d: any) => ({
        id: d.id,
        driverId: uid,
        documentType: (d.data().type || d.id) as any,
        type: d.data().type || d.id,
        storagePath: d.data().storagePath,
        fileUrl: d.data().fileUrl || d.data().downloadUrl,
        downloadUrl: d.data().downloadUrl || d.data().fileUrl,
        status: d.data().status || 'pending',
        submittedAt: d.data().submittedAt || new Date().toISOString(),
        verifiedAt: d.data().verifiedAt,
        rejectionReason: d.data().rejectionReason,
        contentType: d.data().contentType,
        sizeBytes: d.data().sizeBytes,
        governmentIdType: d.data().governmentIdType,
      }));
    } catch (e) {
      console.warn("Error getting driver verification documents:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  updateVerificationStatus: async (uid: string, status: 'verified' | 'rejected' | 'suspended', rejectionReason?: string): Promise<void> => {
    try {
      let finalReason = rejectionReason?.trim();
      if ((status === 'rejected' || status === 'suspended') && (!finalReason || finalReason.length < 5)) {
        if (status === 'suspended' && !finalReason) {
          finalReason = 'Account suspended by platform administrator.';
        } else {
          throw new Error('A rejection or suspension reason of at least 5 characters is required.');
        }
      }

      const db = getFirestore();
      const nowIso = new Date().toISOString();
      const updateData: Record<string, any> = {
        verificationStatus: status,
        verificationReviewedAt: nowIso,
      };
      if (finalReason) {
        updateData.rejectionReason = finalReason;
        updateData.verificationRejectionReason = finalReason;
      }
      if (status === 'verified') {
        updateData.verifiedAt = nowIso;
        updateData.rejectionReason = null;
        updateData.verificationRejectionReason = null;
      }
      await updateDoc(doc(db, 'users', uid), updateData);
      
      // Notify the driver
      await NotificationService.createNotification({
        recipientUid: uid,
        type: 'verification',
        title: 'Verification Update',
        message: status === 'verified'
          ? 'Congratulations! Your driver verification has been approved.'
          : `Your driver verification status was updated to ${status}.${finalReason ? ` Reason: ${finalReason}` : ''}`,
        titleKey: 'notif_verification_title',
        messageKey: 'notif_verification_body',
        params: { status, reason: finalReason || '' },
      });
    } catch (e) {
      console.error("Error updating verification:", e);
      throw e;
    }
  },

  getReports: async (options?: ReadOptions): Promise<Report[]> => {
    try {
      const db = getFirestore();
      const [snap, names] = await Promise.all([getDocs(collection(db, 'reports')), getUserNames()]);
      return snap.docs.map(d => withReportDisplayFields({ id: d.id, ...d.data() } as Report, names));
    } catch (e) {
      console.error("Error getting reports:", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getReportById: async (reportId: string, options?: ReadOptions): Promise<Report | null> => {
    try {
      const db = getFirestore();
      const snap = await getDoc(doc(db, 'reports', reportId));
      if (snap.exists()) {
        return withReportDisplayFields({ id: snap.id, ...snap.data() } as Report, await getUserNames());
      }
      return null;
    } catch (e) {
      console.error("Error getting report by id:", e);
      if (options?.throwOnError) throw e;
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

  /**
   * Resolves a disputed mid-trip escrow (held_under_dispute) by either refunding the
   * full deposit to the customer or releasing the driver advance to the driver alongside resolving the report.
   */
  resolveDisputeEscrow: async (params: {
    reportId: string;
    bookingId: string;
    resolution: 'refunded_to_customer' | 'released_to_driver';
    depositAmount?: number;
    driverSettlementAmount?: number;
  }): Promise<void> => {
    const db = getFirestore();
    const nowIso = new Date().toISOString();
    const deposit = params.depositAmount ?? CONFIRMATION_DEPOSIT;
    const settlement = params.driverSettlementAmount ?? DRIVER_DEPOSIT_ADVANCE;

    await updateDoc(doc(db, 'bookings', params.bookingId), {
      escrowStatus: params.resolution,
      refundAmount: params.resolution === 'refunded_to_customer' ? deposit : 0,
      driverCompensationAmount: params.resolution === 'released_to_driver' ? settlement : 0,
      updatedAt: nowIso,
    });

    await updateDoc(doc(db, 'reports', params.reportId), {
      status: 'resolved',
      escrowResolution: params.resolution,
      resolvedAt: nowIso,
    });
  },

  /** Every booking, newest first. Read-only; throws when it cannot be loaded. */
  getAllBookings: async (): Promise<AdminBookingRow[]> => {
    const [snap, names] = await Promise.all([getDocs(collection(getFirestore(), 'bookings')), getUserNames()]);
    return snap.docs
      .map((d) => {
        const b = { ...d.data(), id: d.id } as Booking;
        return {
          ...b,
          customerName: b.customerName || names.get(b.customerId),
          driverName: names.get(b.driverId),
        } as AdminBookingRow;
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  },

  getStatistics: async (): Promise<AdminStats> => {
    try {
      const db = getFirestore();
      
      const usersSnap = await getDocs(collection(db, 'users'));
      const users = usersSnap.docs.map(d => d.data() as UserSummary);
      const totalUsers = users.length;
      const customers = users.filter(u => u.role === 'customer').length;
      const drivers = users.filter(u => u.role === 'driver').length;
      const pendingVerifications = users.filter(u => u.role === 'driver' && u.verificationStatus === 'pending').length;

      const bookingsSnap = await getDocs(collection(db, 'bookings'));
      const bookings = bookingsSnap.docs.map(d => d.data());
      // Same rule as the Admin bookings list, so expired trips are not counted as active.
      const activeBookings = bookings.filter(b => isActiveBooking(b)).length;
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
        pendingVerifications: 0, activeBookings: 0, completedBookings: 0, openReports: 0,
        loadFailed: true,
      };
    }
  }
};
