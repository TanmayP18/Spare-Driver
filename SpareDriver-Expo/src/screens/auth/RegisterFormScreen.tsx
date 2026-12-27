import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View, StyleSheet, Pressable } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  CarFront,
  CheckCircle2,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  User,
  UserRound,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService, mapEmailAuthError } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { formatCurrency } from '../../utils/pricingUtils';
import { BusinessDocPicker } from '../../components/fleet/BusinessDocPicker';
import {
  BusinessDocType,
  MAX_COMPANY_FIELD_LENGTH,
  validateTravelCompanyOnboarding,
} from '../../utils/travelCompanyUtils';
import { useFocusEffect } from '@react-navigation/native';
import { AuthInput, AuthErrorBanner } from './LoginScreen';
import {
  OTP_LENGTH,
  getOtpResendSecondsLeft,
  invalidatePhoneOtp,
  isPhoneOtpVerified,
  normalizeIndianPhone,
  sendRegistrationOtp,
  verifyRegistrationOtp,
} from '../../utils/phoneOtpService';
import { createSubmitLock } from '../../utils/submitGuard';
import { hasNameLetter } from '../../utils/formatters';

const ROLE_LABEL_KEYS: Record<string, string> = {
  driver: 'driverLabel',
  travel_company: 'travelCompanyLabel',
};

type RegisterStep = 'contact' | 'driver' | 'company' | 'login';

const STEP_TITLE_KEYS: Record<RegisterStep, string> = {
  contact: 'regStepContact',
  driver: 'regStepDriver',
  company: 'regStepCompany',
  login: 'regStepLogin',
};

