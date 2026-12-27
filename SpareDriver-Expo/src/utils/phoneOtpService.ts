/**
 * Mobile-number OTP verification used during registration.
 *
 * Delivery today is a local heads-up notification (expo-notifications on the
 * 'trip-updates' channel), with an on-screen fallback when the user has denied
 * notification permission. Sessions live in memory only and never leave the
 * device.
 *
 * PROVIDER SWAP: moving to Firebase Phone Auth (signInWithPhoneNumber /
 * PhoneAuthProvider) or an SMS gateway such as MSG91 only requires changes
 * inside this file: replace the body of `deliverCode` (and, for Firebase,
 * delegate `verifyRegistrationOtp` to `confirmationResult.confirm(code)`).
 * The exported API and result shapes consumed by RegisterFormScreen stay the
 * same.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { toText } from './formatters';
import {
  NOTIFICATION_CHANNELS,
  configureNotificationHandler,
  ensureNotificationChannels,
  ensureNotificationPermissions,
} from './localNotificationService';

export const OTP_LENGTH = 6;
export const OTP_EXPIRY_MS = 5 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export type OtpTranslate = (key: string, params?: Record<string, string | number>) => string;

export type OtpErrorKey =
  | 'otpErrorInvalidPhone'
  | 'otpErrorCooldown'
  | 'otpErrorNoSession'
  | 'otpErrorExpired'
  | 'otpErrorInvalidCode'
  | 'otpErrorWrongCode'
  | 'otpErrorLocked';

export type SendOtpResult =
  | {
      ok: true;
      normalizedPhone: string;
      deliveredVia: 'notification' | 'fallback';
      /** Only present when the notification could not be shown (permission denied / delivery failed). */
      fallbackCode?: string;
      expiresAt: number;
    }
  | { ok: false; errorKey: OtpErrorKey; retryAfterSeconds?: number };

export type VerifyOtpResult =
  | { ok: true; normalizedPhone: string }
  | { ok: false; errorKey: OtpErrorKey; attemptsLeft?: number };

type OtpSession = {
  code: string;
  sentAt: number;
  expiresAt: number;
  attempts: number;
  locked: boolean;
};

const sessions = new Map<string, OtpSession>();
const lastSentAt = new Map<string, number>();
const verifiedPhones = new Set<string>();

/**
 * Normalises an Indian mobile number to its 10 local digits. Accepts an
 * optional +91 / 91 / 0 prefix plus spaces or dashes. Returns null when the
 * result is not a valid Indian mobile number (must start with 6-9).
 */
export function normalizeIndianPhone(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function generateCode(): string {
  // 100000–999999 inclusive, always exactly OTP_LENGTH digits.
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Seconds until another code may be sent for this number (0 = allowed now). */
export function getOtpResendSecondsLeft(rawPhone: string, now: number = Date.now()): number {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) return 0;
  const sent = lastSentAt.get(phone);
  if (!sent) return 0;
  const remaining = sent + OTP_RESEND_COOLDOWN_MS - now;
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

async function deliverCode(code: string, translate: OtpTranslate): Promise<boolean> {
  // Always ensure the foreground handler and Android MAX channel exist before
  // requesting POST_NOTIFICATIONS or scheduling on a fresh logged-out install.
  configureNotificationHandler();
  await ensureNotificationChannels();
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: translate('otpNotificationTitle'),
        body: translate('otpNotificationBody', { code }),
        data: { type: 'phone_otp' },
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.tripUpdates } : null,
    });
    return true;
  } catch (e) {
    console.warn('[PhoneOtp] notification delivery failed', e);
    return false;
  }
}

export async function sendRegistrationOtp(rawPhone: string, translate: OtpTranslate): Promise<SendOtpResult> {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) return { ok: false, errorKey: 'otpErrorInvalidPhone' };

  const now = Date.now();
  const wait = getOtpResendSecondsLeft(phone, now);
  if (wait > 0) return { ok: false, errorKey: 'otpErrorCooldown', retryAfterSeconds: wait };

  const code = generateCode();
  const session: OtpSession = { code, sentAt: now, expiresAt: now + OTP_EXPIRY_MS, attempts: 0, locked: false };
  sessions.set(phone, session);
  lastSentAt.set(phone, now);
  verifiedPhones.delete(phone);

  const delivered = await deliverCode(code, translate);
  if (delivered) {
    return { ok: true, normalizedPhone: phone, deliveredVia: 'notification', expiresAt: session.expiresAt };
  }
  return { ok: true, normalizedPhone: phone, deliveredVia: 'fallback', fallbackCode: code, expiresAt: session.expiresAt };
}

export function verifyRegistrationOtp(rawPhone: string, rawCode: string): VerifyOtpResult {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) return { ok: false, errorKey: 'otpErrorInvalidPhone' };

  const session = sessions.get(phone);
  if (!session) return { ok: false, errorKey: 'otpErrorNoSession' };
  if (session.locked || session.attempts >= OTP_MAX_ATTEMPTS) {
    session.locked = true;
    return { ok: false, errorKey: 'otpErrorLocked', attemptsLeft: 0 };
  }
  if (Date.now() > session.expiresAt) {
    sessions.delete(phone);
    return { ok: false, errorKey: 'otpErrorExpired' };
  }

  const code = toText(rawCode).replace(/[^0-9]/g, '');
  if (code.length !== OTP_LENGTH) return { ok: false, errorKey: 'otpErrorInvalidCode' };

  if (code === session.code) {
    sessions.delete(phone);
    verifiedPhones.add(phone);
    return { ok: true, normalizedPhone: phone };
  }

  session.attempts += 1;
  const attemptsLeft = OTP_MAX_ATTEMPTS - session.attempts;
  if (attemptsLeft <= 0) {
    session.locked = true;
    return { ok: false, errorKey: 'otpErrorLocked', attemptsLeft: 0 };
  }
  return { ok: false, errorKey: 'otpErrorWrongCode', attemptsLeft };
}

export function isPhoneOtpVerified(rawPhone: string): boolean {
  const phone = normalizeIndianPhone(rawPhone);
  return !!phone && verifiedPhones.has(phone);
}

/** Drops verification for a number (e.g. after the user edits it). */
export function invalidatePhoneOtp(rawPhone: string): void {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) return;
  verifiedPhones.delete(phone);
  sessions.delete(phone);
}

/** Clears every session, cooldown and verified number. Used by tests and logout. */
export function resetOtpSessions(): void {
  sessions.clear();
  lastSentAt.clear();
  verifiedPhones.clear();
}
