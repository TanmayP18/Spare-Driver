import { getFirestore, collection, doc, setDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

export const ReportService = {
  submitReport: async (data: {
    reportedUserId: string;
    category: string;
    description: string;
    bookingId?: string;
    safetyEscalation?: boolean;
    penaltyFrozenPendingAdminReview?: boolean;
  }): Promise<void> => {
    try {
      const db = getFirestore();
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      
      const reportRef = doc(collection(db, 'reports'));
      const payload: Record<string, any> = {
        id: reportRef.id,
        reporterUid: uid || 'anonymous',
        reportedUserId: data.reportedUserId,
        category: data.category,
        description: data.description,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      if (data.bookingId) payload.bookingId = data.bookingId;
      if (data.safetyEscalation !== undefined) payload.safetyEscalation = data.safetyEscalation;
      if (data.penaltyFrozenPendingAdminReview !== undefined) {
        payload.penaltyFrozenPendingAdminReview = data.penaltyFrozenPendingAdminReview;
      }

      await setDoc(reportRef, payload);
    } catch (e) {
      console.error("Error submitting report:", e);
      // Callers must know: a safety report that was not saved may never be shown as sent.
      throw e;
    }
  }
};
