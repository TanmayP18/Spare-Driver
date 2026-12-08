import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, DriverSummary } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import {
  calculateMonthlyEarningsSummary,
  printMonthlyReport,
  shareMonthlyReportPdf,
} from '../../utils/pdfReportGenerator';

export const MonthlyEarningsReport = ({ navigation }: any) => {
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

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
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  const handlePrint = async () => {
    setActionLoading(true);
    try {
      const success = await printMonthlyReport(summary);
      if (!success) {
        Alert.alert(t('error'), t('couldNotOpenPrintPreview'));
      }
    } catch (err: any) {
      Alert.alert(t('error'), err.message || t('failedPrintReport'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = async () => {
    setActionLoading(true);
    try {
      await shareMonthlyReportPdf(summary);
    } catch (err: any) {
      Alert.alert(t('error'), err.message || t('failedGeneratePdf'));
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

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* MONTH / YEAR SELECTOR */}
      <BaseCard style={[styles.selectorCard, { borderColor: colors.border }]}>
        <View style={styles.selectorRow}>
          <TouchableOpacity
            style={[styles.monthNavBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9' }]}
            onPress={handlePrevMonth}
            accessibilityLabel={t('previousMonthLabel')}
          >
            <Text style={[styles.monthNavBtnText, { color: colors.primary }]}>◀</Text>
          </TouchableOpacity>

          <View style={styles.monthDisplayCol}>
            <Text style={[styles.monthText, { color: colors.textPrimary }]}>
              {monthLabel} {selectedYear}
            </Text>
            <Text style={[styles.regionSubText, { color: colors.textSecondary }]}>
              {t('serviceRegionLabel')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.monthNavBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9' }]}
            onPress={handleNextMonth}
            accessibilityLabel={t('nextMonthLabel')}
          >
            <Text style={[styles.monthNavBtnText, { color: colors.primary }]}>▶</Text>
          </TouchableOpacity>
        </View>
      </BaseCard>

      {/* METRICS DASHBOARD */}
      <View style={styles.metricsGrid}>
        {/* Total Gross Revenue */}
        <BaseCard
          style={[
            styles.metricCard,
            {
              backgroundColor: isDark ? colors.surface : '#EFF6FF',
              borderColor: colors.primary,
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: colors.primary }]}>
            {t('totalGrossRevenueLabel')}
          </Text>
          <Text style={[styles.metricVal, { color: colors.primary }]}>
            {formatCurrency(summary.totalGrossRevenue)}
          </Text>
          <Text style={[styles.metricSub, { color: colors.textSecondary }]}>
            {t('earningsPlusReimbursements')}
          </Text>
        </BaseCard>

        {/* Completed Trips */}
        <BaseCard
          style={[
            styles.metricCard,
            {
              backgroundColor: isDark ? colors.surface : '#F8FAFC',
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
            {t('completedTripsUpper')}
          </Text>
          <Text style={[styles.metricVal, { color: colors.textPrimary }]}>
            {summary.completedTripCount}
          </Text>
          <Text style={[styles.metricSub, { color: colors.textSecondary }]}>
            {t('twoPartyConfirmed')}
          </Text>
        </BaseCard>
      </View>

      <View style={styles.metricsGrid}>
        {/* Driver Service Earnings */}
        <BaseCard
          style={[
            styles.metricCard,
            {
              backgroundColor: isDark ? colors.surface : '#ECFDF5',
              borderColor: '#10B981',
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: '#059669' }]}>
            {t('driverServiceEarningsUpper')}
          </Text>
          <Text style={[styles.metricVal, { color: '#059669' }]}>
            {formatCurrency(summary.totalDriverEarnings)}
          </Text>
          <Text style={[styles.metricSub, { color: colors.textSecondary }]}>
            {t('baseDutyAndOvertime')}
          </Text>
        </BaseCard>

        {/* Customer Reimbursements */}
        <BaseCard
          style={[
            styles.metricCard,
            {
              backgroundColor: isDark ? colors.surface : '#FFFBEB',
              borderColor: '#F59E0B',
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: '#D97706' }]}>
            {t('customerReimbursementsUpper')}
          </Text>
          <Text style={[styles.metricVal, { color: '#D97706' }]}>
            {formatCurrency(summary.totalCustomerReimbursements)}
          </Text>
          <Text style={[styles.metricSub, { color: colors.textSecondary }]}>
            {t('foodAndTollsSummary')}
          </Text>
        </BaseCard>
      </View>

      {/* REIMBURSEMENT & SETTLEMENT SPLIT NOTE */}
      <View style={[styles.breakdownNoteBox, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9', borderColor: colors.border }]}>
        <Text style={[styles.breakdownNoteText, { color: colors.textSecondary }]}>
          {t('foodAllowance')}:{' '}
          <Text style={{ fontWeight: 'bold', color: colors.textPrimary }}>
            {formatCurrency(summary.totalFoodAllowance)}
          </Text>
          {'   '}•{'   '}
          {t('tollsAndParkingLabel')}{' '}
          <Text style={{ fontWeight: 'bold', color: colors.textPrimary }}>
            {formatCurrency(summary.totalTollsAndExtras)}
          </Text>
        </Text>
        <Text style={[styles.breakdownNoteText, { color: colors.textSecondary, marginTop: 6 }]}>
          {t('directCashUpiShort')}:{' '}
          <Text style={{ fontWeight: 'bold', color: '#059669' }}>
            {formatCurrency(summary.totalDirectCashUpiCollected)}
          </Text>
          {'   '}•{'   '}
          {t('platformSettlementsShort')}:{' '}
          <Text style={{ fontWeight: 'bold', color: colors.primary }}>
            {formatCurrency(summary.totalPlatformSettlements)}
          </Text>
          {'   '}•{'   '}
          {t('platformFeesShort')}:{' '}
          <Text style={{ fontWeight: 'bold', color: colors.textPrimary }}>
            {formatCurrency(summary.totalPlatformFeesDeducted)}
          </Text>
        </Text>
      </View>

      {/* ACTION CONTROLS: PRINT & SHARE */}
      <View style={styles.actionRow}>
        <PrimaryButton
          title={actionLoading ? t('processingLabel') : t('printSavePdfBtn')}
          onPress={handlePrint}
          disabled={actionLoading}
          style={styles.actionButton}
        />
        <PrimaryButton
          title={actionLoading ? t('processingLabel') : t('sharePdfBtn')}
          onPress={handleShare}
          disabled={actionLoading}
          style={[styles.actionButton, { backgroundColor: '#10B981' }]}
        />
      </View>

      {/* ITEMIZED BOOKINGS SECTION */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t('completedBookingsCount', { count: summary.completedTripCount })}
        </Text>
      </View>

      {summary.items.length === 0 ? (
        <BaseCard style={[styles.emptyCard, { borderColor: colors.border }]}>
          <Text style={{ fontSize: 36, marginBottom: 8, textAlign: 'center' }}>📄</Text>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            {t('noCompletedTripsInMonth', { month: monthLabel, year: selectedYear })}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            {t('noCompletedTripsMonthDesc1')}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary, marginTop: 8 }]}>
            {t('noCompletedTripsMonthDesc2')}
          </Text>
        </BaseCard>
      ) : (
        summary.items.map((item) => (
          <BaseCard key={item.id} style={[styles.itemCard, { borderColor: colors.border }]}>
            <View style={styles.itemHeader}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={[styles.itemCustomer, { color: colors.textPrimary }]}>
                  {item.customerName}
                </Text>
                <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                  {item.date} • {item.tripType === 'outstation' ? `🚗 ${t('outstation')}` : `🏙️ ${t('localWithinCity')}`} ({item.daysCount} {item.daysCount > 1 ? t('daysPlural') : t('daySingular')})
                </Text>
              </View>
              <View style={[styles.itemTotalCol, { flexShrink: 0 }]}>
                <Text style={[styles.itemTotal, { color: colors.primary }]}>
                  {formatCurrency(item.tripTotal)}
                </Text>
                <Text style={[styles.itemStatusText, { color: item.isLateCancelCompensation ? '#D97706' : '#059669' }]}>
                  {item.isLateCancelCompensation ? t('lateCancelCompBadge') : t('settledCheck')}
                </Text>
              </View>
            </View>

            <View style={[styles.itemDivider, { backgroundColor: colors.border }]} />

            <View style={styles.itemBreakdownRow}>
              <View style={styles.itemCol}>
                <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>{t('baseFareLabel')}</Text>
                <Text style={[styles.itemVal, { color: colors.textPrimary }]}>{formatCurrency(item.baseFare)}</Text>
              </View>
              <View style={styles.itemCol}>
                <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>{t('food500PerDayShort')}</Text>
                <Text style={[styles.itemVal, { color: colors.textPrimary }]}>{formatCurrency(item.foodAllowance)}</Text>
              </View>
              <View style={styles.itemCol}>
                <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>{t('tollsExtrasShort')}</Text>
                <Text style={[styles.itemVal, { color: colors.textPrimary }]}>{formatCurrency(item.tollsAndExtras)}</Text>
              </View>
            </View>
          </BaseCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  selectorCard: {
    marginBottom: theme.spacing.md,
    paddingVertical: 12,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthNavBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthNavBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  monthDisplayCol: {
    alignItems: 'center',
    flex: 1,
  },
  monthText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  regionSubText: {
    fontSize: 11,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  metricCard: {
    flex: 0.485,
    padding: 12,
    borderWidth: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  metricVal: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  metricSub: {
    fontSize: 10.5,
  },
  breakdownNoteBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  breakdownNoteText: {
    fontSize: 11.5,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  actionButton: {
    flex: 0.485,
  },
  sectionHeaderRow: {
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  itemCard: {
    marginBottom: 10,
    padding: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCustomer: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  itemSub: {
    fontSize: 11.5,
  },
  itemTotalCol: {
    alignItems: 'flex-end',
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemStatusText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  itemDivider: {
    height: 1,
    marginVertical: 10,
  },
  itemBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemCol: {
    flex: 1,
  },
  itemLabel: {
    fontSize: 10,
    marginBottom: 2,
  },
  itemVal: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
