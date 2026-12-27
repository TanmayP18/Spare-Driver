import { getAuth } from '@react-native-firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';
import type { Booking } from '../types';
import {
  BusinessDocType,
  FleetBroadcast,
  FleetVehicle,
  TravelCompanyProfile,
  TravelCompanyVerificationDoc,
} from '../utils/travelCompanyUtils';
import { isValidShareToken } from '../utils/liveTrackingUtils';
import { MIN_REJECTION_REASON_LENGTH } from './customerVerificationService';
import { NotificationService } from './notificationService';

/** Each record carries a photo of up to 100 KB, so the queue loads in small pages. */
const REVIEW_PAGE_SIZE = 10;

const verificationRef = (uid: string) => doc(getFirestore(), 'travel_company_verifications', uid);
const pendingQuery = () =>
  query(collection(getFirestore(), 'travel_company_verifications'), where('status', '==', 'pending'));
const vehiclesRef = (uid: string) => collection(getFirestore(), 'users', uid, 'fleet_vehicles');
const vehicleRef = (uid: string, id: string) => doc(getFirestore(), 'users', uid, 'fleet_vehicles', id);
const broadcastsRef = () => collection(getFirestore(), 'fleet_broadcasts');
const broadcastRef = (id: string) => doc(getFirestore(), 'fleet_broadcasts', id);
/** The driver's live GPS link for one fleet booking. Readable by the booking's two parties only. */
const liveShareRef = (bookingId: string) => doc(getFirestore(), 'bookings', bookingId, 'live_share', 'driver');

const toBroadcasts = (snap: any): FleetBroadcast[] =>
  snap.docs
    .map((d: any) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        targetDriverIds: data.targetDriverIds ?? [],
        interestedDriverIds: data.interestedDriverIds ?? [],
      } as FleetBroadcast;
    })
    .sort((a: FleetBroadcast, b: FleetBroadcast) => a.startDate.localeCompare(b.startDate));

const notifyCompany = (uid: string, approved: boolean, reason: string) =>
  NotificationService.createNotification({
    recipientUid: uid,
    type: 'verification',
    title: 'Travel Company Verification',
    message: approved
      ? 'Your company is verified. You can now dispatch cars.'
      : `Your business document was not approved. Reason: ${reason}`,
    titleKey: 'notif_tc_verif_title',
    messageKey: approved ? 'notif_tc_verif_approved_body' : 'notif_tc_verif_rejected_body',
    params: { reason },
  }).catch((e: unknown) => console.warn('Travel company verification notice not sent:', e));

async function reviewVerification(uid: string, approved: boolean, reason: string): Promise<void> {
  const record = await getDoc(verificationRef(uid));
  if (!record.exists()) throw new Error('Verification record not found.');
  const { companyName, contactPersonName, cityArea, fleetSize } = record.data() as TravelCompanyVerificationDoc;
  const db = getFirestore();
  const reviewedAt = new Date().toISOString();
  const batch = writeBatch(db);
  batch.update(verificationRef(uid), {
    status: approved ? 'approved' : 'rejected',
    reviewedAt,
    reviewedBy: getAuth().currentUser?.uid ?? '',
    rejectionReason: approved ? '' : reason,
  });
  batch.update(doc(db, 'users', uid), {
    travelCompanyVerified: approved,
    verificationStatus: approved ? 'verified' : 'rejected',
    verificationReviewedAt: reviewedAt,
    verificationRejectionReason: approved ? '' : reason,
    // The verified identity is exactly what Admin reviewed; the company cannot edit it afterwards.
    ...(approved ? { name: companyName, companyName, contactPersonName, cityArea, fleetSize } : {}),
  });
  await batch.commit();
  await notifyCompany(uid, approved, reason);
}

export type NewFleetBroadcast = Omit<
  FleetBroadcast,
  'id' | 'companyId' | 'companyName' | 'interestedDriverIds' | 'status' | 'createdAt' | 'updatedAt'
>;

