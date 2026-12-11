/**
 * Safety Task 1 — trusted contacts + 1-tap live trip sharing.
 *
 * Pure builders (phone normalisation, message, WhatsApp/SMS deep links) plus
 * persistence helpers. Trusted contacts are stored on `users/{uid}.trustedContacts`
 * (allowed by firestore.rules: the field is not in `privilegedUserFields`) and
 * mirrored to an AsyncStorage cache so the feature keeps working offline or when
 * a write is rejected.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, getFirestore, updateDoc } from '@react-native-firebase/firestore';

export type TrustedContactRelation = 'spouse' | 'parent' | 'sibling' | 'friend' | 'other';

export interface TrustedContact {
  id: string;
  name: string;
  /** Normalised `91XXXXXXXXXX`. */
  phone: string;
  relation: TrustedContactRelation;
}

export const MAX_TRUSTED_CONTACTS = 2;

export const TRUSTED_CONTACT_RELATIONS: TrustedContactRelation[] = [
  'spouse',
  'parent',
  'sibling',
  'friend',
  'other',
];

export const trustedContactsCacheKey = (userId: string) =>
  `@spare_driver/trusted_contacts/${userId}`;

// --- Phone -------------------------------------------------------------------------------

/**
 * Accepts a 10-digit Indian mobile number, optionally prefixed with `+91`, `91` or `0`,
 * with spaces / dashes / parentheses. Returns `91XXXXXXXXXX` or `null`.
 */
export const normalizeIndianPhone = (raw: string | null | undefined): string | null => {
  if (!raw) {
    return null;
  }
  const trimmed = String(raw).trim();
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    return null;
  }
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return `91${digits}`;
};

/** `91XXXXXXXXXX` -> `+91 XXXXX XXXXX` for display. */
export const formatIndianPhone = (normalized: string): string => {
  const local = normalized.startsWith('91') ? normalized.slice(2) : normalized;
  if (local.length !== 10) {
    return normalized;
  }
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
};

// --- Message -----------------------------------------------------------------------------

export type ShareTranslate = (
  key: string,
  params?: Record<string, string | number>,
  fallback?: string,
) => string;

const interpolate = (text: string, params?: Record<string, string | number>) => {
  let out = text;
  if (params) {
    Object.keys(params).forEach(k => {
      out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(params[k]));
    });
  }
  return out;
};

const englishTranslate: ShareTranslate = (_key, params, fallback) =>
  interpolate(fallback || '', params);

export interface LiveTripShareParams {
  senderRole: 'customer' | 'driver';
  senderName?: string;
  counterpartyName?: string;
  pickup: string;
  destination?: string;
  date?: string;
  time?: string;
  /** Already-localised status label. */
  statusLabel?: string;
  lat?: number | null;
  lng?: number | null;
  /** Real-time tracking page (track.html?t=...). When set, the message leads with it. */
  liveTrackingUrl?: string;
}

const hasCoords = (lat?: number | null, lng?: number | null) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  !(lat === 0 && lng === 0);

export const buildMapsPinUrl = (lat: number, lng: number) =>
  `https://maps.google.com/?q=${lat},${lng}`;

export const buildLiveTripShareMessage = (
  params: LiveTripShareParams,
  translate: ShareTranslate = englishTranslate,
): string => {
  const tr = translate;
  const roleLabel =
    params.senderRole === 'driver'
      ? tr('safety_roleDriver', undefined, 'Driver')
      : tr('safety_roleCustomer', undefined, 'Customer');
  const name = params.senderName?.trim() || tr('safety_someone', undefined, 'A Spare Driver user');

  const lines: string[] = [];
  lines.push(tr('safety_msgHeader', undefined, 'Spare Driver - Live Trip Share'));
  lines.push(
    tr('safety_msgSender', { role: roleLabel, name }, '{role} {name} is sharing their trip with you.'),
  );
  if (params.counterpartyName?.trim()) {
    lines.push(
      params.senderRole === 'driver'
        ? tr('safety_msgCustomerIs', { name: params.counterpartyName.trim() }, 'Customer: {name}')
        : tr('safety_msgDriverIs', { name: params.counterpartyName.trim() }, 'Driver: {name}'),
    );
  }
  const destination =
    params.destination?.trim() || tr('safety_msgAsDirected', undefined, 'As directed');
  lines.push(
    tr(
      'safety_msgRoute',
      { pickup: params.pickup.trim(), destination },
      'Route: {pickup} -> {destination}',
    ),
  );
  const when = [params.date, params.time].filter(Boolean).join(' ');
  if (when) {
    lines.push(tr('safety_msgWhen', { when }, 'Date: {when}'));
  }
  if (params.statusLabel) {
    lines.push(tr('safety_msgStatus', { status: params.statusLabel }, 'Status: {status}'));
  }
  const liveUrl = params.liveTrackingUrl?.trim();
  if (liveUrl) {
    lines.push(tr('safety_msgTrackLive', { url: liveUrl }, 'Track live in real time: {url}'));
  }
  if (hasCoords(params.lat, params.lng)) {
    lines.push(
      tr(
        'safety_msgLiveLocation',
        { url: buildMapsPinUrl(params.lat as number, params.lng as number) },
        'Current location: {url}',
      ),
    );
  } else if (!liveUrl) {
    lines.push(
      tr('safety_msgNoGps', undefined, 'Live GPS unavailable - route details shared above.'),
    );
  }
  lines.push(tr('safety_msgFooter', undefined, 'Shared via Spare Driver for your safety.'));
  return lines.join('\n');
};

