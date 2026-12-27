import React, { useEffect, useState, useMemo } from 'react';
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
  Clock,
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
import { theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppCard } from '../../components/AppCard';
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

// Navy hero surface (spec): applied inline only, never via StyleSheet.
const HERO_BG_LIGHT = '#1E3A8A';
const HERO_BG_DARK = '#0F1A33';
const HERO_TEXT = '#FFFFFF';
const HERO_TEXT_SUB = 'rgba(255,255,255,0.82)';
const HERO_DIVIDER = 'rgba(255,255,255,0.18)';
const HERO_CHIP_BG = 'rgba(255,255,255,0.12)';

/** Translation values for this badge carry a leading check glyph; the UI renders an icon instead. */
const stripGlyph = (s: string) => s.replace(/^[✓✔]\s*/, '');

export const MonthlyEarningsReport = ({ navigation }: any) => {
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 1-12

  const [driverProfile, setDriverProfile] = useState<DriverSummary | null>(null);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    try {
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const [profile, bookings] = await Promise.all([
          DriverService.getDriverById(uid),
          BookingService.getDriverBookings(uid),
        ]);
        setDriverProfile(profile || null);
        setAllBookings(bookings || []);
      }
    } catch (e: any) {
      console.warn('Failed to load monthly earnings data:', e);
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
  }, [allBookings, driverProfile, selectedYear, selectedMonth]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const handlePrint = async () => {
    setActionLoading(true);
    try {
      const success = await printMonthlyReport(summary);
      if (!success) {
        appAlert(t('error'), t('couldNotOpenPrintPreview'), undefined, { variant: 'warning' });
      }
    } catch (err: any) {
      appAlert(t('error'), err.message || t('failedPrintReport'), undefined, { variant: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = async () => {
    setActionLoading(true);
    try {
      await shareMonthlyReportPdf(summary);
    } catch (err: any) {
      appAlert(t('error'), err.message || t('failedGeneratePdf'), undefined, { variant: 'danger' });
    } finally {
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
            style={[styles.stepBtn, { backgroundColor: colors.surfaceSunken }]}
            onPress={handleNextMonth}
            accessibilityRole="button"
            accessibilityLabel={t('nextMonthLabel')}
            hitSlop={theme.hitSlop}
          >
            <ChevronRight size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </AppCard>

      {/* NAVY GROSS REVENUE HERO */}
      <View style={[styles.hero, { backgroundColor: isDark ? HERO_BG_DARK : HERO_BG_LIGHT }]}>
        <View style={styles.heroTopRow}>
          <TrendingUp size={18} color={HERO_TEXT_SUB} />
          <Text style={[styles.heroLabel, { color: HERO_TEXT_SUB }]}>
            {t('totalGrossRevenueLabel')}
          </Text>
        </View>
        <Text
          style={[styles.heroValue, { color: HERO_TEXT }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCurrency(summary.totalGrossRevenue)}
        </Text>
        <Text style={[styles.heroSub, { color: HERO_TEXT_SUB }]}>
          {t('earningsPlusReimbursements')}
        </Text>
        <View style={[styles.heroDivider, { backgroundColor: HERO_DIVIDER }]} />
        <View style={[styles.heroChip, { backgroundColor: HERO_CHIP_BG }]}>
          <CheckCircle size={16} color={HERO_TEXT} />
          <Text style={[styles.heroChipText, { color: HERO_TEXT }]}>
            {t('completedTripsUpper')}
          </Text>
          <Text style={[styles.heroChipValue, { color: HERO_TEXT }]}>
            {summary.completedTripCount}
          </Text>
        </View>
        <Text style={[styles.heroFootnote, { color: HERO_TEXT_SUB }]}>
          {t('twoPartyConfirmed')}
        </Text>
      </View>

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
        <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
          <IconBadge icon={FileText} tone="neutral" size="lg" />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            {t('noCompletedTripsInMonth', { month: monthLabel, year: selectedYear })}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            {t('noCompletedTripsMonthDesc1')}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            {t('noCompletedTripsMonthDesc2')}
          </Text>
        </AppCard>
      ) : (
        summary.items.map(item => {
          const isComp = !!item.isLateCancelCompensation;
          return (
            <AppCard key={item.id} variant="elevated" padding="md" style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={styles.itemHeaderText}>
                  <Text
                    style={[styles.itemCustomer, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.customerName}
                  </Text>
                  <View style={styles.itemMetaRow}>
                    <Clock size={12} color={colors.textSecondary} />
                    <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                      {item.date}
                    </Text>
                  </View>
                  <View style={styles.itemMetaRow}>
                    {item.tripType === 'outstation' ? (
                      <Car size={12} color={colors.textSecondary} />
                    ) : (
                      <MapPin size={12} color={colors.textSecondary} />
                    )}
                    <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                      {item.tripType === 'outstation' ? t('outstation') : t('localWithinCity')} (
                      {item.daysCount} {item.daysCount > 1 ? t('daysPlural') : t('daySingular')})
                    </Text>
                  </View>
                </View>
                <View style={styles.itemTotalCol}>
                  <Text style={[styles.itemTotal, { color: colors.textPrimary }]}>
                    {formatCurrency(item.tripTotal)}
                  </Text>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: isComp ? colors.warningSoft : colors.successSoft },
                    ]}
                  >
                    {isComp ? null : <CheckCircle size={12} color={colors.successSoftText} />}
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: isComp ? colors.warningSoftText : colors.successSoftText },
                      ]}
                    >
                      {isComp ? t('lateCancelCompBadge') : stripGlyph(t('settledCheck'))}
                    </Text>
                  </View>
                </View>
              </View>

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
            </AppCard>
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

  pillsWrap: { gap: theme.spacing.sm, marginBottom: theme.spacing.md },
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

  emptyCard: { alignItems: 'center', gap: theme.spacing.sm },
  emptyTitle: { ...theme.typography.subheading, textAlign: 'center' },
  emptyDesc: { ...theme.typography.bodyMd, textAlign: 'center' },

  itemCard: { marginBottom: theme.spacing.sm },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  itemHeaderText: { flex: 1, minWidth: 0 },
  itemCustomer: { ...theme.typography.bodyLg, fontWeight: '700' },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xxs,
  },
  itemSub: { ...theme.typography.small, flexShrink: 1 },
  itemTotalCol: { alignItems: 'flex-end', flexShrink: 0 },
  itemTotal: { ...theme.typography.subheading, fontVariant: ['tabular-nums'] },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    marginTop: theme.spacing.xs,
  },
  statusPillText: { ...theme.typography.micro, fontWeight: '700' },
  itemBreakdown: {
    flexDirection: 'row',
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  itemCol: { flex: 1, minWidth: 0 },
  itemLabel: { ...theme.typography.micro, marginBottom: theme.spacing.xxs },
  itemVal: { ...theme.typography.small, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