/** Travel Company Fleet Partner data: profile, fleet cars, verification, and convoy broadcasts. */
export const TravelCompanyService = {
  /** Live company profile; null when the signed-in user is not a travel company. */
  subscribeProfile: (uid: string, onProfile: (profile: TravelCompanyProfile | null) => void): (() => void) =>
    onSnapshot(
      doc(getFirestore(), 'users', uid),
      (snap) => {
        const data = snap?.data();
        onProfile(
          data?.role === 'travel_company'
            ? {
                id: uid,
                companyName: data.companyName || data.name || '',
                contactPersonName: data.contactPersonName || '',
                cityArea: data.cityArea || '',
                fleetSize: Number(data.fleetSize) || 0,
                phone: data.phone,
                email: data.email,
                travelCompanyVerified: data.travelCompanyVerified === true,
              }
            : null
        );
      },
      (e) => {
        console.warn('Travel company profile not loaded:', e);
        onProfile(null);
      }
    ),

  // --- Fleet garage ---

  listFleetVehicles: async (uid: string): Promise<FleetVehicle[]> => {
    const snap = await getDocs(vehiclesRef(uid));
    return snap.docs
      .map((d) => ({ ...d.data(), id: d.id }) as FleetVehicle)
      .sort((a, b) => a.carModel.localeCompare(b.carModel) || a.registrationNumber.localeCompare(b.registrationNumber));
  },

  addFleetVehicle: async (uid: string, vehicle: Omit<FleetVehicle, 'id'>): Promise<FleetVehicle> => {
    const ref = await addDoc(vehiclesRef(uid), { ...vehicle, createdAt: new Date().toISOString() });
    return { ...vehicle, id: ref.id };
  },

  /** Replaces the car's details, so clearing the nickname removes it. */
  updateFleetVehicle: async (uid: string, vehicleId: string, vehicle: Omit<FleetVehicle, 'id'>): Promise<void> => {
    await setDoc(vehicleRef(uid, vehicleId), { ...vehicle, updatedAt: new Date().toISOString() });
  },

  deleteFleetVehicle: async (uid: string, vehicleId: string): Promise<void> => {
    await deleteDoc(vehicleRef(uid, vehicleId));
  },

  /** The company's bookings. Unlike the shared helper, a failed read throws instead of returning []. */
  getCompanyBookings: async (uid: string): Promise<Booking[]> => {
    const snap = await getDocs(query(collection(getFirestore(), 'bookings'), where('customerId', '==', uid)));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Booking);
  },

  // --- Verification ---

  /** Resubmits after a rejection. The first submission is made during registration. */
  submitTravelCompanyVerification: async (
    profile: TravelCompanyProfile,
    input: Pick<TravelCompanyProfile, 'companyName' | 'contactPersonName' | 'cityArea' | 'fleetSize'> & {
      docType: BusinessDocType;
      photoUri: string;
    }
  ): Promise<TravelCompanyVerificationDoc> => {
    const payload: TravelCompanyVerificationDoc = {
      uid: profile.id,
      companyName: input.companyName.trim(),
      contactPersonName: input.contactPersonName.trim(),
      phone: profile.phone ?? '',
      cityArea: input.cityArea.trim(),
      fleetSize: input.fleetSize,
      docType: input.docType,
      photoUri: input.photoUri,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    await setDoc(verificationRef(profile.id), payload);
    return payload;
  },

  getTravelCompanyVerification: async (uid: string): Promise<TravelCompanyVerificationDoc | null> => {
    const snap = await getDoc(verificationRef(uid));
    return snap.exists() ? (snap.data() as TravelCompanyVerificationDoc) : null;
  },

  getPendingVerifications: async (): Promise<TravelCompanyVerificationDoc[]> => {
    const snap = await getDocs(query(pendingQuery(), limit(REVIEW_PAGE_SIZE)));
    return snap.docs
      .map((d) => ({ ...d.data(), uid: d.id }) as TravelCompanyVerificationDoc)
      .sort((a, b) => (a.submittedAt || '').localeCompare(b.submittedAt || ''));
  },

  getPendingVerificationCount: async (): Promise<number> => (await getCountFromServer(pendingQuery())).data().count,

  approveTravelCompanyVerification: (uid: string): Promise<void> => reviewVerification(uid, true, ''),

  rejectTravelCompanyVerification: async (uid: string, rejectionReason: string): Promise<void> => {
    const reason = rejectionReason.trim();
    if (reason.length < MIN_REJECTION_REASON_LENGTH) {
      throw new Error('A rejection reason of at least 5 characters is required.');
    }
    await reviewVerification(uid, false, reason);
  },

  // --- Convoy broadcasts ---

  createFleetBroadcast: async (
    company: Pick<TravelCompanyProfile, 'id' | 'companyName'>,
    input: NewFleetBroadcast
  ): Promise<void> => {
    const now = new Date().toISOString();
    await addDoc(broadcastsRef(), {
      ...input,
      companyId: company.id,
      companyName: company.companyName,
      interestedDriverIds: [],
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });
  },

  /** The company's own open broadcasts. */
  subscribeCompanyBroadcasts: (companyId: string, onChange: (items: FleetBroadcast[]) => void): (() => void) =>
    onSnapshot(
      query(broadcastsRef(), where('companyId', '==', companyId)),
      (snap) => {
        if (snap) onChange(toBroadcasts(snap).filter((b) => b.status === 'open'));
      },
      (e) => console.warn('Company broadcasts not loaded:', e)
    ),

  /** Every open broadcast. Pass the result through `filterBroadcastsForDriver`. */
  subscribeOpenFleetBroadcastsForDriver: (onChange: (items: FleetBroadcast[]) => void): (() => void) =>
    onSnapshot(
      query(broadcastsRef(), where('status', '==', 'open')),
      (snap) => {
        if (snap) onChange(toBroadcasts(snap));
      },
      (e) => console.warn('Fleet broadcasts not loaded:', e)
    ),

  /** Adds or withdraws the driver's own interest. */
  expressInterestInBroadcast: async (broadcastId: string, driverUid: string, interested = true): Promise<void> => {
    await updateDoc(broadcastRef(broadcastId), {
      interestedDriverIds: interested ? arrayUnion(driverUid) : arrayRemove(driverUid),
    });
  },

  closeFleetBroadcast: async (broadcastId: string): Promise<void> => {
    await updateDoc(broadcastRef(broadcastId), { status: 'closed', updatedAt: new Date().toISOString() });
  },

  // --- Per-car live GPS ---

  /** Driver side: publishes the active live-share token to the booking, or removes it when null. */
  setDriverLiveShare: async (bookingId: string, driverUid: string, token: string | null): Promise<void> => {
    if (token) {
      await setDoc(liveShareRef(bookingId), { ownerUid: driverUid, token, updatedAt: new Date().toISOString() });
    } else {
      await deleteDoc(liveShareRef(bookingId));
    }
  },

  /** Company side: the driver's live-share token while they are sharing, otherwise null. */
  subscribeDriverLiveShare: (bookingId: string, onToken: (token: string | null) => void): (() => void) =>
    onSnapshot(
      liveShareRef(bookingId),
      (snap) => {
        const token = snap?.data()?.token;
        onToken(isValidShareToken(token) ? token : null);
      },
      () => onToken(null)
    ),
};
