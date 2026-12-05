import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService, mapEmailAuthError } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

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
  const { colors, isDark } = useAppTheme();

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const mobileClean = phone.replace(/[^0-9]/g, '');

    if (!trimmedName || !cleanEmail || !phone || (!isProfileCompletion && (!password || !confirmPassword))) {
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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topBar}>
          <LanguageSelector compact />
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {isDriver ? t('createDriverAccount') : t('createCustomerAccount')}
        </Text>

        {isProfileCompletion && (
          <View style={[styles.googleBanner, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary }]}>
            <Text style={[styles.googleBannerTitle, { color: colors.primary }]}>
              ✓ {isGoogleConnected ? t('completeGoogleProfileTitle') : t('completeAccountProfileTitle')}
            </Text>
            <Text style={[styles.googleBannerDesc, { color: colors.textSecondary }]}>
              {isGoogleConnected ? t('completeGoogleProfileDesc') : t('completeAccountProfileDesc')}
            </Text>
          </View>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <FormInput
          label={t('fullName')}
          placeholder={t('exampleNamePlaceholder')}
          value={fullName}
          onChangeText={setFullName}
        />
        <FormInput
          label={t('email')}
          placeholder={t('exampleEmailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!isProfileCompletion}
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
              placeholder={t('exampleYearsPlaceholder')}
              value={experience}
              onChangeText={setExperience}
              keyboardType="numeric"
            />
            <View style={[styles.standardRateCard, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary }]}>
              <Text style={[styles.standardRateTitle, { color: colors.primary }]}>
                {t('platformStandardRatesApply')}
              </Text>
              <Text style={[styles.standardRateDesc, { color: colors.textSecondary }]}>
                {t('platformStandardRatesSummary')}
              </Text>
              <Text style={[styles.standardRateNote, { color: colors.textSecondary }]}>
                {t('allDriversStandardRatesNote')}
              </Text>
            </View>
          </>
        )}

        {!isProfileCompletion && (
          <>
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
          </>
        )}

        <PrimaryButton 
          title={loading ? t('loading') : isProfileCompletion ? t('finishSetup') : t('signUp')} 
          onPress={handleRegister} 
          disabled={loading} 
          style={styles.btn} 
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backText, { color: colors.primary }]}>{t('backToLogin')}</Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  topBar: { alignItems: 'flex-end', marginBottom: 8 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: theme.spacing.lg, marginTop: theme.spacing.sm },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
  btn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.lg },
  backBtn: { alignItems: 'center', marginBottom: theme.spacing.xl },
  backText: { fontWeight: '600', fontSize: 14 },
  standardRateCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  standardRateTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  standardRateDesc: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  standardRateNote: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  googleBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  googleBannerTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  googleBannerDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
});
