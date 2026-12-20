jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    getItem: jest.fn(async (k: string) => (store.has(k) ? store.get(k)! : null)),
    setItem: jest.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    removeItem: jest.fn(async (k: string) => {
      store.delete(k);
    }),
  };
});

import * as Notifications from 'expo-notifications';
import { __resetLocalNotificationStateForTests } from '../src/utils/localNotificationService';
import {
  OTP_EXPIRY_MS,
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  getOtpResendSecondsLeft,
  invalidatePhoneOtp,
  isPhoneOtpVerified,
  normalizeIndianPhone,
  resetOtpSessions,
  sendRegistrationOtp,
  verifyRegistrationOtp,
} from '../src/utils/phoneOtpService';

const mockedNotifications = Notifications as jest.Mocked<typeof Notifications> & { __resetMock?: () => void };

const translate = (key: string, params?: Record<string, string | number>) =>
  params?.code !== undefined ? `${key}:${params.code}` : key;

const PHONE = '98765 43210';

function lastDeliveredCode(): string {
  const calls = (mockedNotifications.scheduleNotificationAsync as jest.Mock).mock.calls;
  const content = calls[calls.length - 1][0].content;
  const match = /(\d{6})/.exec(content.body);
  if (!match) throw new Error('no code in notification body');
  return match[1];
}

function wrongCodeFor(code: string): string {
  return code === '000000' ? '111111' : '000000';
}

