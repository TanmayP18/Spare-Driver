import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { AppText as Text } from '../../components/AppText';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminBookingRow, AdminService } from '../../services/adminService';
import { theme } from '../../theme';
import { isActiveBooking, isPastBooking } from '../../utils/bookingLifecycleUtils';
import { formatCurrency } from '../../utils/pricingUtils';
import { getEffectiveBookingPricing } from '../../utils/tripExtensionUtils';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { FormInput } from '../../components/FormInput';
import type { Booking } from '../../types';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';

/** A finished trip shows what was really settled, overtime included. */
const fareOf = (b: Booking) =>
  (b.status === 'completed' && b.finalSettlement?.grossTotal) || getEffectiveBookingPricing(b).effectiveTotal;

const tripDates = (b: Booking) => {
  const start = formatIsoToDisplay(b.startDate || b.date);
  const end = b.endDate ? formatIsoToDisplay(b.endDate) : start;
  return end === start ? start : `${start} - ${end}`;
};

/** Read-only list of bookings across the platform, newest first. */
export const AdminBookings = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState<AdminBookingRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'live' | 'past' | 'all'>('live');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setBookings(await AdminService.getAllBookings());
    } catch (e) {
      console.warn('Bookings not loaded:', e);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!bookings) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? <LoadFailedState onRetry={load} /> : <ActivityIndicator size="large" color={colors.primary} />}
      </View>
    );
  }

  const live = bookings.filter((b) => isActiveBooking(b));
  const past = bookings.filter((b) => isPastBooking(b));
  const query = search.trim().toLowerCase();
  const inTab = tab === 'live' ? live : tab === 'past' ? past : bookings;
  const shown = query
    ? inTab.filter((b) =>
        [b.id, b.customerSummary?.name, b.customerName, b.driverSummary?.name, b.driverName, b.pickupArea, b.pickupLocation].some(
          (text) => String(text ?? '').toLowerCase().includes(query),
        ),
      )
    : inTab;

  const renderItem = ({ item }: { item: AdminBookingRow }) => (
    <AppCard variant="elevated" padding="md" style={styles.card}>
      <View style={styles.row}>
        <StatusBadge status={item.status} booking={item} size="sm" />
        <Text style={[styles.small, { color: colors.textSecondary }]}>#{item.id.substring(0, 8)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {item.customerSummary?.name || item.customerName || t('customerLabel')}
        </Text>
        <Text style={[styles.fare, { color: colors.textPrimary }]}>
          {formatCurrency(fareOf(item))}
        </Text>
      </View>
      <Text style={[styles.small, { color: colors.textSecondary }]}>
        {`${t('driverLabel')}: ${item.driverSummary?.name || item.driverName || '-'}`}
      </Text>
      <Text style={[styles.small, { color: colors.textSecondary }]}>
        {[tripDates(item), item.pickupArea || item.pickupLocation].filter(Boolean).join(' · ')}
      </Text>
    </AppCard>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <SegmentedTabs
        tabs={[
          { key: 'live', label: t('ahLiveCount', { count: live.length }) },
          { key: 'past', label: t('s2PastCount', { count: past.length }) },
          { key: 'all', label: t('ahAllCount', { count: bookings.length }) },
        ]}
        selected={tab}
        onSelect={setTab}
        style={styles.tabs}
      />
      <FormInput
        label={t('s2SearchBookings')}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        maxLength={60}
        containerStyle={styles.search}
        testID="admin-bookings-search"
      />
      <FlatList
        data={shown}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(b) => b.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={[styles.small, styles.intro, { color: colors.textSecondary }]}>
            {t(failed ? 's2RefreshFailed' : 's2AdminBookingsSub')}
          </Text>
        }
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
          query ? (
            <EmptyState
              icon={CalendarDays}
              title={t('s2NoMatch', { query: search.trim() })}
              body={t('s2NoMatchBody')}
              actionLabel={t('s2ClearSearch')}
              actionVariant="outline"
              onAction={() => setSearch('')}
              testID="admin-bookings-no-match"
            />
          ) : (
            <EmptyState
              icon={CalendarDays}
              title={t(tab === 'live' ? 's2BookingsEmptyLive' : 'ahBookingsEmpty')}
              body={t('s2BookingsEmptyBody')}
              testID="admin-bookings-empty"
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabs: { marginHorizontal: theme.spacing.md, marginTop: theme.spacing.md },
  list: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  card: { marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  title: { ...theme.typography.subheading, flex: 1, marginTop: theme.spacing.xs },
  fare: { ...theme.typography.subheading, ...theme.tabularNums, marginTop: theme.spacing.xs },
  small: { ...theme.typography.small, ...theme.tabularNums, marginTop: theme.spacing.xxs },
  intro: { marginBottom: theme.spacing.md },
  search: { marginHorizontal: theme.spacing.md, marginTop: theme.spacing.md, marginBottom: 0 },
});
