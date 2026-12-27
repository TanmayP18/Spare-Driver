import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Users,
  Navigation,
  ShieldCheck,
  Flag,
  IndianRupee,
  ChevronRight,
  LogOut,
  Activity,
  BarChart3,
  Building2,
  Car,
  LucideIcon,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { CustomerVerificationService } from '../../services/customerVerificationService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { AdminStats } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge, IconBadgeTone } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionHeader } from '../../components/SectionHeader';
import { ThemeSelector } from '../../components/ThemeSelector';
import { LanguageSelector } from '../../components/LanguageSelector';
import { AuthService } from '../../services/authService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/pricingUtils';

export const AdminHome = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [ownerDocsPending, setOwnerDocsPending] = useState(0);
  const [companiesPending, setCompaniesPending] = useState(0);
  const rateCard = useLiveRateCard();
  const [refreshing, setRefreshing] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadData = async () => {
    CustomerVerificationService.getPendingCount()
      .then(setOwnerDocsPending)
      .catch((e) => console.warn('Owner verification count not loaded:', e));
    TravelCompanyService.getPendingVerificationCount()
      .then(setCompaniesPending)
      .catch((e) => console.warn('Travel company count not loaded:', e));
    try {
      setStats(await AdminService.getStatistics());
    } catch (e) {
      console.warn('Error loading admin home data:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadData);
    loadData();
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    appAlert(t('logout'), t('confirmLogout'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('logout'),
        style: 'destructive',
        onPress: async () => {
          await AuthService.logout();
        },
      },
    ], { variant: 'danger' });
  };

  if (!stats) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const navyBg = colors.primary;
  const onNavy = colors.textOnPrimary;
  const onNavySub = `${colors.textOnPrimary}D1`;
  const navyChip = `${colors.textOnPrimary}24`;

  const kpis: { key: string; value: number; label: string; icon: LucideIcon; tone: IconBadgeTone; alert: boolean }[] = [
    { key: 'users', value: stats.totalUsers, label: t('totalUsersLabel'), icon: Users, tone: 'primary', alert: false },
    { key: 'trips', value: stats.activeBookings, label: t('activeTripsLabel'), icon: Navigation, tone: 'info', alert: false },
    {
      key: 'verif',
      value: stats.pendingVerifications,
      label: t('pendingVerificationsLabel'),
      icon: ShieldCheck,
      tone: 'warning',
      alert: stats.pendingVerifications > 0,
    },
    {
      key: 'reports',
      value: stats.openReports,
      label: t('openReportsLabel'),
      icon: Flag,
      tone: 'danger',
      alert: stats.openReports > 0,
    },
  ];

  const actions: { key: string; title: string; icon: LucideIcon; tone: IconBadgeTone; route: string; note?: string }[] = [
    { key: 'rates', title: t('manageStandardRates'), icon: IndianRupee, tone: 'primary', route: 'AdminRateCard' },
    { key: 'verif', title: t('reviewVerifications'), icon: ShieldCheck, tone: 'warning', route: 'VerificationQueue' },
    {
      key: 'ownerDocs',
      title: t('covTitle'),
      icon: Car,
      tone: 'success',
      route: 'CustomerVerifications',
      note: ownerDocsPending > 0 ? t('covPendingCount', { count: ownerDocsPending }) : undefined,
    },
    {
      key: 'companies',
      title: t('tcaTitle'),
      icon: Building2,
      tone: 'primary',
      route: 'TravelCompanyVerifications',
      note: companiesPending > 0 ? t('covPendingCount', { count: companiesPending }) : undefined,
    },
    { key: 'reports', title: t('reviewReports'), icon: Flag, tone: 'danger', route: 'ReportsList' },
    { key: 'users', title: t('manageUsers'), icon: Users, tone: 'info', route: 'UserManagement' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* NAVY OPS HEADER */}
      <View style={[styles.hero, { backgroundColor: navyBg }]}>
        <View style={styles.heroTop}>
          <View style={[styles.heroIcon, { backgroundColor: navyChip }]}>
            <BarChart3 size={22} color={onNavy} />
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={[styles.heroTitle, { color: onNavy }]}>
              {t('adminDashboard')}
            </Text>
            <Text style={[styles.heroSub, { color: onNavySub }]}>
              {t('overviewHeading')}
            </Text>
          </View>
        </View>
        <View style={styles.heroBottom}>
          <View style={[styles.statusPill, { backgroundColor: navyChip }]}>
            <Activity size={14} color={onNavy} />
            <Text style={[styles.statusPillText, { color: onNavy }]}>{t('a7_systemLive')}</Text>
          </View>
          <LanguageSelector compact />
        </View>
      </View>

      {/* KPI GRID */}
      <View style={styles.grid}>
        {kpis.map(k => (
          <AppCard
            key={k.key}
            variant={k.alert ? 'tinted' : 'elevated'}
            padding="md"
            style={styles.gridItem}
            accessibilityLabel={`${k.label} ${k.value}`}
          >
            <IconBadge icon={k.icon} tone={k.tone} size="md" shape="rounded" solid={k.alert} />
            <Text
              style={[
                styles.kpiValue,
                theme.tabularNums,
                { color: k.alert ? (k.tone === 'danger' ? colors.danger : colors.warningSoftText) : colors.textPrimary },
              ]}
            >
              {k.value}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
              {k.label}
            </Text>
          </AppCard>
        ))}
      </View>

      {/* RATE SNAPSHOT */}
      <SectionHeader
        title={t('centralPlatformRates')}
        actionLabel={t('editRatesLink')}
        onAction={() => navigation.navigate('AdminRateCard')}
      />
      <AppCard variant="outlined" padding="md" style={styles.block}>
        <View style={styles.rateHeader}>
          <IconBadge icon={IndianRupee} tone="primary" size="sm" />
          <Text style={[styles.rateVersion, { color: colors.textPrimary }]}>
            {t('standardRateCardVersion', { version: rateCard.version })}
          </Text>
        </View>
        <View style={[styles.rateRow, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>
            {t('localShort')}
          </Text>
          <Text style={[styles.rateValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {formatCurrency(rateCard.dailyRateLocal)}
            {t('perDay')}
          </Text>
        </View>
        <View style={[styles.rateRow, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>
            {t('outstationShort')}
          </Text>
          <Text style={[styles.rateValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {formatCurrency(rateCard.dailyRateOutstation)}
            {t('perDay')}
          </Text>
        </View>
        <Text style={[styles.rateSub, theme.tabularNums, { color: colors.textSecondary }]}>
          {t('rateSubSummary', {
            hours: rateCard.standardDutyHours,
            extra: formatCurrency(rateCard.extraHourRate),
            food: formatCurrency(rateCard.foodAllowancePerDay),
          })}
        </Text>
      </AppCard>

      {/* QUICK ACTIONS */}
      <SectionHeader title={t('quickActions')} />
      <View style={styles.block}>
        {actions.map(a => (
          <AppCard
            key={a.key}
            variant="elevated"
            padding="md"
            onPress={() => navigation.navigate(a.route)}
            style={styles.actionCard}
            accessibilityLabel={a.title}
          >
            <View style={styles.actionRow}>
              <IconBadge icon={a.icon} tone={a.tone} size="md" />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                {a.title}
              </Text>
              {a.note ? (
                <Text style={[styles.actionNote, { color: colors.warningSoftText, backgroundColor: colors.warningSoft }]}>
                  {a.note}
                </Text>
              ) : null}
              <ChevronRight size={20} color={colors.textSecondary} />
            </View>
          </AppCard>
        ))}
      </View>

      {/* PREFERENCES */}
      <SectionHeader title={t('theme')} />
      <View style={styles.block}>
        <ThemeSelector />
      </View>
      <SectionHeader title={t('language')} />
      <View style={styles.block}>
        <LanguageSelector />
      </View>

      <PrimaryButton
        title={t('logout')}
        onPress={handleLogout}
        variant="danger"
        icon={LogOut}
        fullWidth
        style={styles.logout}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  actionNote: {
    ...theme.typography.micro,
    borderRadius: theme.radii.pill,
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  hero: { borderRadius: theme.radii.xl, padding: theme.spacing.md, marginBottom: theme.spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  heroTextWrap: { flex: 1 },
  heroTitle: { fontSize: 22, fontWeight: '800' },
  heroSub: { fontSize: 13, marginTop: 2 },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
  },
  statusPillText: { fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  gridItem: { width: '48%', marginBottom: 12 },
  kpiValue: { fontSize: 26, fontWeight: '800', marginTop: theme.spacing.sm },
  kpiLabel: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  block: { marginBottom: theme.spacing.lg },
  rateHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  rateVersion: { flex: 1, fontSize: 15, fontWeight: '700' },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.sm,
  },
  rateLabel: { flex: 1, fontSize: 14 },
  rateValue: { flexShrink: 0, fontSize: 16, fontWeight: '700' },
  rateSub: { fontSize: 12, marginTop: theme.spacing.xs, lineHeight: 18 },
  actionCard: { marginBottom: theme.spacing.sm },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionTitle: { flex: 1, fontSize: 15, fontWeight: '600' },
  logout: { marginTop: theme.spacing.sm },
});
