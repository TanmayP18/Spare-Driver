import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Banknote,
  Building2,
  CalendarDays,
  Car,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  MapPin,
  Printer,
  Receipt,
  Share2,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { getAuth } from '@react-native-firebase/auth';
import { makeShadow, theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, DriverSummary } from '../../types';
import { CONFIRMATION_DEPOSIT, PLATFORM_FEE, formatCurrency } from '../../utils/pricingUtils';
import {
  calculateMonthlyEarningsSummary,
  printMonthlyReport,
  shareMonthlyReportPdf,
} from '../../utils/pdfReportGenerator';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { GradientSurface } from '../../components/GradientSurface';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { createSubmitLock } from '../../utils/submitGuard';
import { getTodayIST } from '../../utils/tripDateGateUtils';

/** Translation values for this badge carry a leading check glyph; the UI renders an icon instead. */
const stripGlyph = (s: string) => s.replace(/^[✓✔]\s*/, '');

export const MonthlyEarningsReport = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  // The current month in India, whatever the phone's time zone is.
  const currentMonthKey = getTodayIST().slice(0, 7);
  const [selectedYear, setSelectedYear] = useState<number>(Number(currentMonthKey.slice(0, 4)));
  const [selectedMonth, setSelectedMonth] = useState<number>(Number(currentMonthKey.slice(5))); // 1-12
  const isCurrentMonth = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}` >= currentMonthKey;

  const [driverProfile, setDriverProfile] = useState<DriverSummary | null>(null);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;

  const loadData = async () => {
    try {
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const [profile, bookings] = await Promise.all([
          DriverService.getDriverById(uid),
          BookingService.getDriverBookings(uid, { throwOnError: true }),
        ]);
        if (profile) setDriverProfile(profile);
        setAllBookings(bookings || []);
        setLoadFailed(false);
      }
    } catch (e: any) {
      console.warn('Failed to load monthly earnings data:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const summary = useMemo(() => {
    return calculateMonthlyEarningsSummary(
      allBookings,
      {
        id: driverProfile?.id,
        name: driverProfile?.name || t('driverLabel'),
        phone: (driverProfile as any)?.phone || '',
      },
      selectedYear,
      selectedMonth
    );
  }, [allBookings, driverProfile, selectedYear, selectedMonth, t]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (isCurrentMonth) return;
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const handlePrint = async () => {
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      const success = await printMonthlyReport(summary);
      if (!success) {
        appAlert(t('error'), t('couldNotOpenPrintPreview'), undefined, { variant: 'warning' });
      }
    } catch (err) {
      console.warn('Statement not printed:', err);
      appAlert(t('error'), t('failedPrintReport'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleShare = async () => {
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await shareMonthlyReportPdf(summary);
    } catch (err) {
      console.warn('Statement not shared:', err);
      appAlert(t('error'), t('failedGeneratePdf'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          {t('loadingMonthlyReport')}
        </Text>
      </View>
    );
  }

  if (loadFailed && allBookings.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <LoadFailedState onRetry={onRefresh} />
      </View>
    );
  }

  const monthLabel = t(`month_${selectedMonth}` as any);

  const MoneyLine = ({ label, value }: { label: string; value: number }) => (
    <View style={styles.moneyLine}>
      <Text style={[styles.moneyLineLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[styles.moneyLineValue, { color: colors.textPrimary }]}>
        {formatCurrency(value)}
      </Text>
    </View>
  );

  const SettlementPill = ({
    icon: Icon,
    label,
    value,
    bg,
    fg,
  }: {
    icon: LucideIcon;
    label: string;
    value: number;
    bg: string;
    fg: string;
  }) => (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Icon size={16} color={fg} />
      <Text style={[styles.pillLabel, { color: fg }]}>
        {label}
      </Text>
      <Text style={[styles.pillValue, { color: fg }]}>{formatCurrency(value)}</Text>
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + theme.spacing.xl },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      {/* MONTH STEPPER */}
      <AppCard variant="outlined" padding="sm" style={styles.block}>
        <View style={styles.stepperRow}>
          <TouchableOpacity
            style={[styles.stepBtn, { backgroundColor: colors.surfaceSunken }]}
            onPress={handlePrevMonth}
            accessibilityRole="button"
            accessibilityLabel={t('previousMonthLabel')}
            hitSlop={theme.hitSlop}
          >
            <ChevronLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.stepperCenter}>
            <View style={styles.stepperTitleRow}>
              <CalendarDays size={16} color={colors.textSecondary} />
              <Text style={[styles.monthText, { color: colors.textPrimary }]}>
                {monthLabel} {selectedYear}
              </Text>
            </View>
            <Text style={[styles.regionSubText, { color: colors.textSecondary }]}>
              {t('serviceRegionLabel')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.stepBtn, { backgroundColor: colors.surfaceSunken, opacity: isCurrentMonth ? 0.4 : 1 }]}
            onPress={handleNextMonth}
            disabled={isCurrentMonth}
            accessibilityState={{ disabled: isCurrentMonth }}
            testID="earnings-next-month"
            accessibilityRole="button"
            accessibilityLabel={t('nextMonthLabel')}
            hitSlop={theme.hitSlop}
          >
            <ChevronRight size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </AppCard>

      {/* GROSS REVENUE HERO */}
      <GradientSurface preset="hero" style={[styles.hero, makeShadow(2, colors.shadow)]} testID="earnings-hero">
        <View style={styles.heroTopRow}>
          <TrendingUp size={18} color={colors.textOnHeroMuted} />
          <Text style={[styles.heroLabel, { color: colors.textOnHeroMuted }]}>
            {t('totalGrossRevenueLabel')}
          </Text>
        </View>
        <Text
          style={[styles.heroValue, { color: colors.textOnHero }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCurrency(summary.totalGrossRevenue)}
        </Text>
        <Text style={[styles.heroSub, { color: colors.textOnHeroMuted }]}>
          {t('earningsPlusReimbursements')}
        </Text>
        <View style={[styles.heroDivider, { backgroundColor: colors.gradientChipBorder }]} />
        <View style={[styles.heroChip, { backgroundColor: colors.gradientChip }]}>
          <CheckCircle size={16} color={colors.textOnHero} />
          <Text style={[styles.heroChipText, { color: colors.textOnHero }]}>
            {t('completedTripsUpper')}
          </Text>
          <Text style={[styles.heroChipValue, { color: colors.textOnHero }]}>
            {summary.completedTripCount}
          </Text>
        </View>
        <Text style={[styles.heroFootnote, { color: colors.textOnHeroMuted }]}>
          {t('twoPartyConfirmed')}
        </Text>
      </GradientSurface>

      {/* TWO COLUMNS: SERVICE EARNINGS vs REIMBURSEMENTS */}
      <View style={styles.twoCol}>
        <AppCard variant="elevated" padding="md" style={styles.colCard}>
          <IconBadge icon={Wallet} tone="success" size="sm" />
          <Text style={[styles.colLabel, { color: colors.textSecondary }]}>
            {t('driverServiceEarningsUpper')}
          </Text>
          <Text
            style={[styles.colValue, { color: colors.success }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatCurrency(summary.totalDriverEarnings)}
          </Text>
          <Text style={[styles.colSub, { color: colors.textSecondary }]}>
            {t('baseDutyAndOvertime')}
          </Text>
        </AppCard>

        <AppCard variant="elevated" padding="md" style={styles.colCard}>
          <IconBadge icon={Receipt} tone="warning" size="sm" />
          <Text style={[styles.colLabel, { color: colors.textSecondary }]}>
            {t('customerReimbursementsUpper')}
          </Text>
          <Text
            style={[styles.colValue, { color: colors.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatCurrency(summary.totalCustomerReimbursements)}
          </Text>
          <Text style={[styles.colSub, { color: colors.textSecondary }]}>
            {t('foodAndTollsSummary')}
          </Text>
          <View style={[styles.colDivider, { backgroundColor: colors.borderSubtle }]} />
          <MoneyLine label={t('foodAllowance')} value={summary.totalFoodAllowance} />
          <MoneyLine label={t('tollsAndParkingLabel')} value={summary.totalTollsAndExtras} />
        </AppCard>
      </View>

      {/* SETTLEMENT PILLS */}
      <CollapsibleCard title={t('mePaidHow')} icon={Banknote} tone="success" style={styles.block} testID="earnings-paid-how">
        <View style={styles.pillsWrap}>
          <SettlementPill
            icon={Banknote}
            label={t('directCashUpiShort')}
            value={summary.totalDirectCashUpiCollected}
            bg={colors.successSoft}
            fg={colors.successSoftText}
          />
          <SettlementPill
            icon={Building2}
            label={t('platformSettlementsShort')}
            value={summary.totalPlatformSettlements}
            bg={colors.primarySoft}
            fg={colors.primarySoftText}
          />
          <SettlementPill
            icon={Receipt}
            label={t('platformFeesShort')}
            value={summary.totalPlatformFeesDeducted}
            bg={colors.neutralSoft}
            fg={colors.neutralSoftText}
          />
          <Text style={[styles.feeNote, { color: colors.textSecondary }]}>
            {t('reportFeePaidByCustomerNote', { fee: formatCurrency(PLATFORM_FEE), total: formatCurrency(CONFIRMATION_DEPOSIT) })}
          </Text>
        </View>
      </CollapsibleCard>

      {/* PRINT & SHARE (native Kotlin PDF hooks) */}
      <View style={styles.actionRow}>
        <PrimaryButton
          title={actionLoading ? t('processingLabel') : t('printSavePdfBtn')}
          onPress={handlePrint}
          disabled={actionLoading}
          variant="primary"
          icon={Printer}
          style={styles.actionButton}
        />
        <PrimaryButton
          title={actionLoading ? t('processingLabel') : t('sharePdfBtn')}
          onPress={handleShare}
          disabled={actionLoading}
          variant="outline"
          icon={Share2}
          style={styles.actionButton}
        />
      </View>

      {/* TRIP LEDGER */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('completedBookingsCount', { count: summary.completedTripCount })}
      </Text>

      {summary.items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('s2MonthEmptyTitle', { month: monthLabel, year: selectedYear })}
          body={t('noCompletedTripsMonthDesc1')}
          actionLabel={t('s2SeeRequests')}
          onAction={() => navigation.navigate('DriverMainTabs', { screen: 'Requests' })}
          testID="earnings-empty"
        />
      ) : (
        summary.items.map(item => {
          const isComp = !!item.isLateCancelCompensation;
          return (
            <CollapsibleCard
              key={item.id}
              title={item.customerName}
              summary={[
                formatIsoToDisplay(item.date),
                `${item.tripType === 'outstation' ? t('outstation') : t('localWithinCity')} (${item.daysCount} ${
                  item.daysCount > 1 ? t('daysPlural') : t('daySingular')
                })`,
                isComp ? t('lateCancelCompBadge') : stripGlyph(t('settledCheck')),
              ].join(' · ')}
              value={formatCurrency(item.tripTotal)}
              icon={item.tripType === 'outstation' ? Car : MapPin}
              tone={isComp ? 'warning' : 'success'}
              style={styles.itemCard}
            >
              <View style={[styles.itemBreakdown, { backgroundColor: colors.surfaceSunken }]}>
                <View style={styles.itemCol}>
                  <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                    {t('baseFareLabel')}
                  </Text>
                  <Text style={[styles.itemVal, { color: colors.textPrimary }]}>
                    {formatCurrency(item.baseFare)}
                  </Text>
                </View>
                <View style={styles.itemCol}>
                  <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                    {t('foodAllowance')}
                  </Text>
                  <Text style={[styles.itemVal, { color: colors.textPrimary }]}>
                    {formatCurrency(item.foodAllowance)}
                  </Text>
                </View>
                <View style={styles.itemCol}>
                  <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                    {t('tollsExtrasShort')}
                  </Text>
                  <Text style={[styles.itemVal, { color: colors.textPrimary }]}>
                    {formatCurrency(item.tollsAndExtras)}
                  </Text>
                </View>
              </View>
            </CollapsibleCard>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  block: { marginBottom: theme.spacing.md },

  stepperRow: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: {
    width: theme.minTouch,
    height: theme.minTouch,
    borderRadius: theme.radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  stepperCenter: { flex: 1, alignItems: 'center', paddingHorizontal: theme.spacing.sm },
  stepperTitleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  monthText: { ...theme.typography.subheading },
  regionSubText: { ...theme.typography.small, marginTop: theme.spacing.xxs, textAlign: 'center' },

  hero: {
    borderRadius: theme.radii.xl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  heroLabel: { ...theme.typography.label, flex: 1 },
  heroValue: {
    fontSize: 34,
    fontWeight: '800',
    marginTop: theme.spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  heroSub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  heroDivider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  heroChipText: { ...theme.typography.label, flex: 1 },
  heroChipValue: {
    ...theme.typography.subheading,
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },
  heroFootnote: { ...theme.typography.small, marginTop: theme.spacing.xs },

  twoCol: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  colCard: { flex: 1, minWidth: 0 },
  colLabel: { ...theme.typography.micro, marginTop: theme.spacing.sm, fontWeight: '700' },
  colValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: theme.spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  colSub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  colDivider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.sm },
  moneyLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xxs,
    gap: theme.spacing.xs,
  },
  moneyLineLabel: { ...theme.typography.micro, flex: 1 },
  moneyLineValue: {
    ...theme.typography.small,
    fontWeight: '700',
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },

  pillsWrap: { gap: theme.spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    minHeight: 44,
    paddingVertical: theme.spacing.xs,
  },
  pillLabel: { ...theme.typography.label, flex: 1 },
  pillValue: {
    ...theme.typography.bodyMd,
    fontWeight: '800',
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },

  feeNote: { ...theme.typography.small },
  actionRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  actionButton: { flex: 1 },

  sectionTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },


  itemCard: { marginBottom: theme.spacing.sm },
  itemBreakdown: {
    flexDirection: 'row',
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  itemCol: { flex: 1, minWidth: 0 },
  itemLabel: { ...theme.typography.micro, marginBottom: theme.spacing.xxs },
  itemVal: { ...theme.typography.small, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
