import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await AuthService.login(email, password);
    } catch (e: any) {
      const code = e.code;
      if (code === 'auth/invalid-email' || code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        setError('Invalid email or password.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many login attempts. Please try again later.');
      } else if (code === 'auth/network-request-failed') {
        setError('Unable to connect. Please check your internet connection.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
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
          <Logo size="large" />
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
          disabled={loading}
          style={styles.loginBtn}
        />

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
  loginBtn: { marginBottom: theme.spacing.xl },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14 },
  registerText: { fontSize: 14, fontWeight: 'bold' }
});
