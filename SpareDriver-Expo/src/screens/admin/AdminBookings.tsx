import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { AppText as Text } from '../../components/AppText';
import { IconBadge } from '../../components/IconBadge';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminBookingRow, AdminService } from '../../services/adminService';
import { theme } from '../../theme';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';
import { formatCurrency } from '../../utils/pricingUtils';
import { getEffectiveBookingPricing } from '../../utils/tripExtensionUtils';

/** Read-only list of bookings across the platform, newest first. */
export const AdminBookings = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState<AdminBookingRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'live' | 'all'>('live');

  const load = useCallback(async () => {
    try {
      setBookings(await AdminService.getAllBookings());
      setFailed(false);
    } catch (e) {
      console.warn('Bookings not loaded:', e);
      setBookings((prev) => prev ?? []);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!bookings) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const live = bookings.filter((b) => isActiveBooking(b));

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
          {formatCurrency(getEffectiveBookingPricing(item).effectiveTotal)}
        </Text>
      </View>
      <Text style={[styles.small, { color: colors.textSecondary }]}>
        {`${t('driverLabel')}: ${item.driverSummary?.name || item.driverName || '-'}`}
      </Text>
      <Text style={[styles.small, { color: colors.textSecondary }]}>
        {[item.date, item.pickupArea || item.pickupLocation].filter(Boolean).join(' · ')}
      </Text>
    </AppCard>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <SegmentedTabs
        tabs={[
          { key: 'live', label: t('ahLiveCount', { count: live.length }) },
          { key: 'all', label: t('ahAllCount', { count: bookings.length }) },
        ]}
        selected={tab}
        onSelect={setTab}
        style={styles.tabs}
      />
      <FlatList
        data={tab === 'live' ? live : bookings}
        keyExtractor={(b) => b.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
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
          <View style={styles.empty}>
            <IconBadge icon={CalendarDays} tone="neutral" size="lg" />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t(failed ? 'phLoadFailed' : 'ahBookingsEmpty')}
            </Text>
          </View>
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
  empty: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xxl },
  emptyText: { ...theme.typography.bodyMd, textAlign: 'center' },
});
