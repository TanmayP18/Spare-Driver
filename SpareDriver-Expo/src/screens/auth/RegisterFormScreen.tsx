import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const RegisterFormScreen = ({ route, navigation }: any) => {
  const { role } = route.params;
  const isDriver = role === 'driver';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [experience, setExperience] = useState('');
  const [basicRate, setBasicRate] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const mobileClean = phone.replace(/[^0-9]/g, '');

    if (!trimmedName || !email || !phone || !password || !confirmPassword) {
      setError(t('fillAllRequired'));
      return;
    }
    if (!/[a-zA-Z\u00C0-\u017F]/.test(trimmedName)) {
      setError(t('nameAlphaReq'));
      return;
    }
    if (mobileClean.length !== 10) {
      setError(t('invalidPhone10'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }
    if (isDriver && (!experience || !basicRate)) {
      setError(t('fillAllRequired'));
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const data = {
        fullName: trimmedName,
        email,
        phone: "+91" + mobileClean,
        password,
        ...(isDriver ? {
          experience: parseInt(experience, 10),
          basicRate: parseFloat(basicRate)
        } : {})
      };

      if (isDriver) {
        await AuthService.registerDriver(data);
      } else {
        await AuthService.registerCustomer(data);
      }
    } catch (e: any) {
      const code = e.code;
      if (code === 'auth/email-already-in-use') {
        setError('This email is already registered.');
      } else if (code === 'auth/weak-password') {
        setError('Password must meet security requirements (at least 6 characters).');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (code === 'auth/network-request-failed') {
        setError('Unable to connect. Please check your internet connection.');
      } else {
        setError(e.message || 'Something went wrong. Please try again.');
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

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {isDriver ? t('createDriverAccount') : t('createCustomerAccount')}
        </Text>
        
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <FormInput
          label={t('fullName')}
          placeholder="e.g. John Doe"
          value={fullName}
          onChangeText={setFullName}
        />
        <FormInput
          label={t('email')}
          placeholder="e.g. john@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormInput
          label={t('mobileNumber')}
          prefix="+91"
          placeholder="9876543210"
          value={phone.replace(/^\+91/, '')}
          onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ''))}
          keyboardType="phone-pad"
          maxLength={10}
        />
        
        {isDriver && (
          <>
            <FormInput
              label={t('yearsOfExp')}
              placeholder="e.g. 5"
              value={experience}
              onChangeText={setExperience}
              keyboardType="numeric"
            />
            <FormInput
              label={t('basicRatePerDay')}
              placeholder="e.g. 800"
              value={basicRate}
              onChangeText={setBasicRate}
              keyboardType="numeric"
            />
          </>
        )}

        <FormInput
          label={t('password')}
          placeholder={t('enterPassword')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <FormInput
          label={t('confirmPassword')}
          placeholder={t('confirmPassword')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <PrimaryButton 
          title={loading ? t('loading') : t('signUp')} 
          onPress={handleRegister} 
          disabled={loading} 
          style={styles.btn} 
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backText, { color: colors.primary }]}>{t('backToLogin')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: theme.spacing.lg },
  topBar: { alignItems: 'flex-end', marginBottom: 8 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: theme.spacing.lg, marginTop: theme.spacing.sm },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
  btn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.lg },
  backBtn: { alignItems: 'center', marginBottom: theme.spacing.xl },
  backText: { fontWeight: '600', fontSize: 14 }
});
