import { getFirestore, collection, doc, setDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

export const ReportService = {
  submitReport: async (data: { reportedUserId: string, category: string, description: string }): Promise<void> => {
    try {
      const db = getFirestore();
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      
      const reportRef = doc(collection(db, 'reports'));
      await setDoc(reportRef, {
        id: reportRef.id,
        reporterUid: uid || 'anonymous',
        reportedUserId: data.reportedUserId,
        category: data.category,
        description: data.description,
        status: 'open',
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Error submitting report:", e);
    }
  }
};
