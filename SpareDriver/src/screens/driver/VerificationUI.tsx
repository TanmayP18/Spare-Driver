import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';

export const VerificationUI = () => {
  const [status, setStatus] = useState<'pending' | 'verified'>('pending');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Identity & Document Verification</Text>

      <BaseCard style={styles.card}>
        <Text style={styles.statusLabel}>Current Status:</Text>
        <Text style={[styles.statusValue, status === 'verified' ? styles.verified : styles.pending]}>
          {status.toUpperCase()}
        </Text>
        <Text style={styles.desc}>
          {status === 'pending' 
            ? 'Your documents are being reviewed by the admin team. Please wait up to 24 hours.' 
            : 'Your profile is fully verified according to Spare Driver V1 standards.'}
        </Text>
      </BaseCard>

      <Text style={styles.docTitle}>Uploaded Documents</Text>
      <BaseCard>
        <View style={styles.docRow}><Text>Driving License</Text><Text style={styles.check}>✓ Uploaded</Text></View>
        <View style={styles.docRow}><Text>Government ID</Text><Text style={styles.check}>✓ Uploaded</Text></View>
        <View style={styles.docRow}><Text>Selfie Verification</Text><Text style={styles.check}>✓ Uploaded</Text></View>
      </BaseCard>

      {/* DEV DEMO TOGGLE */}
      <TouchableOpacity onPress={() => setStatus(status === 'pending' ? 'verified' : 'pending')} style={styles.demoBtn}>
        <Text style={styles.demoText}>[Demo: Toggle Status]</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: theme.spacing.md },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.xl },
  card: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.xl },
  statusLabel: { color: theme.colors.textSecondary, marginBottom: 8 },
  statusValue: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  pending: { color: '#D97706' },
  verified: { color: '#059669' },
  desc: { textAlign: 'center', color: theme.colors.textSecondary, paddingHorizontal: theme.spacing.md },
  docTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  docRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  check: { color: '#059669', fontWeight: '500' },
  demoBtn: { marginTop: 40, alignSelf: 'center' },
  demoText: { color: theme.colors.primary, textDecorationLine: 'underline' }
});
