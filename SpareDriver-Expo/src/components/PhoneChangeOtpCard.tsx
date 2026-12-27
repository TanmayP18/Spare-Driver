import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AlertCircle, CheckCircle2, Info, Send, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { AuthService } from '../services/authService';
import { theme } from '../theme';
import {
  OTP_LENGTH,
  getOtpResendSecondsLeft,
  sendRegistrationOtp,
  verifyRegistrationOtp,
} from '../utils/phoneOtpService';
import { createSubmitLock } from '../utils/submitGuard';
import { AppText as Text } from './AppText';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

const ROLE_LABEL_KEYS: Record<string, string> = {
  driver: 'driverLabel',
  travel_company: 'travelCompanyLabel',
};

interface PhoneChangeOtpCardProps {
  /** Ten valid digits. Give the card a `key` of the same digits so a new number starts afresh. */
  phone: string;
  onVerified: () => void;
}

/** Proves a new number belongs to the customer, so the "phone verified" badge stays true. */
export const PhoneChangeOtpCard: React.FC<PhoneChangeOtpCardProps> = ({ phone, onVerified }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const lock = useRef(createSubmitLock()).current;
  const secondsLeft = sent ? getOtpResendSecondsLeft(phone, now) : 0;
  const counting = secondsLeft > 0;

  useEffect(() => {
    if (!counting) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [counting]);

  const send = async () => {
    if (!lock.acquire()) return;
    setSending(true);
    setError('');
    try {
      const existing = await AuthService.checkPhoneRegistered(phone).catch(() => null);
      if (existing?.registered && existing.role) {
        setError(t('authErrorPhoneAlreadyRegistered', { role: t(ROLE_LABEL_KEYS[existing.role] ?? 'customerLabel') }));
        return;
      }
      const result = await sendRegistrationOtp(phone, (key, params) => t(key, params));
      if (!result.ok) {
        setError(t(result.errorKey, { seconds: result.retryAfterSeconds ?? 0 }));
        return;
      }
      setSent(true);
      setCode('');
      setNow(Date.now());
      setNotice(
        result.fallbackCode ? t('otpFallbackNotice', { code: result.fallbackCode }) : t('otpHintNotification'),
      );
    } finally {
      lock.release();
      setSending(false);
    }
  };

  const verify = () => {
    const result = verifyRegistrationOtp(phone, code);
    if (result.ok) onVerified();
    else setError(t(result.errorKey, { attempts: result.attemptsLeft ?? 0 }));
  };

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}
      testID="phone-change-otp"
    >
      <View style={styles.row}>
        <ShieldCheck size={18} color={colors.primarySoftText} />
        <Text style={[styles.text, { color: colors.textPrimary }]}>{t('s1PhoneChanged')}</Text>
      </View>
      <PrimaryButton
        title={
          !sent ? t('otpSendCta') : secondsLeft > 0 ? t('otpResendIn', { seconds: secondsLeft }) : t('otpResendCta')
        }
        icon={Send}
        variant="outline"
        onPress={send}
        loading={sending}
        disabled={sending || secondsLeft > 0}
        fullWidth
        testID="phone-change-send"
      />
      {notice ? (
        <View style={[styles.row, styles.notice, { backgroundColor: colors.infoSoft }]}>
          <Info size={16} color={colors.infoSoftText} />
          <Text style={[styles.text, { color: colors.infoSoftText }]}>{notice}</Text>
        </View>
      ) : null}
      {sent ? (
        <>
          <FormInput
            label={t('otpCodeLabel')}
            value={code}
            onChangeText={(text) => setCode(text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))}
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            placeholder={t('otpCodePlaceholder')}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            testID="phone-change-code"
          />
          <PrimaryButton
            title={t('otpVerifyCta')}
            icon={CheckCircle2}
            onPress={verify}
            disabled={code.length !== OTP_LENGTH}
            fullWidth
            testID="phone-change-verify"
          />
        </>
      ) : null}
      {error ? (
        <View style={styles.row} accessibilityLiveRegion="polite">
          <AlertCircle size={16} color={colors.danger} />
          <Text style={[styles.text, { color: colors.danger }]}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  notice: { padding: theme.spacing.sm, borderRadius: theme.radii.sm },
  text: { ...theme.typography.small, flex: 1 },
});
