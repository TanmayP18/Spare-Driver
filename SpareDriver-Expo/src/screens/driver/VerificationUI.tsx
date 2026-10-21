import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const VerificationUI = () => {
  const [status, setStatus] = useState<string>('unverified');
  const [loading, setLoading] = useState(true);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const profile = await DriverService.getDriverById(uid);
      if (profile) {
        setStatus(profile.verificationStatus || 'unverified');
      }
    }
    setLoading(false);
  };

  const handleStartVerification = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    
    setLoading(true);
    try {
      await DriverService.updateProfile(uid, { verificationStatus: 'pending' });
      setStatus('pending');
      Alert.alert(t('success') || 'Submitted', 'Your verification request has been submitted for admin review.');
    } catch (e) {
      Alert.alert(t('error') || 'Error', 'Could not submit verification request.');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('identityVerification')}</Text>

      <BaseCard style={styles.card}>
        <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>{t('verificationStatus')}:</Text>
        <Text style={[styles.statusValue, 
          status === 'verified' ? { color: colors.success } : 
          status === 'rejected' ? { color: colors.danger } : 
          { color: '#D97706' }
        ]}>
          {status === 'verified' ? t('verified') : status === 'pending' ? t('pendingVerification') : status.toUpperCase()}
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {status === 'pending' && t('verificationUnderReview')}
          {status === 'verified' && 'Your profile is fully verified according to Spare Driver V1 standards.'}
          {status === 'rejected' && 'Your verification was rejected. Please review and resubmit.'}
          {(status === 'unverified' || status === 'none') && 'Verification not started. You must be verified to accept bookings.'}
        </Text>

        {(status === 'unverified' || status === 'none' || status === 'rejected') && (
          <PrimaryButton
            title={t('submitVerificationRequest')}
            onPress={handleStartVerification}
            style={{ marginTop: 20 }}
          />
        )}
      </BaseCard>

      <Text style={[styles.docTitle, { color: colors.textPrimary }]}>Documents Status</Text>
      <BaseCard>
        <Text style={[styles.pendingUpload, { color: colors.textSecondary }]}>Document verification setup pending backend implementation.</Text>
      </BaseCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.xl },
  card: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.xl },
  statusLabel: { marginBottom: 8 },
  statusValue: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  desc: { textAlign: 'center', paddingHorizontal: theme.spacing.md },
  docTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm },
  pendingUpload: { fontStyle: 'italic', padding: 8 },
});