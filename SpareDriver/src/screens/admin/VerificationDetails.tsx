import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

export const VerificationDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [user, setUser] = useState<UserSummary | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const data = await AdminService.getUserById(userId);
      if (data) setUser(data);
    };
    fetchUser();
  }, [userId]);

  const handleAction = async (status: 'verified' | 'rejected') => {
    await AdminService.updateVerification(userId, status);
    Alert.alert("Success", `Driver ${status} successfully.`, [
      { text: "OK", onPress: () => navigation.goBack() }
    ]);
  };

  if (!user) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Driver Information</Text>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.status}>Current Status: {user.verificationStatus?.toUpperCase()}</Text>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Submitted Documents</Text>
        <View style={styles.docRow}><Text>Driving License</Text><Text style={styles.mockLink}>[View PDF]</Text></View>
        <View style={styles.docRow}><Text>Govt ID (Aadhar/PAN)</Text><Text style={styles.mockLink}>[View Image]</Text></View>
        <View style={styles.docRow}><Text>Selfie Match</Text><Text style={styles.mockLink}>[View Image]</Text></View>
        <Text style={styles.note}>Note: Documents are mock placeholders.</Text>
      </BaseCard>

      <View style={styles.actionRow}>
        <PrimaryButton title="Reject" onPress={() => handleAction('rejected')} style={styles.rejectBtn} textStyle={styles.rejectText} />
        <PrimaryButton title="Approve" onPress={() => handleAction('verified')} style={styles.approveBtn} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  name: { fontSize: 20, color: theme.colors.textPrimary, fontWeight: '500' },
  status: { color: '#D97706', fontSize: 14, marginTop: 4, fontWeight: 'bold' },
  docRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  mockLink: { color: theme.colors.primary, textDecorationLine: 'underline' },
  note: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 8, fontStyle: 'italic' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.lg },
  rejectBtn: { flex: 1, marginRight: 8, backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger },
  rejectText: { color: theme.colors.danger },
  approveBtn: { flex: 2, marginLeft: 8, backgroundColor: '#059669' }
});
