import { getFirestore, collection, doc, setDoc, getDocs, getDoc, query, where, updateDoc } from '@react-native-firebase/firestore';
import { CustomerReference, ReferenceContactRequest } from '../types';
import { parseBookingCalendarDate } from '../utils/bookingLifecycleUtils';

/**
 * Creates privacy-safe customer name: "Rahul Sharma" -> "Rahul S.", "Priya" -> "Priya"
 */
export function formatPrivacySafeName(fullName: string): string {
  if (!fullName || !fullName.trim()) return 'Verified Customer';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const firstName = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${firstName} ${lastInitial}.`;
}

/**
 * Formats a trip date into Month Year: "2026-10-23" or "23 Oct 2026" -> "October 2026".
 * The phone's JS engine cannot read "23 Oct 2026" with `new Date()`, so it is parsed explicitly.
 */
export function formatMonthYear(dateStr?: string): string {
  try {
    const d = dateStr ? parseBookingCalendarDate(dateStr) : new Date();
    if (!d) return 'Recent Trip';
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  } catch {
    return 'Recent Trip';
  }
}

export const ReferenceService = {
  /**
   * Adds a new customer reference for a driver upon trip review.
   * Enforces explicit consent and privacy-safe customer identity.
   */
  addReference: async (params: {
    driverId: string;
    customerId: string;
    customerName: string;
    bookingId: string;
    rating: number;
    quote: string;
    tripDate?: string;
    consentGiven: boolean;
  }): Promise<CustomerReference> => {
    if (!params.consentGiven) {
      throw new Error('Explicit consent is required to be listed as a customer reference.');
    }

    const db = getFirestore();
    const refDoc = doc(collection(db, 'customer_references'));
    const now = new Date().toISOString();

    const reference: CustomerReference = {
      id: refDoc.id,
      driverId: params.driverId,
      customerId: params.customerId,
      bookingId: params.bookingId,
      customerDisplayName: formatPrivacySafeName(params.customerName),
      tripDateMonth: formatMonthYear(params.tripDate),
      rating: Math.max(1, Math.min(5, params.rating)),
      quote: params.quote.trim(),
      consentGiven: true,
      consentTimestamp: now,
      consentWithdrawn: false,
    };

    await setDoc(refDoc, reference);
    return reference;
  },

  /**
   * Retrieves up to 2 active references for a driver.
   * Respects consent withdrawal.
   */
  getDriverReferences: async (driverId: string): Promise<CustomerReference[]> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'customer_references'),
        where('driverId', '==', driverId)
      );

      const snap = await getDocs(q);
      const list: CustomerReference[] = [];

      for (const d of snap.docs) {
        const item = d.data() as CustomerReference;
        if (item.consentGiven && !item.consentWithdrawn) {
          list.push({ ...item, id: d.id });
        }
      }

      // Sort by newest first and limit to max 2 references
      return list
        .sort((a, b) => new Date(b.consentTimestamp).getTime() - new Date(a.consentTimestamp).getTime())
        .slice(0, 2);
    } catch (e) {
      console.warn('Error fetching driver references:', e);
      return [];
    }
  },

  /**
   * Allows a customer to withdraw their reference consent at any time.
   */
  withdrawReferenceConsent: async (referenceId: string, customerId: string): Promise<void> => {
    const db = getFirestore();
    const refDoc = doc(db, 'customer_references', referenceId);
    const snap = await getDoc(refDoc);

    if (!snap.exists()) throw new Error('Reference not found');
    const data = snap.data() as CustomerReference;
    if (data.customerId !== customerId) {
      throw new Error('You can only withdraw consent for your own reference.');
    }

    await updateDoc(refDoc, {
      consentWithdrawn: true,
      consentGiven: false,
      withdrawnAt: new Date().toISOString(),
    });
  },

  /**
   * Initiates a privacy-preserving in-app contact request from a prospective customer
   * to a previous customer reference. Phone numbers and private identity are NEVER revealed.
   */
  requestReferenceContact: async (params: {
    referenceId: string;
    driverId: string;
    requesterCustomerId: string;
    requesterName: string;
  }): Promise<ReferenceContactRequest> => {
    const db = getFirestore();
    const requestDoc = doc(collection(db, 'reference_contact_requests'));
    const now = new Date().toISOString();

    const request: ReferenceContactRequest = {
      id: requestDoc.id,
      driverId: params.driverId,
      referenceId: params.referenceId,
      requesterCustomerId: params.requesterCustomerId,
      requesterName: formatPrivacySafeName(params.requesterName),
      status: 'pending',
      createdAt: now,
    };

    await setDoc(requestDoc, request);
    return request;
  },
};
