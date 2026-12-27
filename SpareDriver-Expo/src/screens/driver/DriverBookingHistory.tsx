import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { Calendar, ChevronRight, FileText, MapPin, MessageCircle } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { sortBookingsAscending, sortBookingsDescending } from '../../utils/scheduleUtils';
import { BaseCard } from '../../components/BaseCard';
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

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const bookings = await BookingService.getDriverBookings(uid);
      setHistory(bookings.filter((b) => b.status !== 'requested'));
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    const unsubscribeFocus = navigation.addListener('focus', loadData);
    const unsubscribeLive = uid
      ? BookingService.subscribeToUserBookings(uid, 'driver', (live) => {
          setHistory(live.filter((b) => b.status !== 'requested'));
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
      {/* SEGMENTED TAB BAR */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('active')}
          style={[
            styles.tabItem,
            activeTab === 'active' && [styles.activeTabItem, { borderBottomColor: colors.primary }],
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'active' ? colors.primary : colors.textSecondary },
              activeTab === 'active' && styles.activeTabText,
            ]}
          >
            {t('tabActiveTrips')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('history')}
          style={[
            styles.tabItem,
            activeTab === 'history' && [styles.activeTabItem, { borderBottomColor: colors.primary }],
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'history' ? colors.primary : colors.textSecondary },
              activeTab === 'history' && styles.activeTabText,
            ]}
          >
            {t('tabBookingHistory')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* MONTHLY REVENUE STATEMENT LINK */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('MonthlyEarningsReport')}
        style={{ marginHorizontal: theme.spacing.md, marginTop: theme.spacing.sm, marginBottom: 4 }}
      >
        <BaseCard
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 10,
            paddingHorizontal: 14,
            backgroundColor: isDark ? colors.surface : colors.primarySoft,
            borderColor: colors.primary,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
            <FileText size={18} color={colors.primary} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
              {t('monthlyEarningsReport') || 'Monthly Revenue Statement & PDF'}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.primary} />
        </BaseCard>
      </TouchableOpacity>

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
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }]}
                    onPress={() =>
                      navigation.navigate('DriverBookingDetails', { bookingId: item.id })
                    }
                  >
                    <MessageCircle size={15} color={colors.textOnPrimary} />
                    <Text style={[styles.actionBtnText, { color: colors.textOnPrimary }]}>{t('viewDetailsAndChat')}</Text>
                  </TouchableOpacity>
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabItem: {},
  tabText: { fontSize: 14, fontWeight: '500' },
  activeTabText: { fontWeight: '700' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 4 },
  custName: { fontWeight: 'bold', fontSize: 16, flex: 1, flexShrink: 1 },
  rate: { fontWeight: 'bold', fontSize: 14, flexShrink: 0, textAlign: 'right', maxWidth: '52%' },
  details: { fontSize: 13, marginBottom: 2 },
  actionBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: { fontWeight: 'bold', fontSize: 13 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
