/**
 * Safety Task 4 — pre-trip car handover photos, completion proof (receipts / end odometer)
 * and the 24h post-trip contact privacy window.
 *
 * Handover photos and completion proof are stored on-device in AsyncStorage keyed by
 * bookingId. No new fields are written to `bookings/{bookingId}`: the current
 * `firestore.rules` only allow the `private/trip` and `messages` subcollections, so a
 * cloud write would be rejected with PERMISSION_DENIED. Once the rules are unfrozen, these
 * records can be synced to a `bookings/{bookingId}/handover` subcollection (with Storage
 * uploads for the photo URIs) without changing the record shapes below.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CONTACT_PRIVACY_WINDOW_MS = 24 * 60 * 60 * 1000;

const UNLOCKED_STATUSES = ['accepted', 'in_progress'];

/** Converts a Firestore Timestamp, `{seconds}`, Date, ISO string or epoch number to epoch ms. */
export const parseBookingTimestamp = (ts: unknown): number | null => {
  if (ts == null) return null;
  if (typeof ts === 'number') return Number.isFinite(ts) && ts > 0 ? ts : null;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (ts instanceof Date) {
    const ms = ts.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      try {
        const ms = obj.toMillis();
        return Number.isFinite(ms) ? ms : null;
      } catch {
        return null;
      }
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      return obj.seconds * 1000 + Math.floor((obj.nanoseconds || 0) / 1e6);
    }
  }
  return null;
};

export interface ContactPrivacyBookingLike {
  status?: string;
  completedAt?: unknown;
  updatedAt?: unknown;
  cancelledAt?: unknown;
}

export interface ContactPrivacyResult {
  canShowDirectPhone: boolean;
  isExpiredAfterCompletion: boolean;
  hoursRemaining: number | null;
}

export const evaluateContactPrivacy = (
  booking: ContactPrivacyBookingLike | null | undefined,
  nowMs: number = Date.now(),
): ContactPrivacyResult => {
  const hidden: ContactPrivacyResult = { canShowDirectPhone: false, isExpiredAfterCompletion: false, hoursRemaining: null };
  if (!booking || !booking.status) return hidden;
  if (UNLOCKED_STATUSES.includes(booking.status)) {
    return { canShowDirectPhone: true, isExpiredAfterCompletion: false, hoursRemaining: null };
  }
  if (booking.status !== 'completed') return hidden;

  const completedMs = parseBookingTimestamp(booking.completedAt) ?? parseBookingTimestamp(booking.updatedAt);
  if (completedMs == null) {
    // No timestamp to measure from: fail closed for privacy.
    return { canShowDirectPhone: false, isExpiredAfterCompletion: true, hoursRemaining: 0 };
  }
  const remainingMs = completedMs + CONTACT_PRIVACY_WINDOW_MS - nowMs;
  if (remainingMs <= 0) {
    return { canShowDirectPhone: false, isExpiredAfterCompletion: true, hoursRemaining: 0 };
  }
  const hoursRemaining = Math.min(24, Math.max(1, Math.ceil(remainingMs / 3600000)));
  return { canShowDirectPhone: true, isExpiredAfterCompletion: false, hoursRemaining };
};

// --- Handover records --------------------------------------------------------------------

export type HandoverSlot = 'front' | 'back' | 'left' | 'right' | 'odometer';

export const HANDOVER_SLOTS: HandoverSlot[] = ['front', 'back', 'left', 'right', 'odometer'];

export interface CarHandoverRecord {
  bookingId: string;
  photos: Partial<Record<HandoverSlot, string>>;
  startOdometerKm?: string;
  lockedAt?: number;
  updatedAt: number;
}

export interface CompletionProofRecord {
  bookingId: string;
  receiptPhotoUri?: string;
  endOdometerPhotoUri?: string;
  updatedAt: number;
}

export const getHandoverCompletionCount = (record: CarHandoverRecord | null | undefined): number => {
  if (!record || !record.photos) return 0;
  return HANDOVER_SLOTS.filter(slot => Boolean(record.photos[slot])).length;
};

export const carHandoverCacheKey = (bookingId: string) => `@spare_driver/car_handover/${bookingId}`;
export const completionProofCacheKey = (bookingId: string) => `@spare_driver/completion_proof/${bookingId}`;

const loadJson = async <T>(key: string): Promise<T | null> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : null;
  } catch {
    return null;
  }
};

const saveJson = async (key: string, value: unknown): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const loadCarHandover = async (bookingId: string): Promise<CarHandoverRecord | null> => {
  if (!bookingId) return null;
  const record = await loadJson<CarHandoverRecord>(carHandoverCacheKey(bookingId));
  if (!record) return null;
  return { ...record, photos: record.photos || {} };
};

export const saveCarHandover = async (
  bookingId: string,
  data: Omit<CarHandoverRecord, 'bookingId' | 'updatedAt'>,
): Promise<CarHandoverRecord | null> => {
  if (!bookingId) return null;
  const record: CarHandoverRecord = { ...data, photos: data.photos || {}, bookingId, updatedAt: Date.now() };
  return (await saveJson(carHandoverCacheKey(bookingId), record)) ? record : null;
};

export const loadCompletionProof = async (bookingId: string): Promise<CompletionProofRecord | null> => {
  if (!bookingId) return null;
  return loadJson<CompletionProofRecord>(completionProofCacheKey(bookingId));
};

export const saveCompletionProof = async (
  bookingId: string,
  data: Omit<CompletionProofRecord, 'bookingId' | 'updatedAt'>,
): Promise<CompletionProofRecord | null> => {
  if (!bookingId) return null;
  const record: CompletionProofRecord = { ...data, bookingId, updatedAt: Date.now() };
  return (await saveJson(completionProofCacheKey(bookingId), record)) ? record : null;
};

export const hasCompletionProof = (record: CompletionProofRecord | null | undefined): boolean =>
  Boolean(record && (record.receiptPhotoUri || record.endOdometerPhotoUri));
