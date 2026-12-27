import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyRound, Mail, CheckCircle2, Info, AlertCircle, LogIn } from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { AUTH_HERO_OVERLAP, AuthHero } from '../../components/AuthHero';
import { AuthService } from '../../services/authService';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthInput, AuthErrorBanner } from './LoginScreen';
import {
  getResendSecondsLeft,
  getResetEmailValidationKey,
  mapPasswordResetError,
  normalizeResetEmail,
} from '../../utils/forgotPasswordUtils';

const STEP_KEYS = ['s1ForgotStep1', 's1ForgotStep2', 's1ForgotStep3'] as const;

export const ForgotPasswordScreen = ({ navigation, route }: any) => {
  const initialEmail = typeof route?.params?.email === 'string' ? route.params.email : '';
  const [email, setEmail] = useState<string>(initialEmail);
  const [loading, setLoading] = useState(false);
  const [fieldErrorKey, setFieldErrorKey] = useState<string | null>(null);
  const [sendErrorKey, setSendErrorKey] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(Date.now());

  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const secondsLeft = useMemo(() => getResendSecondsLeft(lastSentAt, now), [lastSentAt, now]);

  useEffect(() => {
    if (!lastSentAt) {
      return undefined;
    }
    const timer = setInterval(() => {
      const tick = Date.now();
      setNow(tick);
      if (getResendSecondsLeft(lastSentAt, tick) === 0) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lastSentAt]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrorKey) {
      setFieldErrorKey(null);
    }
    if (sendErrorKey) {
      setSendErrorKey(null);
    }
  };

  const handleReset = async () => {
    if (loading || secondsLeft > 0) {
      return;
    }
    const cleanEmail = normalizeResetEmail(email);
    const validationKey = getResetEmailValidationKey(cleanEmail);
    if (validationKey) {
      setFieldErrorKey(validationKey);
      return;
    }

    setLoading(true);
    setFieldErrorKey(null);
    setSendErrorKey(null);
    try {
      await AuthService.resetPassword(cleanEmail);
      markSent(cleanEmail);
    } catch (e: any) {
      const key = mapPasswordResetError(e);
      if (key === null) {
        // Enumeration-safe: an unknown account looks exactly like a successful send.
        markSent(cleanEmail);
      } else if (key === 'forgotErrorInvalidEmail' || key === 'forgotErrorMissingEmail') {
        setFieldErrorKey(key);
      } else {
        setSendErrorKey(key);
      }
    } finally {
      setLoading(false);
    }
  };

  const markSent = (cleanEmail: string) => {
    const sentAt = Date.now();
    setEmail(cleanEmail);
    setSentTo(cleanEmail);
    setLastSentAt(sentAt);
    setNow(sentAt);
  };

  const goToLogin = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  const submitTitle = sentTo
    ? secondsLeft > 0
      ? t('forgotResendIn', { seconds: secondsLeft })
      : t('forgotResendLink')
    : t('sendResetLink');

  return (
    <KeyboardAvoidingContainer style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + theme.spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthHero
          icon={KeyRound}
          title={t('resetPassword')}
          subtitle={t('resetPasswordSub')}
          onBack={goToLogin}
          backLabel={t('backToLogin')}
        />

        <AppCard variant="elevated" padding="lg" style={styles.card}>
          <AuthErrorBanner message={sendErrorKey ? t(sendErrorKey) : ''} />

          {sentTo ? (
            <AppCard variant="tinted" padding="md" style={styles.successCard}>
              <View style={styles.successRow} accessibilityLiveRegion="polite" testID="forgot-success-card">
                <View style={[styles.successIcon, { backgroundColor: colors.successSoft }]}>
                  <CheckCircle2 size={24} color={colors.successSoftText} />
                </View>
                <View style={styles.successTextWrap}>
                  <Text style={[styles.successTitle, { color: colors.textPrimary }]}>{t('authV2_checkInbox')}</Text>
                  <Text style={[styles.successBody, { color: colors.textSecondary }]}>
                    {t('forgotSuccessBody', { email: sentTo })}
                  </Text>
                </View>
              </View>
              <View style={[styles.spamRow, { backgroundColor: colors.infoSoft }]}>
                <Info size={16} color={colors.infoSoftText} />
                <Text style={[styles.spamText, { color: colors.infoSoftText }]}>{t('forgotSpamReminder')}</Text>
              </View>
            </AppCard>
          ) : null}

          <AuthInput
            label={t('email')}
            icon={Mail}
            placeholder={t('exampleEmailPlaceholder')}
            value={email}
            onChangeText={handleEmailChange}
            onSubmitEditing={handleReset}
            returnKeyType="send"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            testID="forgot-email-input"
          />
          {fieldErrorKey ? (
            <View style={styles.fieldErrorRow} accessibilityLiveRegion="polite">
              <AlertCircle size={16} color={colors.danger} />
              <Text style={[styles.fieldErrorText, { color: colors.danger }]}>{t(fieldErrorKey)}</Text>
            </View>
          ) : null}

          <PrimaryButton
            title={submitTitle}
            onPress={handleReset}
            loading={loading}
            disabled={loading || secondsLeft > 0}
            variant={sentTo ? 'outline' : 'primary'}
            size="lg"
            fullWidth
            style={styles.submitBtn}
          />

          {sentTo ? (
            <PrimaryButton
              title={t('backToLogin')}
              onPress={goToLogin}
              icon={LogIn}
              size="lg"
              fullWidth
              style={styles.backBtn}
            />
          ) : (
            <Pressable
              onPress={goToLogin}
              hitSlop={theme.hitSlop}
              accessibilityRole="link"
              style={styles.backLink}
            >
              <Text style={[styles.linkText, { color: colors.primarySoftText }]}>{t('backToLogin')}</Text>
            </Pressable>
          )}
        </AppCard>

        {/* What happens next, for someone who has never reset a password. */}
        <View style={styles.steps}>
          {STEP_KEYS.map((key, i) => {
            const done = i === 0 && Boolean(sentTo);
            return (
              <View key={key} style={styles.stepRow}>
                <View style={[styles.stepDot, { backgroundColor: done ? colors.successSoft : colors.primarySoft }]}>
                  {done ? (
                    <CheckCircle2 size={16} color={colors.successSoftText} />
                  ) : (
                    <Text style={[styles.stepNumber, { color: colors.primarySoftText }]}>{i + 1}</Text>
                  )}
                </View>
                <Text style={[styles.stepText, { color: colors.textSecondary }]}>{t(key)}</Text>
              </View>
            );
          })}
        </View>
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1 },
  card: { marginTop: -AUTH_HERO_OVERLAP, marginHorizontal: theme.spacing.md },
  steps: { marginTop: theme.spacing.lg, marginHorizontal: theme.spacing.lg, gap: theme.spacing.md },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumber: { ...theme.typography.label },
  stepText: { ...theme.typography.bodyMd, flex: 1 },
  successCard: { marginBottom: theme.spacing.md },
  successRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  successIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTextWrap: { flex: 1 },
  successTitle: { ...theme.typography.subheading },
  successBody: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  spamRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  spamText: { ...theme.typography.small, flex: 1 },
  fieldErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: -theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  fieldErrorText: { ...theme.typography.small, flex: 1 },
  submitBtn: { marginTop: theme.spacing.sm },
  backBtn: { marginTop: theme.spacing.md },
  backLink: { alignSelf: 'center', marginTop: theme.spacing.lg, paddingVertical: theme.spacing.xs },
  linkText: { ...theme.typography.label },
});
