import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { formatRating } from '../../utils/formatters';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

export const UserDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [user, setUser] = useState<UserSummary | null>(null);

  const fetchUser = async () => {
    const data = await AdminService.getUserById(userId);
    if (data) setUser(data);
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchUser);
    return unsub;
  }, [navigation, userId]);

  const handleSuspend = () => {
    Alert.alert("Action Not Permitted", "Account suspension logic must follow rigorous SRS rules (Not mocked).");
  };

  if (!user) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.role}>{user.role.toUpperCase()}</Text>
        </View>
        <Text style={styles.detailText}>ID: {user.id}</Text>
        <Text style={styles.detailText}>Account Status: <Text style={{ color: user.status === 'active' ? '#059669' : theme.colors.danger }}>{user.status.toUpperCase()}</Text></Text>
        
        {user.role === 'driver' && (
          <>
            <Text style={styles.detailText}>Verification: {user.verificationStatus}</Text>
            <Text style={styles.detailText}>Rating: {formatRating(user.rating)} ★</Text>
          </>
        )}
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Platform Statistics</Text>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Completed Trips:</Text>
          <Text style={styles.statValue}>{user.completedTrips}</Text>
        </View>
      </BaseCard>

      <Text style={styles.sectionTitle}>Administrative Actions</Text>
      <PrimaryButton title="Suspend User Account" onPress={handleSuspend} style={styles.suspendBtn} textStyle={styles.suspendText} />
      <Text style={styles.note}>Note: Do not invent destructive account-management rules. Follow SRS guidelines.</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  name: { fontSize: 22, fontWeight: 'bold', color: theme.colors.textPrimary },
  role: { fontSize: 12, fontWeight: 'bold', color: theme.colors.primary, backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  detailText: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm, marginTop: theme.spacing.sm },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  statLabel: { color: theme.colors.textSecondary },
  statValue: { color: theme.colors.textPrimary, fontWeight: 'bold' },
  suspendBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger, marginTop: theme.spacing.sm },
  suspendText: { color: theme.colors.danger },
  note: { fontSize: 12, color: theme.colors.textSecondary, fontStyle: 'italic', marginTop: 8, textAlign: 'center' }
});
