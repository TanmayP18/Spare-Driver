const mockCache = new Map<string, string>();
const mockStore = new Map<string, any>();
let mockUpdateShouldFail = false;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => (mockCache.has(k) ? mockCache.get(k) : null)),
  setItem: jest.fn(async (k: string, v: string) => {
    mockCache.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockCache.delete(k);
  }),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db: any, ...parts: string[]) => ({ path: parts.join('/') })),
  getDoc: jest.fn(async (ref: any) => ({
    exists: () => mockStore.has(ref.path),
    data: () => mockStore.get(ref.path),
  })),
  deleteField: () => undefined,
  writeBatch: () => {
    const writes: (() => void)[] = [];
    return {
      set: (ref: any, data: any) => writes.push(() => mockStore.set(ref.path, data)),
      update: (ref: any, data: any) =>
        writes.push(() => mockStore.set(ref.path, { ...(mockStore.get(ref.path) || {}), ...data })),
      commit: async () => {
        if (mockUpdateShouldFail) {
          throw Object.assign(new Error('denied'), { code: 'firestore/permission-denied' });
        }
        writes.forEach((write) => write());
      },
    };
  },
}));

import {
  MAX_TRUSTED_CONTACTS,
  TrustedContact,
  addTrustedContact,
  buildLiveTripShareMessage,
  buildMapsPinUrl,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatIndianPhone,
  loadTrustedContacts,
  normalizeIndianPhone,
  sanitizeTrustedContacts,
  saveTrustedContacts,
  trustedContactsCacheKey,
} from '../src/utils/safetyShareUtils';

const contact = (phone: string, name = 'Asha'): TrustedContact => ({
  id: `tc_${phone}`,
  name,
  phone,
  relation: 'parent',
});

beforeEach(() => {
  mockCache.clear();
  mockStore.clear();
  mockUpdateShouldFail = false;
});

describe('normalizeIndianPhone', () => {
  it.each([
    ['9876543210', '919876543210'],
    ['+91 98765 43210', '919876543210'],
    ['91-98765-43210', '919876543210'],
    ['09876543210', '919876543210'],
    ['(987) 654-3210', '919876543210'],
  ])('normalises %s', (input, expected) => {
    expect(normalizeIndianPhone(input)).toBe(expected);
  });

  it.each(['', '12345', '5876543210', '98765432101', 'abc9876543210', '+1 415 555 0100'])(
    'rejects %s',
    input => {
      expect(normalizeIndianPhone(input)).toBeNull();
    },
  );

  it('rejects null/undefined', () => {
    expect(normalizeIndianPhone(null)).toBeNull();
    expect(normalizeIndianPhone(undefined)).toBeNull();
  });

  it('formats for display', () => {
    expect(formatIndianPhone('919876543210')).toBe('+91 98765 43210');
  });
});

describe('buildLiveTripShareMessage', () => {
  const base = {
    senderRole: 'customer' as const,
    senderName: 'Ravi',
    counterpartyName: 'Suresh',
    pickup: 'Shivajinagar, Pune',
    destination: 'Hinjewadi Phase 1',
    date: '2026-12-20',
    time: '09:00 AM',
    statusLabel: 'Accepted',
  };

  it('includes a Google Maps pin when GPS is available', () => {
    const msg = buildLiveTripShareMessage({ ...base, lat: 18.5308, lng: 73.8475 });
    expect(msg).toContain('https://maps.google.com/?q=18.5308,73.8475');
    expect(msg).not.toContain('Live GPS unavailable');
    expect(msg).toContain('Customer Ravi');
    expect(msg).toContain('Driver: Suresh');
    expect(msg).toContain('Shivajinagar, Pune -> Hinjewadi Phase 1');
    expect(msg).toContain('2026-12-20 09:00 AM');
    expect(msg).toContain('Status: Accepted');
  });

  it('includes the live tracking link when provided, alongside or instead of the GPS pin', () => {
    const url = 'https://spare-driver-2df52.web.app/track.html?t=abc123';
    const withPin = buildLiveTripShareMessage({ ...base, lat: 18.5308, lng: 73.8475, liveTrackingUrl: url });
    expect(withPin).toContain(`Track live in real time: ${url}`);
    expect(withPin).toContain('https://maps.google.com/?q=18.5308,73.8475');
    expect(withPin.indexOf(url)).toBeLessThan(withPin.indexOf('maps.google.com'));

    const noGps = buildLiveTripShareMessage({ ...base, liveTrackingUrl: url });
    expect(noGps).toContain(url);
    expect(noGps).not.toContain('Live GPS unavailable');

    const without = buildLiveTripShareMessage({ ...base, lat: 18.5308, lng: 73.8475 });
    expect(without).not.toContain('track.html');
  });

  it('falls back to route-only text without GPS (missing or 0,0)', () => {
    for (const coords of [{}, { lat: null, lng: null }, { lat: 0, lng: 0 }, { lat: NaN, lng: 73 }]) {
      const msg = buildLiveTripShareMessage({ ...base, ...coords });
      expect(msg).toContain('Live GPS unavailable');
      expect(msg).not.toContain('maps.google.com');
      expect(msg).toContain('Shivajinagar, Pune');
    }
  });

  it('labels the counterparty as customer when a driver shares', () => {
    const msg = buildLiveTripShareMessage({
      senderRole: 'driver',
      senderName: 'Suresh',
      counterpartyName: 'Ravi',
      pickup: 'Kothrud',
    });
    expect(msg).toContain('Driver Suresh');
    expect(msg).toContain('Customer: Ravi');
    expect(msg).toContain('Kothrud -> As directed');
  });

  it('uses the provided translator with params', () => {
    const translate = jest.fn(
      (key: string, params?: Record<string, string | number>) =>
        `[${key}${params ? ':' + Object.values(params).join('|') : ''}]`,
    );
    const msg = buildLiveTripShareMessage({ ...base, lat: 1, lng: 2 }, translate);
    expect(msg).toContain('[safety_msgHeader]');
    expect(msg).toContain(`[safety_msgLiveLocation:${buildMapsPinUrl(1, 2)}]`);
  });
});

