import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { AdminStats } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const AdminStatistics = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadStats = async () => {
    try {
      const data = await AdminService.getStatistics();
      setStats(data);
    } catch (e) {
      console.warn('Error loading admin statistics:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadStats);
    loadStats();
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  if (!stats) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const customerPercent = stats.totalUsers > 0 ? (stats.customers / stats.totalUsers) * 100 : 50;
  const driverPercent = stats.totalUsers > 0 ? (stats.drivers / stats.totalUsers) * 100 : 50;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={[styles.header, { color: colors.textPrimary }]}>{t('platformAnalytics')}</Text>

      {/* USER DISTRIBUTION */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('userDistribution')}</Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('totalRegisteredUsers')}</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{stats.totalUsers}</Text>
        </View>

        <View style={[styles.barContainer, { backgroundColor: colors.border }]}>
          <View style={[styles.barFill, { width: `${customerPercent}%`, backgroundColor: colors.primary }]} />
          <View style={[styles.barFill, { width: `${driverPercent}%`, backgroundColor: '#10B981' }]} />
        </View>

        <View style={styles.legendRow}>
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            <Text style={{ color: colors.primary }}>■</Text> {t('customersCountLegend', { count: stats.customers })}
          </Text>
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            <Text style={{ color: '#10B981' }}>■</Text> {t('driversCountLegend', { count: stats.drivers })}
          </Text>
        </View>
      </BaseCard>

      {/* BOOKING METRICS */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('tripBookingMetrics')}</Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('activeTripsMetricsLabel')}</Text>
          <Text style={[styles.value, { color: colors.primary }]}>{stats.activeBookings}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('completedTripsMetricsLabel')}</Text>
          <Text style={[styles.value, { color: colors.success }]}>{stats.completedBookings}</Text>
        </View>
      </BaseCard>

      {/* PLATFORM HEALTH */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('platformModerationLabel')}</Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('pendingDriverVerifications')}</Text>
          <Text
            style={[
              styles.value,
              stats.pendingVerifications > 0 ? { color: '#D97706' } : { color: colors.textPrimary },
            ]}
          >
            {stats.pendingVerifications}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('openIncidentReports')}</Text>
          <Text
            style={[
              styles.value,
              stats.openReports > 0 ? { color: colors.danger } : { color: colors.textPrimary },
            ]}
          >
            {stats.openReports}
          </Text>
        </View>
      </BaseCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.lg },
  card: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  label: { fontSize: 14 },
  value: { fontSize: 16, fontWeight: 'bold' },
  barContainer: { height: 12, flexDirection: 'row', borderRadius: 6, overflow: 'hidden', marginVertical: 8 },
  barFill: { height: '100%' },
  legendRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 8 },
  legendText: { fontSize: 12 },
});
