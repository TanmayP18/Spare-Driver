import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Building2, CarFront, CheckCircle2, ChevronRight, UserPlus, UserRound, LucideIcon } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { AUTH_HERO_OVERLAP, AuthHero } from '../../components/AuthHero';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthService, GoogleUserPrefill, mapGoogleSignInError } from '../../services/authService';
import type { RegistrationRole } from '../../types';
import { AuthErrorBanner, GoogleButton, OrDivider } from './LoginScreen';

export const RegisterRoleScreen = ({ navigation, route, pendingGoogleUser }: any) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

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
    benefit: string,
    highlight?: string,
  ) => (
    <AppCard
      variant="elevated"
      padding="md"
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
          <Text style={[styles.benefitText, { color: colors.textSecondary }]}>{benefit}</Text>
          {highlight ? (
            <View style={[styles.highlightPill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.highlightText, { color: colors.accentSoftText }]}>{highlight}</Text>
            </View>
          ) : null}
        </View>
        <ChevronRight size={22} color={colors.textSecondary} />
      </View>
    </AppCard>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + theme.spacing.lg }]}
        showsVerticalScrollIndicator={false}
      >
        <AuthHero
          icon={UserPlus}
          title={t('joinSpareDriver')}
          subtitle={
            activePendingProfile
              ? isGoogleConnected
                ? t('googleChooseRoleHint')
                : t('incompleteProfileChooseRoleHint')
              : t('howToUseApp')
          }
          onBack={handleBackToLogin}
          backLabel={t('backToLogin')}
        />

        <View style={styles.body}>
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

          {renderRoleCard('customer', UserRound, 'primary', t('iNeedDriver'), t('authV2_customerBenefit1'))}
          {renderRoleCard(
            'driver',
            CarFront,
            'accent',
            t('iAmDriver'),
            t('authV2_driverBenefit1'),
            t('authV2_zeroOnboardingFee'),
          )}
          {renderRoleCard('travel_company', Building2, 'primary', t('iAmTravelCompany'), t('tcBenefit1'))}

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
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  body: { marginTop: -AUTH_HERO_OVERLAP, paddingHorizontal: theme.spacing.md },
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
  roleCard: { marginBottom: theme.spacing.sm + 4 },
  roleHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  roleTitleWrap: { flex: 1, alignItems: 'flex-start' },
  roleTitle: { ...theme.typography.subheading },
  highlightPill: {
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  highlightText: { ...theme.typography.micro },
  benefitText: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  backLink: { alignSelf: 'center', marginTop: theme.spacing.lg, paddingVertical: theme.spacing.xs },
  linkText: { ...theme.typography.label },
});
