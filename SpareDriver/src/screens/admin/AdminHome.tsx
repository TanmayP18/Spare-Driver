import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { AdminStats } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';

export const AdminHome = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    const data = await AdminService.getStatistics();
    setStats(data);
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadStats);
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { 
        text: "Logout", style: "destructive", onPress: async () => {
          await AuthService.logout();
        }
      }
    ]);
  };

  if (!stats) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Dashboard</Text>
        <TouchableOpacity onPress={handleLogout}><Text style={styles.logoutText}>Logout</Text></TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Overview</Text>
      <View style={styles.grid}>
        <BaseCard style={styles.gridItem}>
          <Text style={styles.statValue}>{stats.totalUsers}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </BaseCard>
        <BaseCard style={styles.gridItem}>
          <Text style={styles.statValue}>{stats.activeBookings}</Text>
          <Text style={styles.statLabel}>Active Trips</Text>
        </BaseCard>
        <BaseCard style={[styles.gridItem, stats.pendingVerifications > 0 && styles.warningBox]}>
          <Text style={[styles.statValue, stats.pendingVerifications > 0 && styles.warningText]}>{stats.pendingVerifications}</Text>
          <Text style={styles.statLabel}>Pending Verifications</Text>
        </BaseCard>
        <BaseCard style={[styles.gridItem, stats.openReports > 0 && styles.dangerBox]}>
          <Text style={[styles.statValue, stats.openReports > 0 && styles.dangerText]}>{stats.openReports}</Text>
          <Text style={styles.statLabel}>Open Reports</Text>
        </BaseCard>
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <PrimaryButton title="Review Verifications" onPress={() => navigation.navigate('VerificationQueue')} style={styles.btn} />
      <PrimaryButton title="Review Reports" onPress={() => navigation.navigate('ReportsList')} style={styles.btn} />
      <PrimaryButton title="Manage Users" onPress={() => navigation.navigate('UserManagement')} style={styles.btn} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary },
  logoutText: { color: theme.colors.danger, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm, marginTop: theme.spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  gridItem: { width: '47%', margin: '1.5%', padding: theme.spacing.md, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold', color: theme.colors.primary },
  statLabel: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4, textAlign: 'center' },
  warningBox: { borderColor: '#D97706', borderWidth: 1 },
  warningText: { color: '#D97706' },
  dangerBox: { borderColor: theme.colors.danger, borderWidth: 1 },
  dangerText: { color: theme.colors.danger },
  btn: { marginBottom: theme.spacing.md }
});
