import { getAuth } from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  setDoc,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';
import { CustomerVerificationDoc, OwnerDocType, formatIndianRegistrationNumber } from '../utils/customerTrustUtils';
import { NotificationService } from './notificationService';

export const MIN_REJECTION_REASON_LENGTH = 5;
/** Each doc carries a photo of up to 100 KB, so the queue loads in small pages. */
const REVIEW_PAGE_SIZE = 10;

const verificationRef = (uid: string) => doc(getFirestore(), 'customer_verifications', uid);
const pendingQuery = () =>
  query(collection(getFirestore(), 'customer_verifications'), where('status', '==', 'pending'));

const notifyCustomer = (uid: string, approved: boolean, reason: string) =>
  NotificationService.createNotification({
    recipientUid: uid,
    type: 'verification',
    title: 'Car Owner Verification',
    message: approved ? 'Your Verified Owner badge is now active.' : `Your document was not approved. Reason: ${reason}`,
    titleKey: 'notif_owner_verif_title',
    messageKey: approved ? 'notif_owner_verif_approved_body' : 'notif_owner_verif_rejected_body',
    params: { reason },
  }).catch((e: unknown) => console.warn('Owner verification notice not sent:', e));

/** Level 2 "Verified Owner": one RC or Driving Licence photo, reviewed by Admin. */
export const CustomerVerificationService = {
  get: async (uid: string): Promise<CustomerVerificationDoc | null> => {
    const snap = await getDoc(verificationRef(uid));
    return snap.exists() ? (snap.data() as CustomerVerificationDoc) : null;
  },

  /** Submits or, after a rejection, resubmits the document. */
  submit: async (
    uid: string,
    input: { docType: OwnerDocType; photoUri: string; vehicleNumber?: string }
  ): Promise<CustomerVerificationDoc> => {
    const vehicleNumber = formatIndianRegistrationNumber(input.vehicleNumber);
    const payload: CustomerVerificationDoc = {
      uid,
      docType: input.docType,
      photoUri: input.photoUri,
      ...(vehicleNumber ? { vehicleNumber } : {}),
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    await setDoc(verificationRef(uid), payload);
    return payload;
  },

  // --- Admin ---

  getPending: async (): Promise<CustomerVerificationDoc[]> => {
    const snap = await getDocs(query(pendingQuery(), limit(REVIEW_PAGE_SIZE)));
    return snap.docs
      .map((d) => ({ ...d.data(), uid: d.id }) as CustomerVerificationDoc)
      .sort((a, b) => (a.submittedAt || '').localeCompare(b.submittedAt || ''));
  },

  getPendingCount: async (): Promise<number> => (await getCountFromServer(pendingQuery())).data().count,

  /** Updates the review record and the public badge flag together. */
  review: async (uid: string, approved: boolean, rejectionReason = ''): Promise<void> => {
    const reason = rejectionReason.trim();
    if (!approved && reason.length < MIN_REJECTION_REASON_LENGTH) {
      throw new Error('A rejection reason of at least 5 characters is required.');
    }
    const db = getFirestore();
    const batch = writeBatch(db);
    batch.update(verificationRef(uid), {
      status: approved ? 'approved' : 'rejected',
      reviewedAt: new Date().toISOString(),
      reviewedBy: getAuth().currentUser?.uid ?? '',
      rejectionReason: approved ? '' : reason,
    });
    batch.update(doc(db, 'users', uid), { customerOwnerVerified: approved });
    await batch.commit();
    await notifyCustomer(uid, approved, reason);
  },
};
