import {
  isDriverVerifiedForPayouts,
  isValidIndianUpiId,
  maskUpiId,
  normalizeUpiId,
} from '../src/utils/upiUtils';

describe('upiUtils', () => {
  it.each(['ramesh.p@okaxis', '9876543210@ybl', 'tanmay-1@paytm'])('accepts %s', (id) => {
    expect(isValidIndianUpiId(id)).toBe(true);
  });

  it.each([
    ['spaces', 'ramesh p@okaxis'],
    ['missing @', 'rameshokaxis'],
    ['double dots', 'ramesh..p@okaxis'],
    ['empty', ''],
    ['whitespace only', '   '],
    ['null', null],
    ['undefined', undefined],
    ['bank with digits', 'ramesh@ok4xis'],
    ['two @', 'a@b@ybl'],
  ])('rejects %s', (_label, id) => {
    expect(isValidIndianUpiId(id as any)).toBe(false);
  });

  it('normalizes case and surrounding whitespace', () => {
    expect(normalizeUpiId('  Ramesh.P@OKAXIS ')).toBe('ramesh.p@okaxis');
    expect(isValidIndianUpiId('  Ramesh.P@OKAXIS ')).toBe(true);
  });

  it('gates payouts on verification only', () => {
    expect(isDriverVerifiedForPayouts({ verificationStatus: 'verified' })).toBe(true);
    expect(isDriverVerifiedForPayouts({ isVerified: true })).toBe(true);
    expect(isDriverVerifiedForPayouts({ verificationStatus: 'pending' })).toBe(false);
    expect(isDriverVerifiedForPayouts(null)).toBe(false);
  });

  it('masks the handle but keeps the bank', () => {
    const masked = maskUpiId('ramesh.p@okaxis');
    expect(masked.endsWith('@okaxis')).toBe(true);
    expect(masked).not.toContain('ramesh.p');
    expect(maskUpiId('')).toBe('');
  });
});