describe('deep link builders', () => {
  const message = 'Trip: A -> B & C';

  it('builds a WhatsApp url with normalised phone and encoded text', () => {
    expect(buildWhatsAppUrl('+91 98765 43210', message)).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent(message)}`,
    );
  });

  it('builds an SMS url with + prefix and encoded body', () => {
    expect(buildSmsUrl('9876543210', message)).toBe(
      `sms:+919876543210?body=${encodeURIComponent(message)}`,
    );
  });

  it('returns null for invalid phones', () => {
    expect(buildWhatsAppUrl('123', message)).toBeNull();
    expect(buildSmsUrl('', message)).toBeNull();
  });
});

describe('trusted contacts rules', () => {
  it(`allows at most ${MAX_TRUSTED_CONTACTS} contacts`, () => {
    let list: TrustedContact[] = [];
    for (const phone of ['9876543210', '9123456789']) {
      const res = addTrustedContact(list, { name: 'X', phone, relation: 'friend' });
      expect(res.ok).toBe(true);
      if (res.ok) {
        list = res.contacts;
      }
    }
    expect(list).toHaveLength(2);
    expect(addTrustedContact(list, { name: 'Y', phone: '9000000000', relation: 'other' })).toEqual({
      ok: false,
      reason: 'limit',
    });
  });

  it('rejects invalid name, invalid phone and duplicates', () => {
    const existing = [contact('919876543210')];
    expect(addTrustedContact([], { name: '  ', phone: '9876543210', relation: 'other' })).toEqual({
      ok: false,
      reason: 'invalid_name',
    });
    expect(addTrustedContact([], { name: 'A', phone: '12', relation: 'other' })).toEqual({
      ok: false,
      reason: 'invalid_phone',
    });
    expect(
      addTrustedContact(existing, { name: 'B', phone: '+91 98765 43210', relation: 'other' }),
    ).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('sanitizes stored data: drops junk, de-dupes, caps at max', () => {
    const out = sanitizeTrustedContacts([
      null,
      { name: 'A', phone: '9876543210', relation: 'spouse' },
      { name: 'A2', phone: '+919876543210' },
      { name: '', phone: '9123456789' },
      { name: 'B', phone: '9123456789', relation: 'bogus' },
      { name: 'C', phone: '9000000000' },
    ]);
    expect(out.map(c => c.phone)).toEqual(['919876543210', '919123456789']);
    expect(out[1].relation).toBe('other');
    expect(sanitizeTrustedContacts('nope')).toEqual([]);
  });
});

describe('trusted contacts persistence', () => {
  it('saves to Firestore and the local cache, then loads back', async () => {
    const res = await saveTrustedContacts('u1', [contact('919876543210')]);
    expect(res.synced).toBe(true);
    expect(mockStore.get('users/u1/private/trusted_contacts').contacts).toHaveLength(1);
    expect(mockStore.get('users/u1').trustedContacts).toBeUndefined();
    expect(mockCache.has(trustedContactsCacheKey('u1'))).toBe(true);
    expect(await loadTrustedContacts('u1')).toHaveLength(1);
  });

  it('moves a list from the old public field to the private document', async () => {
    mockStore.set('users/u9', { trustedContacts: [contact('919876543210')] });
    expect(await loadTrustedContacts('u9')).toHaveLength(1);
    expect(mockStore.get('users/u9').trustedContacts).toBeUndefined();
    expect(mockStore.get('users/u9/private/trusted_contacts').contacts).toHaveLength(1);
  });

  it('keeps the local cache when the Firestore write fails', async () => {
    mockUpdateShouldFail = true;
    const res = await saveTrustedContacts('u2', [contact('919123456789')]);
    expect(res.synced).toBe(false);
    expect(res.contacts).toHaveLength(1);
    expect(await loadTrustedContacts('u2')).toHaveLength(1);
  });

  it('returns an empty list without a user id', async () => {
    expect(await loadTrustedContacts(undefined)).toEqual([]);
  });
});
