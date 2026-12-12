const mockStore = new Map<string, string>();
let mockStorageThrows = false;
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => {
    if (mockStorageThrows) throw new Error('storage down');
    return mockStore.has(k) ? mockStore.get(k)! : null;
  }),
  setItem: jest.fn(async (k: string, v: string) => {
    if (mockStorageThrows) throw new Error('storage down');
    mockStore.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

import {
  LEGAL_CLAUSES,
  LEGAL_TERMS_VERSION,
  buildCustomerConsentFields,
  getTermsConsent,
  recordTermsConsent,
  termsConsentStorageKey,
} from '../src/utils/legalTermsContent';
import { translations } from '../src/i18n/translations';

const LANGS = ['en', 'mr', 'hi'] as const;

describe('legal terms content', () => {
  beforeEach(() => {
    mockStore.clear();
    mockStorageThrows = false;
  });

  it('uses the 2026.1 terms version', () => {
    expect(LEGAL_TERMS_VERSION).toBe('2026.1');
  });

  it('defines exactly 7 clauses numbered 1..7 with unique ids', () => {
    expect(LEGAL_CLAUSES).toHaveLength(7);
    expect(LEGAL_CLAUSES.map(c => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(LEGAL_CLAUSES.map(c => c.id)).size).toBe(7);
  });

  it('every clause title and body is translated in en, mr and hi', () => {
    for (const clause of LEGAL_CLAUSES) {
      for (const key of [clause.titleKey, clause.bodyKey]) {
        const entry = (translations as any)[key];
        expect(entry).toBeDefined();
        for (const lang of LANGS) {
          expect(typeof entry[lang]).toBe('string');
          expect(entry[lang].trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('clause 1 cites IT Act Section 79 and clause 7 names Kolhapur jurisdiction', () => {
    const c1 = (translations as any).legalClause1Body.en as string;
    const c7 = (translations as any).legalClause7Body.en as string;
    expect(c1).toMatch(/79/);
    expect(c1).toMatch(/Information Technology Act|IT Act/);
    expect(c7).toMatch(/Kolhapur/);
    expect(c7).toMatch(/Maharashtra/);
  });

  it('consent UI keys exist in all languages', () => {
    const keys = [
      'legalTermsTitle',
      'legalTermsVersionLabel',
      'legalTermsAgreeCta',
      'termsConsentLabel',
      'termsConsentReadFull',
      'termsConsentRequiredTitle',
      'termsConsentRequiredBody',
      'profileTermsRowTitle',
      'profileTermsRowSub',
    ];
    for (const key of keys) {
      for (const lang of LANGS) {
        expect((translations as any)[key]?.[lang]).toBeTruthy();
      }
    }
  });

  it('builds a versioned storage key per action and booking', () => {
    expect(termsConsentStorageKey('driver_accept', 'b1')).toBe('@sd_terms_consent:driver_accept:b1:2026.1');
    expect(termsConsentStorageKey('customer_request', 'b1', '2027.1')).toBe(
      '@sd_terms_consent:customer_request:b1:2027.1'
    );
  });

  it('records and reads back driver consent', async () => {
    const now = new Date('2026-12-12T10:00:00.000Z');
    const rec = await recordTermsConsent('driver_accept', 'booking-42', now);
    expect(rec).toEqual({
      action: 'driver_accept',
      bookingId: 'booking-42',
      termsVersion: '2026.1',
      acceptedAt: now.toISOString(),
    });
    await expect(getTermsConsent('driver_accept', 'booking-42')).resolves.toEqual(rec);
    await expect(getTermsConsent('driver_accept', 'other')).resolves.toBeNull();
    await expect(getTermsConsent('customer_request', 'booking-42')).resolves.toBeNull();
  });

  it('ignores consent stored for an older terms version', async () => {
    mockStore.set(
      termsConsentStorageKey('driver_accept', 'b9'),
      JSON.stringify({ action: 'driver_accept', bookingId: 'b9', termsVersion: '2025.9', acceptedAt: 'x' })
    );
    await expect(getTermsConsent('driver_accept', 'b9')).resolves.toBeNull();
  });

  it('never throws when storage fails', async () => {
    mockStorageThrows = true;
    await expect(recordTermsConsent('driver_accept', 'b1')).resolves.toMatchObject({ termsVersion: '2026.1' });
    await expect(getTermsConsent('driver_accept', 'b1')).resolves.toBeNull();
  });

  it('builds customer consent fields for the booking document', () => {
    const now = new Date('2026-12-12T00:00:00.000Z');
    expect(buildCustomerConsentFields(now)).toEqual({
      customerTermsAcceptedAt: now.toISOString(),
      termsVersion: '2026.1',
    });
  });
});
