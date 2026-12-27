import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Building2, CarFront, CheckCircle2, ChevronRight, UserRound, LucideIcon } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { GradientSurface } from '../../components/GradientSurface';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthService, GoogleUserPrefill, mapGoogleSignInError } from '../../services/authService';
import type { RegistrationRole } from '../../types';
import { AuthErrorBanner, GoogleButton, OrDivider } from './LoginScreen';

export const RegisterRoleScreen = ({ navigation, route, pendingGoogleUser }: any) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  const [googleUserState, setGoogleUserState] = useState<GoogleUserPrefill | null>(
    route?.params?.googleUser || pendingGoogleUser || null
  );
  const activePendingProfile = route?.params?.googleUser || googleUserState || pendingGoogleUser || null;
  const isGoogleConnected = activePendingProfile?.authProvider === 'google' || (!activePendingProfile?.authProvider && Boolean(route?.params?.googleUser));
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState<RegistrationRole | null>(null);

  const handleGoogleSignUp = async () => {
    if (googleLoading) return;
    try {
      setGoogleLoading(true);
      setError('');
      const res = await AuthService.signInWithGoogle();
      if (res.status === 'needs_onboarding' && res.user) {
        setGoogleUserState({ ...res.user, authProvider: 'google' });
      }
    } catch (e: any) {
      const mapped = mapGoogleSignInError(e);
      if (!mapped.isCancelled) {
        setError(t(mapped.translationKey as any));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    if (activePendingProfile) {
      try {
        await AuthService.logout();
      } catch {
        // Ignore sign-out fallback
      }
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  const handleSelectRole = (role: RegistrationRole) => {
    setSelectedRole(role);
    navigation.navigate('RegisterForm', {
      role,
      ...(activePendingProfile ? { googleUser: activePendingProfile } : {}),
    });
  };

  const renderRoleCard = (
    role: RegistrationRole,
    icon: LucideIcon,
    tone: 'primary' | 'accent',
    title: string,
    benefits: string[],
    highlight?: string,
  ) => (
    <AppCard
      variant="elevated"
      padding="lg"
      selected={selectedRole === role}
      onPress={() => handleSelectRole(role)}
      disabled={googleLoading}
      accessibilityLabel={title}
      style={styles.roleCard}
    >
      <View style={styles.roleHeader}>
        <IconBadge icon={icon} tone={tone} size="lg" shape="rounded" />
        <View style={styles.roleTitleWrap}>
          <Text style={[styles.roleTitle, { color: colors.textPrimary }]}>{title}</Text>
          {highlight ? (
            <View style={[styles.highlightPill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.highlightText, { color: colors.accentSoftText }]}>{highlight}</Text>
            </View>
          ) : null}
        </View>
        <ChevronRight size={22} color={colors.textSecondary} />
      </View>
      <View style={styles.benefits}>
        {benefits.map(b => (
          <View key={b} style={styles.benefitRow}>
            <CheckCircle2 size={18} color={colors.success} />
            <Text style={[styles.benefitText, { color: colors.textSecondary }]}>{b}</Text>
          </View>
        ))}
      </View>
    </AppCard>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBackToLogin}
          hitSlop={theme.hitSlop}
          accessibilityRole="button"
          accessibilityLabel={t('backToLogin')}
          style={[styles.backIcon, { backgroundColor: colors.surfaceSunken }]}
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <LanguageSelector compact />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <GradientSurface preset="hero" style={styles.brand}>
          <Logo />
          <Text style={[styles.brandTagline, { color: colors.textOnHeroMuted }]}>{t('authTagline')}</Text>
        </GradientSurface>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('joinSpareDriver')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {activePendingProfile
            ? isGoogleConnected
              ? t('googleChooseRoleHint')
              : t('incompleteProfileChooseRoleHint')
            : t('howToUseApp')}
        </Text>

        {activePendingProfile ? (
          <View style={[styles.connectedBanner, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
            <CheckCircle2 size={20} color={colors.success} />
            <View style={styles.connectedTextWrap}>
              <Text style={[styles.connectedName, { color: colors.textPrimary }]} numberOfLines={1}>
                {activePendingProfile.displayName || activePendingProfile.email}
              </Text>
              {activePendingProfile.email && activePendingProfile.displayName && activePendingProfile.displayName !== activePendingProfile.email ? (
                <Text style={[styles.connectedEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                  {activePendingProfile.email}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <AuthErrorBanner message={error} />

        {renderRoleCard('customer', UserRound, 'primary', t('iNeedDriver'), [
          t('authV2_customerBenefit1'),
          t('authV2_customerBenefit2'),
          t('authV2_customerBenefit3'),
        ])}

        {renderRoleCard(
          'driver',
          CarFront,
          'accent',
          t('iAmDriver'),
          [t('authV2_driverBenefit1'), t('authV2_driverBenefit2'), t('authV2_driverBenefit3')],
          t('authV2_zeroOnboardingFee'),
        )}

        {renderRoleCard('travel_company', Building2, 'primary', t('iAmTravelCompany'), [
          t('tcBenefit1'),
          t('tcBenefit2'),
          t('tcBenefit3'),
        ])}

        {!activePendingProfile && (
          <>
            <OrDivider label={t('orDivider')} />
            <GoogleButton
              title={googleLoading ? t('signingIn') : t('continueWithGoogle')}
              onPress={handleGoogleSignUp}
              loading={googleLoading}
              disabled={googleLoading}
            />
          </>
        )}

        <Pressable onPress={handleBackToLogin} hitSlop={theme.hitSlop} accessibilityRole="link" style={styles.backLink}>
          <Text style={[styles.linkText, { color: colors.primarySoftText }]}>{t('backToLogin')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  brand: { alignItems: 'center', padding: theme.spacing.md, marginBottom: theme.spacing.lg },
  brandTagline: { ...theme.typography.small, textAlign: 'center', marginTop: theme.spacing.sm },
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  title: { ...theme.typography.title, marginBottom: theme.spacing.xs },
  subtitle: { ...theme.typography.bodyMd, marginBottom: theme.spacing.lg },
  connectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  connectedTextWrap: { flex: 1 },
  connectedName: { ...theme.typography.label },
  connectedEmail: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  roleCard: { marginBottom: theme.spacing.md },
  roleHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  roleTitleWrap: { flex: 1, alignItems: 'flex-start' },
  roleTitle: { ...theme.typography.heading },
  highlightPill: {
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  highlightText: { ...theme.typography.micro },
  benefits: { marginTop: theme.spacing.md, gap: theme.spacing.sm },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  benefitText: { ...theme.typography.bodyMd, flex: 1 },
  backLink: { alignSelf: 'center', marginTop: theme.spacing.lg, paddingVertical: theme.spacing.xs },
  linkText: { ...theme.typography.label },
});
