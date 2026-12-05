import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthService, GoogleUserPrefill, mapGoogleSignInError } from '../../services/authService';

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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.topBar}>
          <LanguageSelector compact />
        </View>

        <View style={styles.body}>
          <Logo size="large" style={styles.logo} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('joinSpareDriver')}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {activePendingProfile
              ? isGoogleConnected
                ? t('googleChooseRoleHint')
                : t('incompleteProfileChooseRoleHint')
              : t('howToUseApp')}
          </Text>

          {activePendingProfile ? (
            <View style={[styles.googleConnectedBanner, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
              <Text style={[styles.googleConnectedText, { color: colors.textPrimary }]}>
                ✓ {activePendingProfile.displayName || activePendingProfile.email}
              </Text>
              {activePendingProfile.email && activePendingProfile.displayName && activePendingProfile.displayName !== activePendingProfile.email ? (
                <Text style={[styles.googleConnectedEmail, { color: colors.textSecondary }]}>
                  {activePendingProfile.email}
                </Text>
              ) : null}
            </View>
          ) : null}

          {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

          <PrimaryButton
            title={t('iNeedDriver')}
            onPress={() =>
              navigation.navigate('RegisterForm', {
                role: 'customer',
                ...(activePendingProfile ? { googleUser: activePendingProfile } : {}),
              })
            }
            disabled={googleLoading}
            style={styles.btn}
          />

          <PrimaryButton
            title={t('iAmDriver')}
            onPress={() =>
              navigation.navigate('RegisterForm', {
                role: 'driver',
                ...(activePendingProfile ? { googleUser: activePendingProfile } : {}),
              })
            }
            disabled={googleLoading}
            style={[
              styles.btnAlt,
              {
                backgroundColor: colors.surface,
                borderColor: colors.primary,
              },
            ]}
            textStyle={{ color: colors.primary }}
          />

          {!activePendingProfile && (
            <>
              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textSecondary }]}>{t('orDivider')}</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              <TouchableOpacity
                style={[
                  styles.googleBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: googleLoading ? 0.6 : 1,
                  },
                ]}
                onPress={handleGoogleSignUp}
                disabled={googleLoading}
                activeOpacity={0.8}
              >
                <View style={styles.googleBadge}>
                  <Text style={styles.googleBadgeText}>G</Text>
                </View>
                <Text style={[styles.googleBtnText, { color: colors.textPrimary }]}>
                  {googleLoading ? t('signingIn') : t('continueWithGoogle')}
                </Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity onPress={handleBackToLogin} style={styles.backBtn}>
            <Text style={[styles.backText, { color: colors.textSecondary }]}>{t('backToLogin')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl },
  topBar: { alignItems: 'flex-end', marginBottom: theme.spacing.md },
  body: { flex: 1, justifyContent: 'center' },
  logo: { marginBottom: theme.spacing.sm },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: theme.spacing.xs },
  subtitle: { textAlign: 'center', marginBottom: theme.spacing.xl, fontSize: 14 },
  googleConnectedBanner: {
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    padding: 12,
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
  },
  googleConnectedText: { fontSize: 14, fontWeight: '700' },
  googleConnectedEmail: { fontSize: 12, marginTop: 2 },
  errorText: { textAlign: 'center', marginBottom: theme.spacing.md, fontSize: 13 },
  btn: { marginBottom: theme.spacing.md },
  btnAlt: { borderWidth: 1, marginBottom: theme.spacing.lg },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.md },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 12, fontSize: 12, fontWeight: '600' },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: theme.spacing.xl,
  },
  googleBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  googleBadgeText: { fontSize: 13, fontWeight: 'bold', color: '#4285F4' },
  googleBtnText: { fontSize: 15, fontWeight: '600' },
  backBtn: { alignItems: 'center', marginTop: theme.spacing.xs },
  backText: { fontWeight: '500', fontSize: 14 },
});
