import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { AuthService, mapEmailAuthError, mapGoogleSignInError } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError(t('fillAllRequired'));
      return;
    }
    try {
      setLoading(true);
      setError('');
      await AuthService.login(cleanEmail, password);
    } catch (e: any) {
      const mapped = mapEmailAuthError(e);
      setError(t(mapped.translationKey as any));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    try {
      setGoogleLoading(true);
      setError('');
      const res = await AuthService.signInWithGoogle();
      if (res.status === 'needs_onboarding' && res.user) {
        navigation.navigate('RegisterRole', { googleUser: res.user });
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topBar}>
          <LanguageSelector compact />
        </View>

        <View style={styles.logoContainer}>
          <Logo size="large" vertical />
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('signIn')}</Text>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <FormInput
          label={t('email')}
          placeholder={t('enterEmail')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <FormInput
          label={t('password')}
          placeholder={t('enterPassword')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgotBtn}>
          <Text style={[styles.forgotText, { color: colors.primary }]}>{t('forgotPassword')}</Text>
        </TouchableOpacity>

        <PrimaryButton 
          title={loading ? t('signingIn') : t('login')} 
          onPress={handleLogin} 
          disabled={loading || googleLoading}
          style={styles.loginBtn}
        />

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
              opacity: loading || googleLoading ? 0.6 : 1,
            },
          ]}
          onPress={handleGoogleLogin}
          disabled={loading || googleLoading}
          activeOpacity={0.8}
        >
          <View style={styles.googleBadge}>
            <Text style={styles.googleBadgeText}>G</Text>
          </View>
          <Text style={[styles.googleBtnText, { color: colors.textPrimary }]}>
            {googleLoading ? t('signingIn') : t('continueWithGoogle')}
          </Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>{t('noAccount')}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('RegisterRole')}>
            <Text style={[styles.registerText, { color: colors.primary }]}>{t('signUp')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: theme.spacing.lg, flexGrow: 1, justifyContent: 'center' },
  topBar: { alignItems: 'flex-end', marginBottom: 8 },
  logoContainer: { alignItems: 'center', marginBottom: theme.spacing.xl },
  subtitle: { fontSize: 16, marginTop: theme.spacing.sm },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md, textAlign: 'center' },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: theme.spacing.lg },
  forgotText: { fontSize: 14, fontWeight: '500' },
  loginBtn: { marginBottom: theme.spacing.md },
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
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14 },
  registerText: { fontSize: 14, fontWeight: 'bold' }
});
