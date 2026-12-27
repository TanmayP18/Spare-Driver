import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flag, ChevronRight, User, UserX, Calendar } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { Report } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  ReportStatusPill,
  SeverityPill,
  SosEmergencyPill,
  getReportSeverity,
  formatReportCategory,
  isSosReport,
} from './adminBadges';

export const ReportsList = ({ navigation }: any) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadReports = async () => {
    try {
      const data = await AdminService.getReports();
      setReports(data);
    } catch (e) {
      console.warn('Error loading reports:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      await loadReports();
      setLoading(false);
    });
    loadReports().finally(() => setLoading(false));
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const renderParty = (Icon: typeof User, label: string, name: string) => (
    <View style={styles.partyRow}>
      <Icon size={14} color={colors.textSecondary} />
      <Text style={[styles.partyLabel, { color: colors.textSecondary }]}>
        {label}{' '}
        <Text style={[styles.partyName, { color: colors.textPrimary }]}>{name}</Text>
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={reports}
        keyExtractor={item => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, theme.spacing.md) + theme.spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('ReportDetails', { reportId: item.id })}
            accessibilityRole="button"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <AppCard variant="elevated" style={styles.card}>
              <View style={styles.headerRow}>
                <IconBadge icon={Flag} tone="danger" size="sm" shape="rounded" />
                <Text style={[styles.category, { color: colors.textPrimary }]}>
                  {formatReportCategory(item.category)}
                </Text>
                <ChevronRight size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.badgeRow}>
                {isSosReport(item) ? <SosEmergencyPill /> : null}
                <SeverityPill severity={getReportSeverity(item)} />
                <ReportStatusPill status={item.status} />
              </View>
              {renderParty(User, t('reporterLabel'), item.reporterName)}
              {renderParty(UserX, t('reportedUserLabel'), item.reportedUserName)}
              <View style={[styles.footerRow, { borderTopColor: colors.borderSubtle }]}>
                <Calendar size={12} color={colors.textSecondary} />
                <Text style={[styles.date, theme.tabularNums, { color: colors.textSecondary }]}>
                  {item.date}
                </Text>
              </View>
            </AppCard>
          </Pressable>
        )}
        ListEmptyComponent={
          <AppCard variant="outlined" style={styles.emptyCard}>
            <IconBadge icon={Flag} tone="neutral" size="lg" />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('noReportsFound')}</Text>
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              {t('noReportsSubmittedDesc')}
            </Text>
          </AppCard>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: theme.spacing.sm, fontSize: 14 },
  list: { padding: theme.spacing.md },
  pressed: { opacity: 0.85 },
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  category: { flex: 1, fontSize: 15, fontWeight: '700' },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  partyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.xxs },
  partyLabel: { flex: 1, fontSize: 13 },
  partyName: { fontWeight: '600' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  date: { fontSize: 11 },
  emptyCard: { padding: theme.spacing.xl, alignItems: 'center', marginTop: theme.spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: theme.spacing.sm, marginBottom: theme.spacing.xs },
  empty: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
});