// --- Deep links --------------------------------------------------------------------------

export const buildWhatsAppUrl = (phone: string, message: string): string | null => {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) {
    return null;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
};

export const buildSmsUrl = (phone: string, message: string): string | null => {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) {
    return null;
  }
  return `sms:+${normalized}?body=${encodeURIComponent(message)}`;
};

// --- Contacts list rules -----------------------------------------------------------------

const isRelation = (v: unknown): v is TrustedContactRelation =>
  typeof v === 'string' && (TRUSTED_CONTACT_RELATIONS as string[]).includes(v);

/** Drops malformed entries, de-dupes by phone, and caps at MAX_TRUSTED_CONTACTS. */
export const sanitizeTrustedContacts = (input: unknown): TrustedContact[] => {
  if (!Array.isArray(input)) {
    return [];
  }
  const seen = new Set<string>();
  const out: TrustedContact[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const raw = item as Record<string, unknown>;
    const phone = normalizeIndianPhone(typeof raw.phone === 'string' ? raw.phone : '');
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!phone || !name || seen.has(phone)) {
      continue;
    }
    seen.add(phone);
    out.push({
      id: typeof raw.id === 'string' && raw.id ? raw.id : `tc_${phone}`,
      name: name.slice(0, 60),
      phone,
      relation: isRelation(raw.relation) ? raw.relation : 'other',
    });
    if (out.length >= MAX_TRUSTED_CONTACTS) {
      break;
    }
  }
  return out;
};

export type AddTrustedContactResult =
  | { ok: true; contacts: TrustedContact[] }
  | { ok: false; reason: 'limit' | 'invalid_phone' | 'invalid_name' | 'duplicate' };

export const addTrustedContact = (
  existing: TrustedContact[],
  draft: { name: string; phone: string; relation: TrustedContactRelation },
): AddTrustedContactResult => {
  if (existing.length >= MAX_TRUSTED_CONTACTS) {
    return { ok: false, reason: 'limit' };
  }
  const name = draft.name.trim();
  if (!name) {
    return { ok: false, reason: 'invalid_name' };
  }
  const phone = normalizeIndianPhone(draft.phone);
  if (!phone) {
    return { ok: false, reason: 'invalid_phone' };
  }
  if (existing.some(c => c.phone === phone)) {
    return { ok: false, reason: 'duplicate' };
  }
  const contact: TrustedContact = {
    id: `tc_${Date.now().toString(36)}_${phone.slice(-4)}`,
    name: name.slice(0, 60),
    phone,
    relation: draft.relation,
  };
  return { ok: true, contacts: [...existing, contact] };
};

// --- Persistence -------------------------------------------------------------------------

const readCache = async (userId: string): Promise<TrustedContact[] | null> => {
  try {
    const raw = await AsyncStorage.getItem(trustedContactsCacheKey(userId));
    return raw ? sanitizeTrustedContacts(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

const writeCache = async (userId: string, contacts: TrustedContact[]) => {
  try {
    await AsyncStorage.setItem(trustedContactsCacheKey(userId), JSON.stringify(contacts));
  } catch {
    // Cache is best effort.
  }
};

/** Firestore first (source of truth across devices), AsyncStorage cache as fallback. */
export const loadTrustedContacts = async (
  userId: string | null | undefined,
): Promise<TrustedContact[]> => {
  if (!userId) {
    return [];
  }
  try {
    const snap = await getDoc(doc(getFirestore(), 'users', userId));
    const data = snap.data() as { trustedContacts?: unknown } | undefined;
    if (data && Array.isArray(data.trustedContacts)) {
      const contacts = sanitizeTrustedContacts(data.trustedContacts);
      await writeCache(userId, contacts);
      return contacts;
    }
  } catch {
    // Offline or read failure: fall through to the cache.
  }
  return (await readCache(userId)) || [];
};

export interface SaveTrustedContactsResult {
  contacts: TrustedContact[];
  /** false when only the local cache could be updated. */
  synced: boolean;
}

export const saveTrustedContacts = async (
  userId: string,
  contacts: TrustedContact[],
): Promise<SaveTrustedContactsResult> => {
  const clean = sanitizeTrustedContacts(contacts);
  if (!userId) {
    return { contacts: clean, synced: false };
  }
  await writeCache(userId, clean);
  try {
    await updateDoc(doc(getFirestore(), 'users', userId), {
      trustedContacts: clean.map(c => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        relation: c.relation,
      })),
    });
    return { contacts: clean, synced: true };
  } catch {
    return { contacts: clean, synced: false };
  }
};