describe('phoneOtpService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-12T10:00:00.000Z'));
    mockedNotifications.__resetMock?.();
    __resetLocalNotificationStateForTests();
    jest.clearAllMocks();
    resetOtpSessions();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('uses the agreed limits', () => {
    expect(OTP_LENGTH).toBe(6);
    expect(OTP_RESEND_COOLDOWN_MS).toBe(30_000);
    expect(OTP_EXPIRY_MS).toBe(5 * 60_000);
    expect(OTP_MAX_ATTEMPTS).toBe(5);
  });

  it('normalizes valid Indian numbers', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('9876543210');
    expect(normalizeIndianPhone('+91 98765-43210')).toBe('9876543210');
    expect(normalizeIndianPhone('919876543210')).toBe('9876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('9876543210');
  });

  it('rejects invalid numbers', async () => {
    for (const bad of ['', '12345', '5876543210', '98765432101', 'abcdefghij']) {
      expect(normalizeIndianPhone(bad)).toBeNull();
    }
    expect(normalizeIndianPhone(null)).toBeNull();
    const res = await sendRegistrationOtp('12345', translate);
    expect(res).toEqual({ ok: false, errorKey: 'otpErrorInvalidPhone' });
    expect(mockedNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('dispatches a 6-digit code via local notification', async () => {
    const res = await sendRegistrationOtp(PHONE, translate);
    expect(res).toMatchObject({ ok: true, normalizedPhone: '9876543210', deliveredVia: 'notification' });
    expect((res as any).fallbackCode).toBeUndefined();
    expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    const content = (mockedNotifications.scheduleNotificationAsync as jest.Mock).mock.calls[0][0].content;
    expect(content.title).toBe('otpNotificationTitle');
    expect(content.data).toEqual({ type: 'phone_otp' });
    expect(lastDeliveredCode()).toMatch(/^\d{6}$/);
  });

  it('enforces a 30 second resend cooldown', async () => {
    await sendRegistrationOtp(PHONE, translate);
    expect(getOtpResendSecondsLeft(PHONE)).toBe(30);

    jest.advanceTimersByTime(10_000);
    const blocked = await sendRegistrationOtp(PHONE, translate);
    expect(blocked).toEqual({ ok: false, errorKey: 'otpErrorCooldown', retryAfterSeconds: 20 });
    expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(20_000);
    expect(getOtpResendSecondsLeft(PHONE)).toBe(0);
    const again = await sendRegistrationOtp(PHONE, translate);
    expect(again.ok).toBe(true);
    expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  });

  it('expires codes after 5 minutes', async () => {
    await sendRegistrationOtp(PHONE, translate);
    const code = lastDeliveredCode();
    jest.advanceTimersByTime(OTP_EXPIRY_MS + 1);
    expect(verifyRegistrationOtp(PHONE, code)).toEqual({ ok: false, errorKey: 'otpErrorExpired' });
    expect(isPhoneOtpVerified(PHONE)).toBe(false);
  });

  it('locks the session after 5 wrong attempts', async () => {
    await sendRegistrationOtp(PHONE, translate);
    const code = lastDeliveredCode();
    const wrong = wrongCodeFor(code);
    for (let i = 1; i < OTP_MAX_ATTEMPTS; i += 1) {
      expect(verifyRegistrationOtp(PHONE, wrong)).toEqual({
        ok: false,
        errorKey: 'otpErrorWrongCode',
        attemptsLeft: OTP_MAX_ATTEMPTS - i,
      });
    }
    expect(verifyRegistrationOtp(PHONE, wrong)).toEqual({ ok: false, errorKey: 'otpErrorLocked', attemptsLeft: 0 });
    // Even the right code is refused once locked.
    expect(verifyRegistrationOtp(PHONE, code)).toMatchObject({ ok: false, errorKey: 'otpErrorLocked' });
    expect(isPhoneOtpVerified(PHONE)).toBe(false);
  });

  it('rejects malformed codes without consuming attempts', async () => {
    await sendRegistrationOtp(PHONE, translate);
    expect(verifyRegistrationOtp(PHONE, '123')).toEqual({ ok: false, errorKey: 'otpErrorInvalidCode' });
    expect(verifyRegistrationOtp('9999999999', '123456')).toEqual({ ok: false, errorKey: 'otpErrorNoSession' });
    expect(verifyRegistrationOtp(PHONE, lastDeliveredCode()).ok).toBe(true);
  });

  it('verifies the correct code and marks the number verified', async () => {
    await sendRegistrationOtp(PHONE, translate);
    const res = verifyRegistrationOtp('+91' + PHONE, lastDeliveredCode());
    expect(res).toEqual({ ok: true, normalizedPhone: '9876543210' });
    expect(isPhoneOtpVerified('9876543210')).toBe(true);
    // A used code cannot be replayed.
    expect(verifyRegistrationOtp(PHONE, '123456')).toEqual({ ok: false, errorKey: 'otpErrorNoSession' });
  });

  it('editing the phone invalidates verification but keeps the cooldown', async () => {
    await sendRegistrationOtp(PHONE, translate);
    verifyRegistrationOtp(PHONE, lastDeliveredCode());
    expect(isPhoneOtpVerified(PHONE)).toBe(true);

    invalidatePhoneOtp(PHONE);
    expect(isPhoneOtpVerified(PHONE)).toBe(false);
    expect(verifyRegistrationOtp(PHONE, '123456')).toEqual({ ok: false, errorKey: 'otpErrorNoSession' });
    expect(getOtpResendSecondsLeft(PHONE)).toBeGreaterThan(0);
    // A different number is never verified by the old one.
    expect(isPhoneOtpVerified('9123456789')).toBe(false);
  });

  it('falls back to an in-app code when notification permission is denied', async () => {
    (mockedNotifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    const res = await sendRegistrationOtp(PHONE, translate);
    expect(res).toMatchObject({ ok: true, deliveredVia: 'fallback' });
    expect((res as any).fallbackCode).toMatch(/^\d{6}$/);
    expect(mockedNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(verifyRegistrationOtp(PHONE, (res as any).fallbackCode).ok).toBe(true);
  });

  it('falls back when notification scheduling throws', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    (mockedNotifications.scheduleNotificationAsync as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    const res = await sendRegistrationOtp(PHONE, translate);
    expect(res).toMatchObject({ ok: true, deliveredVia: 'fallback' });
    expect((res as any).fallbackCode).toMatch(/^\d{6}$/);
    expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('configures handler and Android channels before requesting permission or scheduling on cold start', async () => {
    const { Platform } = require('react-native');
    const prevOS = Platform.OS;
    Platform.OS = 'android';
    try {
      const order: string[] = [];
      (mockedNotifications.setNotificationHandler as jest.Mock).mockImplementationOnce(() => {
        order.push('handler');
      });
      (mockedNotifications.setNotificationChannelAsync as jest.Mock).mockImplementation(async (id: string) => {
        order.push(`channel:${id}`);
        return null;
      });
      (mockedNotifications.getPermissionsAsync as jest.Mock).mockImplementationOnce(async () => {
        order.push('getPermissions');
        return { granted: false, status: 'undetermined', canAskAgain: true };
      });
      (mockedNotifications.requestPermissionsAsync as jest.Mock).mockImplementationOnce(async () => {
        order.push('requestPermissions');
        return { granted: true, status: 'granted', canAskAgain: true };
      });
      (mockedNotifications.scheduleNotificationAsync as jest.Mock).mockImplementationOnce(async () => {
        order.push('schedule');
        return 'notif-1';
      });

      const res = await sendRegistrationOtp(PHONE, translate);
      expect(res).toMatchObject({ ok: true, deliveredVia: 'notification' });

      const handlerIdx = order.indexOf('handler');
      const tripChannelIdx = order.indexOf('channel:trip-updates');
      const reqPermIdx = order.indexOf('requestPermissions');
      const scheduleIdx = order.indexOf('schedule');

      expect(handlerIdx).toBe(0);
      expect(tripChannelIdx).toBeGreaterThan(handlerIdx);
      expect(reqPermIdx).toBeGreaterThan(tripChannelIdx);
      expect(scheduleIdx).toBeGreaterThan(reqPermIdx);
      expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          trigger: { channelId: 'trip-updates' },
        })
      );
    } finally {
      Platform.OS = prevOS;
      (mockedNotifications.setNotificationChannelAsync as jest.Mock).mockImplementation(async () => null);
    }
  });
});
