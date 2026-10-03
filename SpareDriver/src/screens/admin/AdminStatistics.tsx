import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { AdminStats } from '../../types';
import { BaseCard } from '../../components/BaseCard';

export const AdminStatistics = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      const data = await AdminService.getStatistics();
      setStats(data);
    });
    return unsub;
  }, [navigation]);

  if (!stats) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Platform Statistics</Text>

      <BaseCard style={styles.card}>
        <Text style={styles.cardTitle}>User Distribution</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Total Users</Text>
          <Text style={styles.value}>{stats.totalUsers}</Text>
        </View>
        <View style={styles.barContainer}>
          <View style={[styles.barFill, { width: `${(stats.customers / stats.totalUsers) * 100}%`, backgroundColor: theme.colors.primary }]} />
          <View style={[styles.barFill, { width: `${(stats.drivers / stats.totalUsers) * 100}%`, backgroundColor: theme.colors.secondary }]} />
        </View>
        <View style={styles.legendRow}>
          <Text style={styles.legendText}><Text style={{color: theme.colors.primary}}>■</Text> Customers ({stats.customers})</Text>
          <Text style={styles.legendText}><Text style={{color: theme.colors.secondary}}>■</Text> Drivers ({stats.drivers})</Text>
        </View>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.cardTitle}>Booking Metrics</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Active Trips</Text>
          <Text style={styles.value}>{stats.activeBookings}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Completed Trips</Text>
          <Text style={styles.value}>{stats.completedBookings}</Text>
        </View>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.cardTitle}>Platform Health</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Pending Verifications</Text>
          <Text style={[styles.value, stats.pendingVerifications > 0 && { color: '#D97706' }]}>{stats.pendingVerifications}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Open Reports</Text>
          <Text style={[styles.value, stats.openReports > 0 && { color: theme.colors.danger }]}>{stats.openReports}</Text>
        </View>
      </BaseCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: theme.spacing.md },
  header: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.lg },
  card: { marginBottom: theme.spacing.md },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  label: { color: theme.colors.textSecondary, fontSize: 14 },
  value: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: 'bold' },
  barContainer: { height: 12, flexDirection: 'row', borderRadius: 6, overflow: 'hidden', marginVertical: 8, backgroundColor: theme.colors.border },
  barFill: { height: '100%' },
  legendRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 8 },
  legendText: { fontSize: 12, color: theme.colors.textSecondary }
});
