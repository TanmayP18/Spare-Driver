import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Spare Driver Intermediary Terms & Liability Disclaimer.
 *
 * Bump LEGAL_TERMS_VERSION whenever clause copy changes materially: stored
 * consent is keyed by version, so every party must re-accept the new text.
 */
export const LEGAL_TERMS_VERSION = '2026.1';

export interface LegalClause {
  id: string;
  number: number;
  titleKey: string;
  bodyKey: string;
}

export const LEGAL_CLAUSES: readonly LegalClause[] = [
  { id: 'intermediary', number: 1, titleKey: 'legalClause1Title', bodyKey: 'legalClause1Body' },
  { id: 'no_liability', number: 2, titleKey: 'legalClause2Title', bodyKey: 'legalClause2Body' },
  { id: 'customer_duties', number: 3, titleKey: 'legalClause3Title', bodyKey: 'legalClause3Body' },
  { id: 'driver_duties', number: 4, titleKey: 'legalClause4Title', bodyKey: 'legalClause4Body' },
  { id: 'pricing', number: 5, titleKey: 'legalClause5Title', bodyKey: 'legalClause5Body' },
  { id: 'safety_tools', number: 6, titleKey: 'legalClause6Title', bodyKey: 'legalClause6Body' },
  { id: 'indemnity', number: 7, titleKey: 'legalClause7Title', bodyKey: 'legalClause7Body' },
] as const;

export type TermsConsentAction = 'customer_request' | 'driver_accept';

/** AsyncStorage key for a consent record: action + booking + terms version. */
export function termsConsentStorageKey(
  action: TermsConsentAction,
  bookingId: string,
  version: string = LEGAL_TERMS_VERSION
): string {
  return `@sd_terms_consent:${action}:${bookingId}:${version}`;
}

export interface TermsConsentRecord {
  action: TermsConsentAction;
  bookingId: string;
  termsVersion: string;
  acceptedAt: string;
}

/**
 * Persists consent locally. Used for driver acceptance, which runs through the
 * acceptBookingAtStandardPrice Cloud Function and cannot carry extra fields.
 * Never throws: storage failure must not block an already-gated action.
 */
export async function recordTermsConsent(
  action: TermsConsentAction,
  bookingId: string,
  now: Date = new Date()
): Promise<TermsConsentRecord> {
  const record: TermsConsentRecord = {
    action,
    bookingId,
    termsVersion: LEGAL_TERMS_VERSION,
    acceptedAt: now.toISOString(),
  };
  try {
    await AsyncStorage.setItem(termsConsentStorageKey(action, bookingId), JSON.stringify(record));
  } catch {
    // Best-effort audit trail only.
  }
  return record;
}

export async function getTermsConsent(
  action: TermsConsentAction,
  bookingId: string
): Promise<TermsConsentRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(termsConsentStorageKey(action, bookingId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TermsConsentRecord;
    return parsed?.termsVersion === LEGAL_TERMS_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

/** Fields stamped onto a new booking document (permitted by validNewBooking()). */
export function buildCustomerConsentFields(now: Date = new Date()): {
  customerTermsAcceptedAt: string;
  termsVersion: string;
} {
  return { customerTermsAcceptedAt: now.toISOString(), termsVersion: LEGAL_TERMS_VERSION };
}
