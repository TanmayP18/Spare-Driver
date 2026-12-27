import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { Calendar, History, MapPin } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { formatIsoToDisplay, sortBookingsAscending, sortBookingsDescending } from '../../utils/scheduleUtils';
import { AppCard } from '../../components/AppCard';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { StatusBadge } from '../../components/StatusBadge';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';
import { getEffectiveBookingPricing } from '../../utils/tripExtensionUtils';

export const DriverBookingHistory = ({ navigation }: any) => {
  const [history, setHistory] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const bookings = await BookingService.getDriverBookings(uid, { throwOnError: true });
        setHistory(bookings.filter((b) => b.status !== 'requested'));
        setLoadFailed(false);
      }
    } catch (e) {
      console.warn('Trips not loaded:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    const unsubscribeFocus = navigation.addListener('focus', loadData);
    const unsubscribeLive = uid
      ? BookingService.subscribeToUserBookings(uid, 'driver', (live) => {
          // Live rows carry no customer details, so keep the ones already loaded.
          setHistory((prev) => {
            const customers = new Map(prev.map((b) => [b.id, b.customerSummary]));
            return live
              .filter((b) => b.status !== 'requested')
              .map((b) => (b.customerSummary ? b : { ...b, customerSummary: customers.get(b.id) }));
          });
          setLoadFailed(false);
          setLoading(false);
        }, () => setLoadFailed(true))
      : () => {};
    loadData();
    return () => {
      unsubscribeFocus();
      unsubscribeLive();
    };
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // New requests live on the Requests tab; expired pre-trip bookings move to History.
  const isDriverActive = (b: Booking) => b.status !== 'requested' && isActiveBooking(b);
  const filtered = history.filter((b) => (activeTab === 'active' ? isDriverActive(b) : !isDriverActive(b)));
  const displayedBookings = activeTab === 'active'
    ? sortBookingsAscending(filtered)
    : sortBookingsDescending(filtered);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SegmentedTabs
        tabs={[
          { key: 'active', label: t('tabActiveTrips'), count: history.filter(isDriverActive).length },
          { key: 'history', label: t('tabBookingHistory') },
        ]}
        selected={activeTab}
        onSelect={setActiveTab}
        style={styles.segments}
      />

      {loading && history.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={displayedBookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
          renderItem={({ item }) => {
            const pricing = getEffectiveBookingPricing(item);
            // A settled trip shows what was really earned, overtime included.
            const settled = item.status === 'completed' ? item.finalSettlement?.grossTotal : undefined;
            const price = settled !== undefined
              ? formatCurrency(settled)
              : pricing.isAgreed
              ? `${formatCurrency(pricing.effectiveTotal)} (${t('agreedPrice')})`
              : item.currentOffer
              ? `${formatCurrency(item.currentOffer.amount)} (${t('pendingOffer')})`
              : `${t('estimatedPrefix')}${formatCurrency(pricing.effectiveTotal)}`;

            return (
              <AppCard
                variant="elevated"
                padding="md"
                style={styles.card}
                onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: item.id })}
                testID={`trip-${item.id}`}
              >
                <View style={styles.row}>
                  <Text style={[styles.custName, { color: colors.textPrimary }]}>
                    {item.customerSummary?.name || item.customerName || t('customerLabel')}
                  </Text>
                  <Text style={[styles.rate, { color: colors.primary }]}>{price}</Text>
                </View>
                <View style={styles.badgeRow}>
                  <StatusBadge status={item.status} booking={item} />
                </View>
                <View style={styles.metaRow}>
                  <Calendar size={14} color={colors.textSecondary} />
                  <Text style={[styles.details, { color: colors.textSecondary }]}>
                    {t('dateAtTime', { date: formatIsoToDisplay(item.date), time: item.startTime })} (
                    {t('durationHoursShort', { hours: item.durationHours })})
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <MapPin size={14} color={colors.textSecondary} />
                  <Text style={[styles.details, { color: colors.textSecondary }]}>{item.pickupLocation}</Text>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            loadFailed ? (
              <LoadFailedState onRetry={onRefresh} />
            ) : activeTab === 'active' ? (
              <EmptyState
                icon={Calendar}
                title={t('noUpcomingTrips')}
                body={t('s2TripsEmptyHint')}
                actionLabel={t('s2SeeRequests')}
                onAction={() => navigation.navigate('Requests')}
                testID="trips-empty"
              />
            ) : (
              <EmptyState icon={History} title={t('noHistoryYet')} body={t('s2HistoryEmptyHint')} testID="history-empty" />
            )
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  segments: { marginHorizontal: theme.spacing.md, marginTop: theme.spacing.md },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: theme.spacing.sm },
  custName: { ...theme.typography.subheading, flex: 1 },
  rate: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0, textAlign: 'right', maxWidth: '52%' },
  badgeRow: { marginVertical: theme.spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  details: { ...theme.typography.small, flex: 1 },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
});
