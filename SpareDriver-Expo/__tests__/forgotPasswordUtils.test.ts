import {
  RESET_RESEND_COOLDOWN_MS,
  getResendSecondsLeft,
  getResetEmailValidationKey,
  isValidResetEmail,
  mapPasswordResetError,
  normalizeResetEmail,
} from '../src/utils/forgotPasswordUtils';
import { translations } from '../src/i18n/translations';

describe('forgot password utils', () => {
  it('trims and lowercases the email', () => {
    expect(normalizeResetEmail('  User@Example.COM \n')).toBe('user@example.com');
    expect(normalizeResetEmail(null)).toBe('');
    expect(normalizeResetEmail(undefined)).toBe('');
  });

  it('accepts valid emails, including padded/uppercase input', () => {
    expect(isValidResetEmail('a@b.co')).toBe(true);
    expect(isValidResetEmail('first.last+tag@mail.example.in')).toBe(true);
    expect(isValidResetEmail('  Driver@Gmail.com  ')).toBe(true);
  });

  it('rejects malformed emails', () => {
    for (const bad of ['', '   ', 'plain', 'a@', '@b.com', 'a@b', 'a b@c.com', 'a@b..com', 'a..b@c.com', 'a@b.c']) {
      expect(isValidResetEmail(bad)).toBe(false);
    }
    expect(isValidResetEmail(`${'a'.repeat(250)}@b.com`)).toBe(false);
  });

  it('returns inline validation keys', () => {
    expect(getResetEmailValidationKey('')).toBe('forgotErrorMissingEmail');
    expect(getResetEmailValidationKey('   ')).toBe('forgotErrorMissingEmail');
    expect(getResetEmailValidationKey('nope')).toBe('forgotErrorInvalidEmail');
    expect(getResetEmailValidationKey('ok@example.com')).toBeNull();
  });

  it('maps Firebase error codes to localized keys', () => {
    expect(mapPasswordResetError({ code: 'auth/invalid-email' })).toBe('forgotErrorInvalidEmail');
    expect(mapPasswordResetError({ code: 'auth/missing-email' })).toBe('forgotErrorMissingEmail');
    expect(mapPasswordResetError('auth/too-many-requests')).toBe('forgotErrorTooManyRequests');
    expect(mapPasswordResetError({ code: 'auth/network-request-failed' })).toBe('forgotErrorNetwork');
    expect(mapPasswordResetError(new Error('boom'))).toBe('forgotErrorGeneric');
    expect(mapPasswordResetError(null)).toBe('forgotErrorGeneric');
  });

  it('treats user-not-found as success (enumeration safe)', () => {
    expect(mapPasswordResetError({ code: 'auth/user-not-found' })).toBeNull();
  });

  it('every mapped key is translated in en, mr and hi', () => {
    const keys = [
      'forgotErrorMissingEmail',
      'forgotErrorInvalidEmail',
      'forgotErrorTooManyRequests',
      'forgotErrorNetwork',
      'forgotErrorGeneric',
      'forgotSuccessBody',
      'forgotSpamReminder',
      'forgotResendIn',
      'forgotResendLink',
    ];
    for (const key of keys) {
      for (const lang of ['en', 'mr', 'hi'] as const) {
        expect((translations as any)[key]?.[lang]).toBeTruthy();
      }
    }
    expect((translations as any).forgotSuccessBody.en).toContain('{email}');
    expect((translations as any).forgotResendIn.en).toContain('{seconds}');
  });

  it('enforces a 30 second resend cooldown', () => {
    expect(RESET_RESEND_COOLDOWN_MS).toBe(30000);
    const sent = 1_000_000;
    expect(getResendSecondsLeft(null, sent)).toBe(0);
    expect(getResendSecondsLeft(sent, sent)).toBe(30);
    expect(getResendSecondsLeft(sent, sent + 500)).toBe(30);
    expect(getResendSecondsLeft(sent, sent + 29_001)).toBe(1);
    expect(getResendSecondsLeft(sent, sent + 30_000)).toBe(0);
    expect(getResendSecondsLeft(sent, sent + 60_000)).toBe(0);
  });
});