export const RegisterFormScreen = ({ route, navigation, pendingGoogleUser }: any) => {
  const { role } = route.params;
  const googleUser = route.params?.googleUser || pendingGoogleUser || null;
  const isProfileCompletion = Boolean(googleUser);
  const isGoogleConnected =
    googleUser?.authProvider === 'google' || (!googleUser?.authProvider && Boolean(route.params?.googleUser));
  const isDriver = role === 'driver';
  const isCompany = role === 'travel_company';

  // One short step at a time. Google sign-ups already have an email, so they skip the login step.
  const steps: RegisterStep[] = [
    'contact',
    ...(isDriver ? (['driver'] as const) : []),
    ...(isCompany ? (['company'] as const) : []),
    ...(isProfileCompletion ? [] : (['login'] as const)),
  ];
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLastStep = stepIndex >= steps.length - 1;
  const scrollRef = useRef<ScrollView>(null);

  const [fullName, setFullName] = useState(googleUser?.displayName || '');
  const [email, setEmail] = useState(googleUser?.email || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [experience, setExperience] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [cityArea, setCityArea] = useState('');
  const [fleetSize, setFleetSize] = useState('');
  const [docType, setDocType] = useState<BusinessDocType | null>(null);
  const [docPhotoUri, setDocPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    if (googleUser) {
      if (!fullName && googleUser.displayName) setFullName(googleUser.displayName);
      if (!email && googleUser.email) setEmail(googleUser.email);
    }
  }, [googleUser]);

  const [loading, setLoading] = useState(false);
  const submitLock = useRef(createSubmitLock()).current;
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const rateCard = useLiveRateCard();
  const { colors } = useAppTheme();

  // ── Mobile OTP verification ────────────────────────────────────────────
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const otpLock = useRef(createSubmitLock()).current;
  const [otpDeliveredVia, setOtpDeliveredVia] = useState<'notification' | 'fallback' | null>(null);
  const [otpFallbackCode, setOtpFallbackCode] = useState<string | null>(null);
  const [otpErrorText, setOtpErrorText] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [now, setNow] = useState(Date.now());

  const resendSecondsLeft = otpSent ? getOtpResendSecondsLeft(phone, now) : 0;
  const phoneIsValid = normalizeIndianPhone(phone) !== null;

  useEffect(() => {
    if (resendSecondsLeft <= 0) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [resendSecondsLeft > 0]);

  const handlePhoneChange = (text: string) => {
    const next = text.replace(/[^0-9]/g, '');
    if (next !== phone) {
      // Any edit to the number voids an earlier OTP / verification.
      invalidatePhoneOtp(phone);
      setPhoneVerified(false);
      setOtpSent(false);
      setOtpCode('');
      setOtpDeliveredVia(null);
      setOtpFallbackCode(null);
      setOtpErrorText('');
    }
    setPhone(next);
  };

  const handleSendOtp = async () => {
    setOtpErrorText('');
    if (!phoneIsValid) {
      setOtpErrorText(t('otpErrorInvalidPhone'));
      return;
    }
    try {
      if (!otpLock.acquire()) return;
      setOtpSending(true);
      try {
        const regCheck = await AuthService.checkPhoneRegistered(phone);
        if (regCheck.registered && regCheck.role) {
          const roleLabel = t(ROLE_LABEL_KEYS[regCheck.role] ?? 'customerLabel');
          setOtpErrorText(t('authErrorPhoneAlreadyRegistered', { role: roleLabel }));
          return;
        }
      } catch {
        // Proceed cleanly if offline/rule-unavailable; registration submit re-checks.
      }
      const result = await sendRegistrationOtp(phone, (key, params) => t(key as any, params as any));
      if (!result.ok) {
        setOtpErrorText(t(result.errorKey, { seconds: result.retryAfterSeconds ?? 0 }));
        return;
      }
      setOtpSent(true);
      setOtpCode('');
      setOtpDeliveredVia(result.deliveredVia);
      setOtpFallbackCode(result.fallbackCode ?? null);
      setNow(Date.now());
    } finally {
      otpLock.release();
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = () => {
    setOtpErrorText('');
    const result = verifyRegistrationOtp(phone, otpCode);
    if (result.ok) {
      setPhoneVerified(true);
      setOtpFallbackCode(null);
      setError('');
      return;
    }
    setOtpErrorText(t(result.errorKey, { attempts: result.attemptsLeft ?? 0 }));
  };

  const goToStep = (index: number) => {
    setError('');
    setStepIndex(index);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const goBack = () => (stepIndex > 0 ? goToStep(stepIndex - 1) : navigation.goBack());

  // The Android back button returns to the previous step instead of dropping the whole form.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (stepIndex === 0) return false;
        setError('');
        setStepIndex(stepIndex - 1);
        return true;
      });
      return () => sub.remove();
    }, [stepIndex]),
  );

  /** Error for the fields on screen, or null. handleRegister checks everything again on submit. */
  const getStepErrorKey = (): string | null => {
    if (step === 'contact') {
      if (!fullName.trim() || !phone) return 'fillAllRequired';
      if (!hasNameLetter(fullName)) return 'nameAlphaReq';
      if (!phoneVerified) return 'otpVerifyPhoneFirst';
    }
    if (step === 'driver') {
      const years = Number.parseInt(experience.trim(), 10);
      if (!Number.isFinite(years) || years < 0 || years > 60) return 'fillAllRequired';
    }
    if (step === 'company') {
      const check = validateTravelCompanyOnboarding({
        companyName,
        contactPersonName: fullName.trim(),
        cityArea,
        fleetSize: Number(fleetSize),
        docType,
        docPhotoUri,
      });
      if (!check.valid) return check.errorKey;
    }
    return null;
  };

  const handlePrimary = () => {
    if (isLastStep) {
      handleRegister();
      return;
    }
    const errorKey = getStepErrorKey();
    if (errorKey) {
      setError(t(errorKey));
      return;
    }
    goToStep(stepIndex + 1);
  };

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const mobileClean = phone.replace(/[^0-9]/g, '');

    if (!trimmedName || !cleanEmail || !phone || (!isProfileCompletion && (!password || !confirmPassword))) {
      setError(t('fillAllRequired'));
      return;
    }
    if (!hasNameLetter(trimmedName)) {
      setError(t('nameAlphaReq'));
      return;
    }
    if (mobileClean.length !== 10) {
      setError(t('invalidPhone10'));
      return;
    }
    if (!phoneVerified || !isPhoneOtpVerified(mobileClean)) {
      setError(t('otpVerifyPhoneFirst'));
      return;
    }

    if (!isProfileCompletion && password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }
    let parsedExp = 0;
    if (isDriver) {
      if (!experience.trim()) {
        setError(t('fillAllRequired'));
        return;
      }
      parsedExp = Number.parseInt(experience.trim(), 10);
      if (!Number.isFinite(parsedExp) || parsedExp < 0 || parsedExp > 60) {
        setError(t('fillAllRequired'));
        return;
      }
    }

    if (isCompany) {
      const check = validateTravelCompanyOnboarding({
        companyName,
        contactPersonName: trimmedName,
        cityArea,
        fleetSize: Number(fleetSize),
        docType,
        docPhotoUri,
      });
      if (!check.valid) {
        setError(t(check.errorKey));
        return;
      }
    }
    const roleData = isDriver
      ? { experience: parsedExp }
      : isCompany && docType && docPhotoUri
      ? {
          company: {
            companyName: companyName.trim(),
            contactPersonName: trimmedName,
            cityArea: cityArea.trim(),
            fleetSize: Number(fleetSize),
            docType,
            docPhotoUri,
          },
        }
      : {};

    try {
      if (!submitLock.acquire()) return;
      setLoading(true);
      setError('');

      if (isProfileCompletion) {
        await AuthService.completeGoogleRegistration(role, {
          fullName: trimmedName,
          phone: '+91' + mobileClean,
          phoneVerified: true,
          ...roleData,
        });
        return;
      }

      const data = {
        fullName: trimmedName,
        email: cleanEmail,
        phone: '+91' + mobileClean,
        phoneVerified: true,
        password,
        ...roleData,
      };

      if (isDriver) {
        await AuthService.registerDriver(data);
      } else if (isCompany) {
        await AuthService.registerTravelCompany(data);
      } else {
        await AuthService.registerCustomer(data);
      }
    } catch (e: any) {
      const mapped = mapEmailAuthError(e);
      if (e?.code === 'auth/phone-already-registered') {
        const roleLabel = t(ROLE_LABEL_KEYS[e?.existingRole] ?? 'customerLabel');
        setError(t('authErrorPhoneAlreadyRegistered', { role: roleLabel }));
      } else {
        setError(t(mapped.translationKey as any));
      }
    } finally {
      submitLock.release();
      setLoading(false);
    }
  };

  const RoleIcon = isDriver ? CarFront : isCompany ? Building2 : UserRound;
  const pillBg = isDriver ? colors.accentSoft : colors.primarySoft;
  const pillFg = isDriver ? colors.accentSoftText : colors.primarySoftText;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingContainer
        style={styles.container}
      >
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            style={[styles.backIcon, { backgroundColor: colors.surfaceSunken }]}
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </Pressable>
          <LanguageSelector compact />
        </View>

        <KeyboardAwareScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.rolePill, { backgroundColor: pillBg }]}>
            <RoleIcon size={16} color={pillFg} />
            <Text style={[styles.rolePillText, { color: pillFg }]}>
              {isDriver ? t('iAmDriver') : isCompany ? t('iAmTravelCompany') : t('iNeedDriver')}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isDriver
              ? t('createDriverAccount')
              : isCompany
              ? t('tcCreateAccount')
              : t('createCustomerAccount')}
          </Text>

          {steps.length > 1 ? (
            <View style={styles.progress} testID="register-progress">
              <View style={styles.progressBars}>
                {steps.map((key, i) => (
                  <View
                    key={key}
                    style={[
                      styles.progressBar,
                      { backgroundColor: i <= stepIndex ? colors.primary : colors.borderSubtle },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                {`${t('regStepOf', { current: stepIndex + 1, total: steps.length })} · ${t(STEP_TITLE_KEYS[step])}`}
              </Text>
            </View>
          ) : null}

          {isProfileCompletion && step === 'contact' && (
            <View style={[styles.infoCard, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
              <BadgeCheck size={20} color={colors.success} />
              <View style={styles.infoTextWrap}>
                <Text style={[styles.infoTitle, { color: colors.textPrimary }]}>
                  {isGoogleConnected ? t('completeGoogleProfileTitle') : t('completeAccountProfileTitle')}
                </Text>
                <Text style={[styles.infoBody, { color: colors.textSecondary }]}>
                  {isGoogleConnected ? t('completeGoogleProfileDesc') : t('completeAccountProfileDesc')}
                </Text>
                {email ? <Text style={[styles.infoBody, { color: colors.textPrimary }]}>{email}</Text> : null}
              </View>
            </View>
          )}

          <AuthErrorBanner message={error} />

          {step === 'contact' ? (
            <>
              <AuthInput
                label={isCompany ? t('tcContactName') : t('fullName')}
                icon={User}
                placeholder={t('exampleNamePlaceholder')}
                value={fullName}
                onChangeText={setFullName}
                autoComplete="name"
                textContentType="name"
              />
              <AuthInput
                label={t('mobileNumber')}
                icon={Phone}
                prefixText="+91"
                placeholder="9876543210"
                value={phone.replace(/^\+91/, '')}
                onChangeText={handlePhoneChange}
                keyboardType="phone-pad"
                maxLength={10}
                testID="register-phone-input"
              />

              <View
                testID="register-otp-section"
                style={[styles.otpCard, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}
              >
                {phoneVerified ? (
                  <View
                    testID="register-phone-verified-pill"
                    style={[styles.verifiedPill, { backgroundColor: colors.successSoft }]}
                  >
                    <CheckCircle2 size={16} color={colors.successSoftText} />
                    <Text style={[styles.verifiedPillText, { color: colors.successSoftText }]}>
                      {t('otpVerifiedPill')}
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.otpHeader}>
                      <ShieldCheck size={18} color={colors.primarySoftText} />
                      <Text style={[styles.otpTitle, { color: colors.textPrimary }]}>{t('otpSectionTitle')}</Text>
                    </View>
                    <Text style={[styles.otpSub, { color: colors.textSecondary }]}>{t('otpSectionSub')}</Text>

                    <PrimaryButton
                      title={
                        !otpSent
                          ? t('otpSendCta')
                          : resendSecondsLeft > 0
                            ? t('otpResendIn', { seconds: resendSecondsLeft })
                            : t('otpResendCta')
                      }
                      onPress={handleSendOtp}
                      loading={otpSending}
                      disabled={otpSending || !phoneIsValid || resendSecondsLeft > 0}
                      variant="outline"
                      size="md"
                      icon={Send}
                      fullWidth
                      testID="register-send-otp"
                    />

                    {otpSent && otpDeliveredVia === 'notification' ? (
                      <View style={[styles.otpNotice, { backgroundColor: colors.infoSoft }]}>
                        <Bell size={16} color={colors.infoSoftText} />
                        <Text style={[styles.otpNoticeText, { color: colors.infoSoftText }]}>{t('otpHintNotification')}</Text>
                      </View>
                    ) : null}

                    {otpSent && otpDeliveredVia === 'fallback' && otpFallbackCode ? (
                      <View testID="register-otp-fallback" style={[styles.otpNotice, { backgroundColor: colors.warningSoft }]}>
                        <Info size={16} color={colors.warningSoftText} />
                        <Text style={[styles.otpNoticeText, { color: colors.warningSoftText }]}>
                          {t('otpFallbackNotice', { code: otpFallbackCode })}
                        </Text>
                      </View>
                    ) : null}

                    {otpSent ? (
                      <>
                        <Text style={[styles.otpLabel, { color: colors.textSecondary }]}>{t('otpCodeLabel')}</Text>
                        <View
                          style={[
                            styles.otpInputRow,
                            { backgroundColor: colors.inputBackground, borderColor: colors.borderSubtle },
                          ]}
                        >
                          <KeyRound size={20} color={colors.textSecondary} />
                          <TextInput
                            testID="register-otp-input"
                            value={otpCode}
                            onChangeText={text => setOtpCode(text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))}
                            keyboardType="number-pad"
                            maxLength={OTP_LENGTH}
                            placeholder={t('otpCodePlaceholder')}
                            placeholderTextColor={colors.inputPlaceholder}
                            accessibilityLabel={t('otpCodeLabel')}
                            textContentType="oneTimeCode"
                            autoComplete="sms-otp"
                            returnKeyType="done"
                            onSubmitEditing={handleVerifyOtp}
                            style={[styles.otpInput, theme.tabularNums, { color: colors.inputText }]}
                          />
                        </View>
                        <PrimaryButton
                          title={t('otpVerifyCta')}
                          onPress={handleVerifyOtp}
                          disabled={otpCode.length !== OTP_LENGTH}
                          size="md"
                          icon={CheckCircle2}
                          fullWidth
                          testID="register-verify-otp"
                        />
                      </>
                    ) : null}

                    {otpErrorText ? (
                      <View style={styles.otpErrorRow}>
                        <AlertCircle size={16} color={colors.danger} />
                        <Text style={[styles.otpErrorText, { color: colors.danger }]}>{otpErrorText}</Text>
                      </View>
                    ) : null}
                  </>
                )}
              </View>
            </>
          ) : null}

          {step === 'driver' && (
            <>
              <AuthInput
                label={t('yearsOfExp')}
                icon={Briefcase}
                placeholder={t('exampleYearsPlaceholder')}
                value={experience}
                onChangeText={setExperience}
                keyboardType="numeric"
              />
              <View style={[styles.infoCard, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
                <Info size={20} color={colors.primarySoftText} />
                <View style={styles.infoTextWrap}>
                  <Text style={[styles.infoTitle, { color: colors.textPrimary }]}>
                    {t('platformStandardRatesApply')}
                  </Text>
                  <Text style={[styles.infoBody, { color: colors.textSecondary }]}>
                    {t('platformStandardRatesSummary', {
                      local: formatCurrency(rateCard.dailyRateLocal),
                      outstation: formatCurrency(rateCard.dailyRateOutstation),
                      food: formatCurrency(rateCard.foodAllowancePerDay),
                      hours: rateCard.standardDutyHours,
                    })}
                  </Text>
                  <Text style={[styles.infoNote, { color: colors.textSecondary }]}>
                    {t('allDriversStandardRatesNote')}
                  </Text>
                </View>
              </View>
            </>
          )}

          {step === 'company' && (
            <>
                <AuthInput
                label={t('tcCompanyName')}
                icon={Building2}
                placeholder={t('tcCompanyPlaceholder')}
                value={companyName}
                onChangeText={setCompanyName}
                maxLength={MAX_COMPANY_FIELD_LENGTH}
                testID="register-company-name"
              />
              <AuthInput
                label={t('tcCity')}
                icon={MapPin}
                placeholder={t('tcCityPlaceholder')}
                value={cityArea}
                onChangeText={setCityArea}
                maxLength={MAX_COMPANY_FIELD_LENGTH}
                testID="register-company-city"
              />
              <AuthInput
                label={t('tcFleetSize')}
                icon={CarFront}
                placeholder="10"
                value={fleetSize}
                onChangeText={(text) => setFleetSize(text.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                maxLength={4}
                testID="register-company-fleet"
              />
              <BusinessDocPicker
                docType={docType}
                photoUri={docPhotoUri}
                onChangeType={setDocType}
                onChangePhoto={setDocPhotoUri}
              />
            </>
          )}

          {step === 'login' && (
            <>
              <AuthInput
                label={t('email')}
                icon={Mail}
                placeholder={t('exampleEmailPlaceholder')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
              />
              <AuthInput
                label={t('password')}
                icon={Lock}
                secureToggle
                placeholder={t('enterPassword')}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
              />
              <AuthInput
                label={t('confirmPassword')}
                icon={Lock}
                secureToggle
                placeholder={t('confirmPassword')}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
              />
            </>
          )}

          <PrimaryButton
            title={
              loading
                ? t('loading')
                : !isLastStep
                ? t('uxContinue')
                : isProfileCompletion
                ? t('finishSetup')
                : t('signUp')
            }
            onPress={handlePrimary}
            loading={loading}
            disabled={loading || !phoneVerified}
            size="lg"
            fullWidth
            style={styles.btn}
            testID="register-primary"
          />

        </KeyboardAwareScrollView>
      </KeyboardAvoidingContainer>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginBottom: theme.spacing.md },
  progressBars: { flexDirection: 'row', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  progressBar: { flex: 1, height: 4, borderRadius: theme.radii.pill },
  progressText: { ...theme.typography.label },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  backIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.xl },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm + theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    marginBottom: theme.spacing.sm,
  },
  rolePillText: { ...theme.typography.label },
  title: { ...theme.typography.title, marginBottom: theme.spacing.lg },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  infoTextWrap: { flex: 1 },
  infoTitle: { ...theme.typography.label, marginBottom: theme.spacing.xxs },
  infoBody: { ...theme.typography.small },
  infoNote: { ...theme.typography.micro, fontStyle: 'italic', marginTop: theme.spacing.xs },
  btn: { marginTop: theme.spacing.sm },
  otpCard: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  otpHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  otpTitle: { ...theme.typography.label, flex: 1 },
  otpSub: { ...theme.typography.small },
  otpNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.sm,
  },
  otpNoticeText: { ...theme.typography.small, flex: 1 },
  otpLabel: { ...theme.typography.label },
  otpInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: 52,
  },
  otpInput: { ...theme.typography.heading, flex: 1, letterSpacing: 6, paddingVertical: theme.spacing.sm },
  otpErrorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs },
  otpErrorText: { ...theme.typography.small, flex: 1 },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm + theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  verifiedPillText: { ...theme.typography.label },
});
