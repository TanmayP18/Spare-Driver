import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { Calendar, MapPin } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { sortBookingsAscending, sortBookingsDescending } from '../../utils/scheduleUtils';
import { BaseCard } from '../../components/BaseCard';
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
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const bookings = await BookingService.getDriverBookings(uid);
        setHistory(bookings.filter((b) => b.status !== 'requested'));
      }
    } catch (e) {
      console.warn('Trips not loaded:', e);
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
          setLoading(false);
        })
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
          <Text style={{ marginTop: 8, color: colors.textSecondary }}>{t('loading')}</Text>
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
            const price = pricing.isAgreed
              ? `${formatCurrency(pricing.effectiveTotal)} (${t('agreedPrice')})`
              : item.currentOffer
              ? `${formatCurrency(item.currentOffer.amount)} (${t('pendingOffer')})`
              : `${t('estimatedPrefix')}${formatCurrency(pricing.effectiveTotal)}`;

            return (
              <TouchableOpacity
                onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: item.id })}
                activeOpacity={0.8}
              >
                <BaseCard style={styles.card}>
                  <View style={styles.row}>
                    <Text style={[styles.custName, { color: colors.textPrimary }]}>
                      {item.customerSummary?.name || item.customerName || t('customerLabel')}
                    </Text>
                    <Text style={[styles.rate, { color: colors.primary }]}>{price}</Text>
                  </View>
                  <View style={{ marginVertical: 6 }}>
                    <StatusBadge status={item.status} booking={item} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Calendar size={14} color={colors.textSecondary} />
                    <Text style={[styles.details, { color: colors.textSecondary, marginBottom: 0, flex: 1 }]}>
                      {t('dateAtTime', { date: item.date, time: item.startTime })} ({t('durationHoursShort', { hours: item.durationHours })})
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <MapPin size={14} color={colors.textSecondary} />
                    <Text style={[styles.details, { color: colors.textSecondary, marginBottom: 0, flex: 1 }]}>
                      {item.pickupLocation}
                    </Text>
                  </View>
                </BaseCard>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {activeTab === 'active' ? t('noUpcomingTrips') : t('noHistoryYet')}
              </Text>
            </View>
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
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 4 },
  custName: { fontWeight: 'bold', fontSize: 16, flex: 1, flexShrink: 1 },
  rate: { fontWeight: 'bold', fontSize: 14, flexShrink: 0, textAlign: 'right', maxWidth: '52%' },
  details: { fontSize: 13, marginBottom: 2 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
