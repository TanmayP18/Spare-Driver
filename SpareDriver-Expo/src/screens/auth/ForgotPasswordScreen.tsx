import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, KeyRound, Mail, MailCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { AuthInput, AuthErrorBanner } from './LoginScreen';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { t } = useLanguage();
  const { colors } = useAppTheme();

  const handleReset = async () => {
    if (!email) {
      setError(t('fillAllRequired'));
      return;
    }
    try {
      setLoading(true);
      setError('');
      await AuthService.resetPassword(email);
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || t('failedSendResetEmail'));
    } finally {
      setLoading(false);
    }
  };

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
            accessibilityLabel={t('backToLogin')}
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
          <View style={styles.hero}>
            <IconBadge icon={KeyRound} tone="primary" size="lg" />
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('resetPassword')}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('resetPasswordSub')}</Text>
          </View>

          <AuthErrorBanner message={error} />

          {success ? (
            <AppCard variant="tinted" padding="md" style={styles.successCard}>
              <View style={styles.successRow} accessibilityLiveRegion="polite">
                <IconBadge icon={MailCheck} tone="success" size="md" />
                <View style={styles.successTextWrap}>
                  <Text style={[styles.successTitle, { color: colors.textPrimary }]}>{t('authV2_checkInbox')}</Text>
                  <Text style={[styles.successBody, { color: colors.textSecondary }]}>{t('passwordResetSent')}</Text>
                </View>
              </View>
            </AppCard>
          ) : null}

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

          <PrimaryButton
            title={loading ? t('loading') : t('sendResetLink')}
            onPress={handleReset}
            loading={loading}
            disabled={success}
            size="lg"
            fullWidth
            style={styles.submitBtn}
          />

          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={theme.hitSlop}
            accessibilityRole="link"
            style={styles.backLink}
          >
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
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  hero: { alignItems: 'center', marginBottom: theme.spacing.lg },
  title: { ...theme.typography.title, textAlign: 'center', marginTop: theme.spacing.md },
  subtitle: { ...theme.typography.bodyMd, textAlign: 'center', marginTop: theme.spacing.xs },
  successCard: { marginBottom: theme.spacing.md },
  successRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  successTextWrap: { flex: 1 },
  successTitle: { ...theme.typography.subheading },
  successBody: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  submitBtn: { marginTop: theme.spacing.sm },
  backLink: { alignSelf: 'center', marginTop: theme.spacing.lg, paddingVertical: theme.spacing.xs },
  linkText: { ...theme.typography.label },
});
