import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    if (!email) {
      setError('Please enter your email address');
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
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>Enter the email associated with your account and we'll send you a link to reset your password.</Text>
        
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {success ? <Text style={styles.successText}>Password reset email sent! Check your inbox.</Text> : null}

        <FormInput 
          label="Email Address" 
          placeholder="john@example.com" 
          value={email} 
          onChangeText={setEmail} 
          keyboardType="email-address" 
          autoCapitalize="none" 
        />

        <PrimaryButton 
          title={loading ? "Sending..." : "Send Reset Link"} 
          onPress={handleReset} 
          disabled={loading || success}
          style={styles.submitBtn}
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { flex: 1, padding: theme.spacing.xl, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  subtitle: { color: theme.colors.textSecondary, marginBottom: theme.spacing.xl, lineHeight: 20 },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
  successText: { color: theme.colors.success, marginBottom: theme.spacing.md },
  submitBtn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.lg },
  backBtn: { alignItems: 'center' },
  backText: { color: theme.colors.textSecondary, fontWeight: '500' }
});
