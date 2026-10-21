import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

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
      setError(e.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.content}>
        <View style={styles.topBar}>
          <LanguageSelector compact />
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('resetPassword')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('resetPasswordSub')}</Text>
        
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {success ? <Text style={styles.successText}>Password reset email sent! Check your inbox.</Text> : null}

        <FormInput 
          label={t('email')} 
          placeholder="e.g. john@example.com" 
          value={email} 
          onChangeText={setEmail} 
          keyboardType="email-address" 
          autoCapitalize="none" 
        />

        <PrimaryButton 
          title={loading ? t('loading') : t('sendResetLink')} 
          onPress={handleReset} 
          disabled={loading || success}
          style={styles.submitBtn}
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backText, { color: colors.primary }]}>{t('backToLogin')}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  content: { padding: theme.spacing.xl },
  topBar: { alignItems: 'flex-end', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.xs },
  subtitle: { fontSize: 14, marginBottom: theme.spacing.xl, lineHeight: 20 },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
  successText: { color: '#059669', marginBottom: theme.spacing.md, fontWeight: 'bold' },
  submitBtn: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.lg },
  backBtn: { alignItems: 'center' },
  backText: { fontWeight: '600', fontSize: 14 }
});
