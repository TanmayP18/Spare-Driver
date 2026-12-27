import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Users, Navigation, CheckCircle2, ShieldCheck, Flag, BarChart3, LucideIcon } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { AdminStats } from '../../types';
import { AppCard } from '../../components/AppCard';
import { LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { IconBadge, IconBadgeTone } from '../../components/IconBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const AdminStatistics = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadStats = async () => {
    setFailed(false);
    try {
      const data = await AdminService.getStatistics();
      // A failed read comes back as zeros, which must never be shown as real figures.
      if (data.loadFailed) setFailed(true);
      else setStats(data);
    } catch (e) {
      setFailed(true);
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
        {failed ? (
          <LoadFailedState onRetry={loadStats} />
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  // Travel companies and admins are users too, so the bar adds up to the total.
  const others = Math.max(0, stats.totalUsers - stats.customers - stats.drivers);
  const othersPercent = stats.totalUsers > 0 ? (others / stats.totalUsers) * 100 : 0;
  const customerPercent = stats.totalUsers > 0 ? (stats.customers / stats.totalUsers) * 100 : 0;
  const driverPercent = stats.totalUsers > 0 ? (stats.drivers / stats.totalUsers) * 100 : 0;

  const renderRow = (
    icon: LucideIcon,
    tone: IconBadgeTone,
    label: string,
    value: number,
    valueColor: string,
    last?: boolean,
  ) => (
    <View
      style={[
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
      ]}
    >
      <IconBadge icon={icon} tone={tone} size="sm" shape="rounded" />
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[styles.value, theme.tabularNums, { color: valueColor }]}>{value}</Text>
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <ScreenHero icon={BarChart3} title={t('platformAnalytics')} subtitle={t('s2StatsSub')} testID="admin-stats-hero" />
      {failed ? (
        <Text
          style={[styles.stale, { color: colors.warningSoftText, backgroundColor: colors.warningSoft }]}
          testID="admin-stats-stale"
        >
          {t('s2RefreshFailed')}
        </Text>
      ) : null}

      {/* USER DISTRIBUTION */}
      <AppCard variant="outlined" style={styles.card}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('userDistribution')}</Text>
        {renderRow(Users, 'primary', t('totalRegisteredUsers'), stats.totalUsers, colors.textPrimary, true)}

        <View style={[styles.barContainer, { backgroundColor: colors.surfaceSunken }]}>
          <View style={[styles.barFill, { width: `${customerPercent}%`, backgroundColor: colors.primary }]} />
          <View style={[styles.barFill, { width: `${driverPercent}%`, backgroundColor: colors.success }]} />
          <View style={[styles.barFill, { width: `${othersPercent}%`, backgroundColor: colors.warning }]} />
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.legendText, theme.tabularNums, { color: colors.textSecondary }]}>
              {t('customersCountLegend', { count: stats.customers })}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.legendText, theme.tabularNums, { color: colors.textSecondary }]}>
              {t('driversCountLegend', { count: stats.drivers })}
            </Text>
          </View>
          {others > 0 ? (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
              <Text style={[styles.legendText, theme.tabularNums, { color: colors.textSecondary }]}>
                {t('s2OthersLegend', { count: others })}
              </Text>
            </View>
          ) : null}
        </View>
      </AppCard>

      {/* BOOKING METRICS */}
      <AppCard variant="outlined" style={styles.card}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('tripBookingMetrics')}</Text>
        {renderRow(Navigation, 'info', t('activeTripsMetricsLabel'), stats.activeBookings, colors.primary)}
        {renderRow(CheckCircle2, 'success', t('completedTripsMetricsLabel'), stats.completedBookings, colors.success, true)}
      </AppCard>

      {/* PLATFORM HEALTH */}
      <AppCard variant="outlined" style={styles.card}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('platformModerationLabel')}</Text>
        {renderRow(
          ShieldCheck,
          'warning',
          t('pendingDriverVerifications'),
          stats.pendingVerifications,
          stats.pendingVerifications > 0 ? colors.warning : colors.textPrimary,
        )}
        {renderRow(
          Flag,
          'danger',
          t('openIncidentReports'),
          stats.openReports,
          stats.openReports > 0 ? colors.danger : colors.textPrimary,
          true,
        )}
      </AppCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  stale: {
    ...theme.typography.small,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  card: { marginBottom: theme.spacing.md },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  label: { flex: 1, fontSize: 14 },
  value: { flexShrink: 0, fontSize: 18, fontWeight: '800' },
  barContainer: { height: 12, flexDirection: 'row', borderRadius: 6, overflow: 'hidden', marginVertical: theme.spacing.sm },
  barFill: { height: '100%' },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md, marginTop: theme.spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendText: { fontSize: 12 },
});
