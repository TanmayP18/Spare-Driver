import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, BadgeCheck, Briefcase, CarFront, Info, Lock, Mail, Phone, User, UserRound } from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService, mapEmailAuthError } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthInput, AuthErrorBanner } from './LoginScreen';

export const RegisterFormScreen = ({ route, navigation, pendingGoogleUser }: any) => {
  const { role } = route.params;
  const googleUser = route.params?.googleUser || pendingGoogleUser || null;
  const isProfileCompletion = Boolean(googleUser);
  const isGoogleConnected =
    googleUser?.authProvider === 'google' || (!googleUser?.authProvider && Boolean(route.params?.googleUser));
  const isDriver = role === 'driver';

  const [fullName, setFullName] = useState(googleUser?.displayName || '');
  const [email, setEmail] = useState(googleUser?.email || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [experience, setExperience] = useState('');

  useEffect(() => {
    if (googleUser) {
      if (!fullName && googleUser.displayName) setFullName(googleUser.displayName);
      if (!email && googleUser.email) setEmail(googleUser.email);
    }
  }, [googleUser]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const { colors } = useAppTheme();

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const mobileClean = phone.replace(/[^0-9]/g, '');

    if (!trimmedName || !cleanEmail || !phone || (!isProfileCompletion && (!password || !confirmPassword))) {
      setError(t('fillAllRequired'));
      return;
    }
    if (!/[a-zA-ZÀ-ſ]/.test(trimmedName)) {
      setError(t('nameAlphaReq'));
      return;
    }
    if (mobileClean.length !== 10) {
      setError(t('invalidPhone10'));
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

    try {
      setLoading(true);
      setError('');

      if (isProfileCompletion) {
        await AuthService.completeGoogleRegistration(isDriver ? 'driver' : 'customer', {
          fullName: trimmedName,
          phone: '+91' + mobileClean,
          ...(isDriver ? { experience: parsedExp } : {}),
        });
        return;
      }

      const data = {
        fullName: trimmedName,
        email: cleanEmail,
        phone: '+91' + mobileClean,
        password,
        ...(isDriver ? { experience: parsedExp } : {}),
      };

      if (isDriver) {
        await AuthService.registerDriver(data);
      } else {
        await AuthService.registerCustomer(data);
      }
    } catch (e: any) {
      const mapped = mapEmailAuthError(e);
      setError(t(mapped.translationKey as any));
    } finally {
      setLoading(false);
    }
  };

  const RoleIcon = isDriver ? CarFront : UserRound;
  const pillBg = isDriver ? colors.accentSoft : colors.primarySoft;
  const pillFg = isDriver ? colors.accentSoftText : colors.primarySoftText;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingContainer
        style={styles.container}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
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
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.rolePill, { backgroundColor: pillBg }]}>
            <RoleIcon size={16} color={pillFg} />
            <Text style={[styles.rolePillText, { color: pillFg }]}>
              {isDriver ? t('iAmDriver') : t('iNeedDriver')}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isDriver ? t('createDriverAccount') : t('createCustomerAccount')}
          </Text>

          {isProfileCompletion && (
            <View style={[styles.infoCard, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
              <BadgeCheck size={20} color={colors.success} />
              <View style={styles.infoTextWrap}>
                <Text style={[styles.infoTitle, { color: colors.textPrimary }]}>
                  {isGoogleConnected ? t('completeGoogleProfileTitle') : t('completeAccountProfileTitle')}
                </Text>
                <Text style={[styles.infoBody, { color: colors.textSecondary }]}>
                  {isGoogleConnected ? t('completeGoogleProfileDesc') : t('completeAccountProfileDesc')}
                </Text>
              </View>
            </View>
          )}

          <AuthErrorBanner message={error} />

          <AuthInput
            label={t('fullName')}
            icon={User}
            placeholder={t('exampleNamePlaceholder')}
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
            textContentType="name"
          />
          <AuthInput
            label={t('email')}
            icon={Mail}
            placeholder={t('exampleEmailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!isProfileCompletion}
          />
          <AuthInput
            label={t('mobileNumber')}
            icon={Phone}
            prefixText="+91"
            placeholder="9876543210"
            value={phone.replace(/^\+91/, '')}
            onChangeText={text => setPhone(text.replace(/[^0-9]/g, ''))}
            keyboardType="phone-pad"
            maxLength={10}
          />

          {isDriver && (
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
                    {t('platformStandardRatesSummary')}
                  </Text>
                  <Text style={[styles.infoNote, { color: colors.textSecondary }]}>
                    {t('allDriversStandardRatesNote')}
                  </Text>
                </View>
              </View>
            </>
          )}

          {!isProfileCompletion && (
            <>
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
            title={loading ? t('loading') : isProfileCompletion ? t('finishSetup') : t('signUp')}
            onPress={handleRegister}
            loading={loading}
            disabled={loading}
            size="lg"
            fullWidth
            style={styles.btn}
          />

          <Pressable onPress={() => navigation.goBack()} hitSlop={theme.hitSlop} accessibilityRole="link" style={styles.backLink}>
            <Text style={[styles.linkText, { color: colors.primarySoftText }]}>{t('backToLogin')}</Text>
          </Pressable>
        </KeyboardAwareScrollView>
      </KeyboardAvoidingContainer>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  backLink: { alignSelf: 'center', marginTop: theme.spacing.lg, paddingVertical: theme.spacing.xs },
  linkText: { ...theme.typography.label },
});
