import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';
import { getAuth } from '@react-native-firebase/auth';

export const VerificationUI = () => {
  const [status, setStatus] = useState<string>('unverified');
  const [loading, setLoading] = useState(true);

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
      Alert.alert("Submitted", "Your verification request has been submitted for admin review.");
    } catch (e) {
      Alert.alert("Error", "Could not submit verification request.");
    }
    setLoading(false);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Identity & Document Verification</Text>

      <BaseCard style={styles.card}>
        <Text style={styles.statusLabel}>Current Status:</Text>
        <Text style={[styles.statusValue, 
          status === 'verified' ? styles.verified : 
          status === 'rejected' ? styles.rejected : 
          styles.pending
        ]}>
          {status.toUpperCase()}
        </Text>
        <Text style={styles.desc}>
          {status === 'pending' && 'Your documents are being reviewed by the admin team. Please wait up to 24 hours.'}
          {status === 'verified' && 'Your profile is fully verified according to Spare Driver V1 standards.'}
          {status === 'rejected' && 'Your verification was rejected. Please review and resubmit.'}
          {(status === 'unverified' || status === 'none') && 'Verification not started. You must be verified to accept bookings.'}
        </Text>

        {(status === 'unverified' || status === 'none' || status === 'rejected') && (
          <PrimaryButton title="Submit Verification Request" onPress={handleStartVerification} style={{ marginTop: 20 }} />
        )}
      </BaseCard>

      <Text style={styles.docTitle}>Documents Status</Text>
      <BaseCard>
        <Text style={styles.pendingUpload}>Document verification setup pending backend implementation.</Text>
      </BaseCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.xl },
  card: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.xl },
  statusLabel: { color: theme.colors.textSecondary, marginBottom: 8 },
  statusValue: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  pending: { color: '#D97706' },
  verified: { color: '#059669' },
  rejected: { color: '#DC2626' },
  desc: { textAlign: 'center', color: theme.colors.textSecondary, paddingHorizontal: theme.spacing.md },
  docTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  pendingUpload: { color: theme.colors.textSecondary, fontStyle: 'italic', padding: 8 }
});
