/**
 * Live trip sharing ("Share my trip"): token generation, public viewer URL,
 * and the `liveTripShares/{token}` session writers.
 *
 * The session document is readable by anyone holding the exact token (see
 * `firestore.rules`), so it must only ever contain privacy-safe fields:
 * first names, coarse place labels, coordinates and timestamps. Never phone
 * numbers, Aadhaar or house/flat numbers.
 *
 * Pure helpers are exported for unit tests; the three session functions are
 * the only I/O in this module.
 */
import { getAuth } from '@react-native-firebase/auth';
import { doc, getFirestore, setDoc, updateDoc } from '@react-native-firebase/firestore';
import { encodeUrlText } from './formatters';

/** Firebase project that hosts `public/track.html` (see google-services.json). */
export const LIVE_TRACKING_PROJECT_ID = 'spare-driver-2df52';
export const LIVE_TRACKING_BASE_URL = `https://${LIVE_TRACKING_PROJECT_ID}.web.app/track.html`;
export const LIVE_SHARES_COLLECTION = 'liveTripShares';
export const LIVE_SHARE_TTL_MS = 12 * 60 * 60 * 1000;
export const SHARE_TOKEN_LENGTH = 32;

const TOKEN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const MAX_LABEL_LENGTH = 80;
const MAX_NAME_LENGTH = 40;

export type LiveShareRole = 'customer' | 'driver';

