import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  Building2,
  Car,
  ChartColumn,
  ChevronRight,
  Flag,
  IndianRupee,
  LogOut,
  LucideIcon,
  Navigation,
  Palette,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { AppText as Text } from '../../components/AppText';
import { IconBadge } from '../../components/IconBadge';
import { ProfileActionList } from '../../components/ProfileActions';
import { SectionHeader } from '../../components/SectionHeader';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAppearanceSummary } from '../../hooks/useAppearanceSummary';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { AdminService } from '../../services/adminService';
import { AuthService } from '../../services/authService';
import { CustomerVerificationService } from '../../services/customerVerificationService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { AdminStats } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { formatCurrency } from '../../utils/pricingUtils';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ScreenHero } from '../../components/ScreenHero';

/** Undefined while loading, null when it could not be read. A failed count is never shown as zero. */
type Count = number | null | undefined;

/** Admin home: what needs a decision first, then everything that can be managed. */
export const AdminHome = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>();
  const [ownerDocs, setOwnerDocs] = useState<Count>();
  const [companies, setCompanies] = useState<Count>();
  const [refreshing, setRefreshing] = useState(false);
  const rateCard = useLiveRateCard();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const appearanceSummary = useAppearanceSummary();

  const loadData = async () => {
    const readCount = (read: Promise<number>, set: (count: Count) => void) =>
      read.then(set).catch((e) => {
        console.warn('Review count not loaded:', e);
        set(null);
      });
    await Promise.all([
      readCount(CustomerVerificationService.getPendingCount(), setOwnerDocs),
      readCount(TravelCompanyService.getPendingVerificationCount(), setCompanies),
      AdminService.getStatistics()
        .then((next) => setStats(next.loadFailed ? null : next))
        .catch(() => setStats(null)),
    ]);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    loadData();
    return unsubscribe;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const logout = () =>
    appAlert(
      t('logout'),
      t('confirmLogout'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('logout'), style: 'destructive', onPress: () => AuthService.logout() },
      ],
      { variant: 'danger' },
    );

  const fromStats = (key: 'pendingVerifications' | 'openReports'): Count => (stats ? stats[key] : stats);
  const queue: { key: string; label: string; icon: LucideIcon; count: Count; route: string }[] = [
    { key: 'drivers', label: t('ahDriverQueue'), icon: ShieldCheck, count: fromStats('pendingVerifications'), route: 'VerificationQueue' },
    { key: 'owners', label: t('covTitle'), icon: Car, count: ownerDocs, route: 'CustomerVerifications' },
    { key: 'companies', label: t('tcaTitle'), icon: Building2, count: companies, route: 'TravelCompanyVerifications' },
    { key: 'reports', label: t('openReportsLabel'), icon: Flag, count: fromStats('openReports'), route: 'ReportsList' },
  ];
  const allClear = queue.every(({ count }) => count === 0);
  const anyFailed = queue.some(({ count }) => count === null);
  const waitingTotal = queue.reduce((sum, { count }) => sum + (count ?? 0), 0);
  const go = (route: string) => () => navigation.navigate(route);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <ScreenHero
        icon={ShieldCheck}
        title={t('s2AdminHeroTitle')}
        subtitle={
          anyFailed
            ? t('s2AdminHeroUnknown')
            : allClear
              ? t('ahAllClear')
              : waitingTotal > 0
                ? t('s2AdminHeroWaiting', { count: waitingTotal })
                : undefined
        }
        testID="admin-hero"
      />
      <SectionHeader title={t('ahNeedsReview')} />
      {queue.map(({ key, label, icon, count, route }) => {
        const waiting = typeof count === 'number' && count > 0;
        const shown = count === undefined ? '…' : count === null ? t('ahCountFailed') : String(count);
        return (
          <AppCard
            key={key}
            variant={waiting ? 'featured' : 'outlined'}
            padding="md"
            style={styles.queueCard}
            onPress={go(route)}
            accessibilityLabel={`${label}: ${shown}`}
            testID={`review-${key}`}
          >
            <View style={styles.row}>
              <IconBadge icon={icon} tone={waiting ? 'warning' : 'neutral'} size="md" solid={waiting} />
              <Text style={[styles.queueLabel, { color: colors.textPrimary }]}>{label}</Text>
              <Text
                style={[
                  styles.count,
                  waiting
                    ? { backgroundColor: colors.danger, color: colors.textOnDanger }
                    : { backgroundColor: colors.surfaceSunken, color: colors.textSecondary },
                  count === null && styles.countFailed,
                ]}
                testID={`review-${key}-count`}
              >
                {shown}
              </Text>
              <ChevronRight size={20} color={colors.textSecondary} />
            </View>
          </AppCard>
        );
      })}

      {anyFailed ? (
        <PrimaryButton
          title={t('uxRetry')}
          icon={RefreshCw}
          variant="outline"
          fullWidth
          loading={refreshing}
          disabled={refreshing}
          onPress={onRefresh}
          style={styles.retry}
          testID="admin-counts-retry"
        />
      ) : null}

      <SectionHeader title={t('ahManage')} style={styles.section} />
      <ProfileActionList
        actions={[
          {
            key: 'users',
            icon: Users,
            tone: 'info',
            label: t('manageUsers'),
            onPress: go('UserManagement'),
            badge: stats ? String(stats.totalUsers) : undefined,
            testID: 'admin-row-users',
          },
          {
            key: 'bookings',
            icon: Navigation,
            label: t('ahAllBookings'),
            onPress: go('AdminBookings'),
            badge: stats ? t('dpActiveCount', { count: stats.activeBookings }) : undefined,
            badgeActive: Boolean(stats?.activeBookings),
            testID: 'admin-row-bookings',
          },
          {
            key: 'rates',
            icon: IndianRupee,
            label: t('ahMinRates'),
            sub: t('dpRatesSub', {
              local: formatCurrency(rateCard.dailyRateLocal),
              outstation: formatCurrency(rateCard.dailyRateOutstation),
            }),
            onPress: go('AdminRateCard'),
            testID: 'admin-row-rates',
          },
          {
            key: 'stats',
            icon: ChartColumn,
            tone: 'success',
            label: t('platformAnalytics'),
            onPress: go('Stats'),
            testID: 'admin-row-stats',
          },
        ]}
      />

      <SectionHeader title={t('ahSettings')} style={styles.section} />
      <ProfileActionList
        actions={[
          {
            key: 'appearance',
            icon: Palette,
            label: t('phAppearance'),
            sub: appearanceSummary,
            onPress: go('AdminAppearance'),
            testID: 'admin-row-appearance',
          },
          { key: 'logout', icon: LogOut, tone: 'danger', label: t('logout'), onPress: logout, testID: 'admin-row-logout' },
        ]}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  section: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  retry: { marginTop: theme.spacing.md },
  queueCard: { marginTop: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm + 4 },
  queueLabel: { ...theme.typography.subheading, flex: 1 },
  // Words, not a number: kept narrow so the queue name beside it does not split.
  countFailed: { ...theme.typography.small, maxWidth: 64, borderRadius: theme.radii.md },
  count: {
    ...theme.typography.label,
    ...theme.tabularNums,
    minWidth: 32,
    textAlign: 'center',
    borderRadius: theme.radii.pill,
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
});
