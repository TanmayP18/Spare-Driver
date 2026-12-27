import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { getAuth } from '@react-native-firebase/auth';
import { Car, ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { VolumeWaiverNote } from '../../components/fleet/VolumeWaiverNote';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { BookingService } from '../../services/bookingService';
import { theme } from '../../theme';
import type { Booking } from '../../types';
import { DRIVER_DEPOSIT_ADVANCE, formatCurrency } from '../../utils/pricingUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import {
  LedgerRow,
  computeMonthlySettlementLedger,
  evaluateTravelVolumeWaiver,
  getISTMonthKey,
  shiftMonthKey,
} from '../../utils/travelCompanyUtils';

/** `2026-12` is shown as `Dec 2026`. */
const monthLabel = (monthKey: string) => formatIsoToDisplay(`${monthKey}-01`).replace(/^\d+\s/, '');

/** Month-by-month settlement of completed fleet trips (IST calendar months). */
export const FleetLedgerScreen = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const uid = getAuth().currentUser?.uid ?? '';
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [monthKey, setMonthKey] = useState(() => getISTMonthKey());

  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setBookings(await BookingService.getCustomerBookings(uid, { throwOnError: true }));
    } catch (e) {
      console.warn('Ledger not loaded:', e);
      setFailed(true);
    }
  }, [uid]);
  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [navigation, load]);

  const { rows, totals } = useMemo(
    () => computeMonthlySettlementLedger(bookings ?? [], uid, monthKey),
    [bookings, uid, monthKey],
  );

  if (!bookings) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadFailedState onRetry={load} />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }

  const isCurrentMonth = monthKey >= getISTMonthKey();
  const line = (label: string, value: string, strong = false, color: string = colors.textPrimary) => (
    <View key={label} style={styles.line}>
      <Text style={[strong ? styles.strong : styles.small, { color: strong ? colors.textPrimary : colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[strong ? styles.strong : styles.small, styles.value, theme.tabularNums, { color }]}>{value}</Text>
    </View>
  );
  const monthButton = (step: -1 | 1) => {
    const disabled = step === 1 && isCurrentMonth;
    const Icon = step === 1 ? ChevronRight : ChevronLeft;
    return (
      <Pressable
        onPress={() => setMonthKey((key) => shiftMonthKey(key, step))}
        disabled={disabled}
        hitSlop={theme.hitSlop}
        accessibilityRole="button"
        accessibilityLabel={t(step === 1 ? 'flNextMonth' : 'flPrevMonth')}
        accessibilityState={{ disabled }}
        style={[styles.monthBtn, { backgroundColor: colors.surfaceSunken, opacity: disabled ? 0.4 : 1 }]}
      >
        <Icon size={22} color={colors.textPrimary} />
      </Pressable>
    );
  };

  const header = (
    <View>
      <ScreenHero icon={ReceiptText} title={t('s2LedgerHeroTitle')} subtitle={t('s2LedgerHeroSub')} testID="ledger-hero" />
      <View style={styles.month}>
        {monthButton(-1)}
        <Text style={[styles.monthText, { color: colors.textPrimary }]}>{monthLabel(monthKey)}</Text>
        {monthButton(1)}
      </View>
      <AppCard variant="tinted" padding="md" style={styles.card} testID="ledger-totals">
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('flTotalsTitle')}</Text>
        {line(t('flCompletedTrips'), String(totals.tripCount))}
        {line(t('flTotalAdvances'), formatCurrency(totals.totalAdvancesPaid))}
        {line(t('flTotalFees'), formatCurrency(totals.totalPlatformFees))}
        {line(t('flFeeSavings'), formatCurrency(totals.totalFeeSavings), false, colors.success)}
        {line(t('flTotalBalances'), formatCurrency(totals.totalDriverBalances))}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        {line(t('flTotalSpend'), formatCurrency(totals.totalAgencyOutlay), true)}
        <Text style={[styles.small, styles.note, { color: colors.textSecondary }]}>{t('s2LedgerOvertime')}</Text>
      </AppCard>
      {isCurrentMonth ? (
        <View style={styles.waiver}>
          <VolumeWaiverNote waiver={evaluateTravelVolumeWaiver(bookings, uid)} />
          <Text style={[styles.small, styles.note, { color: colors.textSecondary }]}>
            {t('s2WaiverHint', { advance: formatCurrency(DRIVER_DEPOSIT_ADVANCE) })}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const renderRow = ({ item }: { item: LedgerRow }) => (
    <CollapsibleCard
      title={item.carSummary || '-'}
      summary={[item.dateLabel, item.driverName].filter(Boolean).join(' · ')}
      value={formatCurrency(item.tripFare)}
      icon={Car}
      style={styles.card}
      testID={`ledger-row-${item.bookingId}`}
    >
      {line(t('flTripFare'), formatCurrency(item.tripFare))}
      {line(t('flAdvancePaid'), formatCurrency(item.advancePaid))}
      {line(
        t('flPlatformFee'),
        item.feeWaived ? t('flFeeWaived', { zero: formatCurrency(0) }) : formatCurrency(item.platformFee),
        false,
        item.feeWaived ? colors.success : colors.textPrimary,
      )}
      {line(t('flDriverBalance'), formatCurrency(item.driverBalance), true)}
      <PrimaryButton
        title={t('fdOpenTrip')}
        variant="outline"
        size="sm"
        fullWidth
        onPress={() => navigation.navigate('BookingDetails', { bookingId: item.bookingId })}
        style={styles.openBtn}
      />
    </CollapsibleCard>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={rows}
      keyExtractor={(row) => row.bookingId}
      contentContainerStyle={styles.list}
      ListHeaderComponent={header}
      renderItem={renderRow}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      ListEmptyComponent={
        <EmptyState
          icon={ReceiptText}
          title={t('s2LedgerEmptyTitle', { month: monthLabel(monthKey) })}
          body={t('s2LedgerEmptyBody')}
          actionLabel={t('s2LedgerEmptyCta')}
          onAction={() => navigation.navigate('Dispatch')}
          testID="ledger-empty"
        />
      }
    />
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  monthBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  monthText: { ...theme.typography.heading },
  card: { marginBottom: theme.spacing.sm },
  title: { ...theme.typography.subheading, marginBottom: theme.spacing.xs },
  line: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.xs },
  small: { ...theme.typography.small, flexShrink: 1 },
  strong: { ...theme.typography.label, flexShrink: 1 },
  value: { flex: 1, textAlign: 'right' },
  openBtn: { marginTop: theme.spacing.md },
  divider: { height: StyleSheet.hairlineWidth, marginTop: theme.spacing.sm },
  note: { marginTop: theme.spacing.sm },
  waiver: { marginBottom: theme.spacing.md },
});