export interface LiveShareSessionDoc {
  ownerUid: string;
  ownerName: string;
  ownerRole: LiveShareRole;
  counterpartyName: string;
  bookingId: string;
  pickupLabel: string;
  destinationLabel: string;
  lat: number | null;
  lng: number | null;
  heading: number | null;
  speedKmh: number | null;
  active: boolean;
  startedAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface LiveShareCoords {
  lat: number;
  lng: number;
  heading?: number | null;
  speedKmh?: number | null;
}

export interface CreateLiveShareParams {
  bookingId: string;
  ownerRole: LiveShareRole;
  ownerName?: string | null;
  counterpartyName?: string | null;
  pickupLabel?: string | null;
  destinationLabel?: string | null;
  coords?: LiveShareCoords | null;
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

type RandomBytesFn = (length: number) => Uint8Array;

const defaultRandomBytes: RandomBytesFn = length => {
  const bytes = new Uint8Array(length);
  const c: any = (globalThis as any).crypto;
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes);
    return bytes;
  }
  // Fallback when no CSPRNG is exposed (older Hermes): Math.random is not
  // cryptographic, but 32 chars of base-62 (~190 bits) is still unguessable
  // for a 12-hour link.
  for (let i = 0; i < length; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
};

/**
 * 32-char URL-safe alphanumeric token. Uses rejection sampling so every
 * character of the 62-char alphabet is equally likely.
 */
export const generateShareToken = (randomBytes: RandomBytesFn = defaultRandomBytes): string => {
  const limit = 256 - (256 % TOKEN_ALPHABET.length); // 248
  let out = '';
  while (out.length < SHARE_TOKEN_LENGTH) {
    const bytes = randomBytes(SHARE_TOKEN_LENGTH * 2);
    for (let i = 0; i < bytes.length && out.length < SHARE_TOKEN_LENGTH; i++) {
      if (bytes[i] < limit) {
        out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
      }
    }
  }
  return out;
};

export const isValidShareToken = (token: unknown): token is string =>
  typeof token === 'string' && new RegExp(`^[A-Za-z0-9]{${SHARE_TOKEN_LENGTH}}$`).test(token);

export const buildLiveTrackingUrl = (token: string): string =>
  `${LIVE_TRACKING_BASE_URL}?t=${encodeUrlText(token)}`;

export const computeExpiresAt = (startedAt: number, ttlMs: number = LIVE_SHARE_TTL_MS): number =>
  startedAt + ttlMs;

export const isLiveShareExpired = (expiresAt: number | null | undefined, now: number = Date.now()): boolean =>
  typeof expiresAt !== 'number' || !Number.isFinite(expiresAt) || now >= expiresAt;

export const mpsToKmh = (mps?: number | null): number | null =>
  typeof mps === 'number' && Number.isFinite(mps) && mps >= 0 ? Math.round(mps * 3.6 * 10) / 10 : null;

const clean = (v?: string | null): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

const truncate = (v: string, max: number): string => (v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v);

/** First name only, no digits (keeps phone numbers out of name fields). */
export const toPrivacySafeName = (name?: string | null): string => {
  const first = clean(name).replace(/[0-9+]/g, '').trim().split(' ')[0] || '';
  return truncate(first, MAX_NAME_LENGTH);
};

/**
 * Coarse place label: drops a leading house/flat/plot number segment and any
 * long digit runs (phone / Aadhaar numbers). PIN codes (6 digits) are kept.
 *   "Flat 12B, Sunshine Apts, MG Road, Pune" -> "Sunshine Apts, MG Road, Pune"
 */
export const toPrivacySafeLabel = (label?: string | null): string => {
  let text = clean(label);
  if (!text) {
    return '';
  }
  // Phone (10+ digits incl. +91) and Aadhaar (12 digits) runs, allowing
  // spaces/dashes inside. Shorter runs such as PIN codes are kept.
  text = text.replace(/\+?\d[\d\s-]{8,}\d/g, m => (m.replace(/\D/g, '').length >= 10 ? ' ' : m));
  const parts = text
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  const houseLike = /^(?:(?:flat|house|h\.?\s?no\.?|plot|door|room|shop|bldg|building|apt|apartment|no\.?|#)\s*[:.-]?\s*)?[A-Za-z]?\d+[A-Za-z]?(?:\s*[/-]\s*[A-Za-z]?\d*[A-Za-z]?)?$/i;
  while (parts.length > 1 && houseLike.test(parts[0])) {
    parts.shift();
  }
  // "12 MG Road" -> "MG Road"
  if (parts.length > 0) {
    parts[0] = parts[0].replace(/^(?:#\s*)?\d+[A-Za-z]?(?:\s*[/-]\s*\d+[A-Za-z]?)?\s+(?=[A-Za-z])/, '');
  }
  return truncate(parts.join(', ').replace(/\s+/g, ' ').trim(), MAX_LABEL_LENGTH);
};

const finiteOrNull = (v?: number | null): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

export const isValidCoords = (c?: Partial<LiveShareCoords> | null): c is LiveShareCoords =>
  !!c &&
  typeof c.lat === 'number' &&
  typeof c.lng === 'number' &&
  Number.isFinite(c.lat) &&
  Number.isFinite(c.lng) &&
  Math.abs(c.lat) <= 90 &&
  Math.abs(c.lng) <= 180 &&
  !(c.lat === 0 && c.lng === 0);

/** Location fields for a write; null when the coordinates are unusable. */
export const buildLocationUpdate = (
  coords: Partial<LiveShareCoords> | null | undefined,
  now: number = Date.now(),
): Pick<LiveShareSessionDoc, 'lat' | 'lng' | 'heading' | 'speedKmh' | 'updatedAt'> | null => {
  if (!isValidCoords(coords)) {
    return null;
  }
  const heading = finiteOrNull(coords.heading);
  const speed = finiteOrNull(coords.speedKmh);
  return {
    lat: coords.lat,
    lng: coords.lng,
    heading: heading !== null && heading >= 0 ? heading % 360 : null,
    speedKmh: speed !== null && speed >= 0 ? Math.round(speed * 10) / 10 : null,
    updatedAt: now,
  };
};

/** Full privacy-safe session document. Contains no `undefined` values. */
export const buildLiveShareSessionDoc = (
  ownerUid: string,
  params: CreateLiveShareParams,
  now: number = Date.now(),
): LiveShareSessionDoc => {
  const loc = buildLocationUpdate(params.coords, now);
  return {
    ownerUid,
    ownerName: toPrivacySafeName(params.ownerName),
    ownerRole: params.ownerRole === 'driver' ? 'driver' : 'customer',
    counterpartyName: toPrivacySafeName(params.counterpartyName),
    bookingId: clean(params.bookingId),
    pickupLabel: toPrivacySafeLabel(params.pickupLabel),
    destinationLabel: toPrivacySafeLabel(params.destinationLabel),
    lat: loc ? loc.lat : null,
    lng: loc ? loc.lng : null,
    heading: loc ? loc.heading : null,
    speedKmh: loc ? loc.speedKmh : null,
    active: true,
    startedAt: now,
    updatedAt: now,
    expiresAt: computeExpiresAt(now),
  };
};

// ---------------------------------------------------------------------------
// Firestore session I/O
// ---------------------------------------------------------------------------

const shareRef = (token: string) => doc(getFirestore(), LIVE_SHARES_COLLECTION, token);

/**
 * Creates `liveTripShares/{token}` owned by the signed-in user.
 * Throws when not signed in, the booking id is missing, or the write fails,
 * so the UI never hands out a link that leads nowhere.
 */
export const createLiveShareSession = async (
  params: CreateLiveShareParams,
): Promise<{ token: string; url: string; expiresAt: number }> => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) {
    throw new Error('Not signed in');
  }
  const session = buildLiveShareSessionDoc(uid, params);
  if (!session.bookingId) {
    throw new Error('bookingId is required');
  }
  const token = generateShareToken();
  await setDoc(shareRef(token), session);
  return { token, url: buildLiveTrackingUrl(token), expiresAt: session.expiresAt };
};

/** Pushes a location fix. Never throws; returns false when skipped or failed. */
export const updateLiveShareLocation = async (
  token: string,
  coords: Partial<LiveShareCoords> | null | undefined,
): Promise<boolean> => {
  try {
    if (!isValidShareToken(token)) {
      return false;
    }
    const update = buildLocationUpdate(coords);
    if (!update) {
      return false;
    }
    await updateDoc(shareRef(token), update);
    return true;
  } catch (e) {
    console.warn('[liveTracking] location update failed', e);
    return false;
  }
};

/** Ends the session (viewer shows "ended"). Never throws. */
export const stopLiveShareSession = async (token: string): Promise<boolean> => {
  try {
    if (!isValidShareToken(token)) {
      return false;
    }
    await updateDoc(shareRef(token), { active: false, updatedAt: Date.now() });
    return true;
  } catch (e) {
    console.warn('[liveTracking] stop failed', e);
    return false;
  }
};
