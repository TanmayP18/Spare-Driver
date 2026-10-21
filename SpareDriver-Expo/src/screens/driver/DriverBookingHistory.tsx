import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverBookingHistory = ({ navigation }: any) => {
  const [history, setHistory] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const bookings = await BookingService.getDriverBookings(uid);
      setHistory(bookings.filter((b) => b.status !== 'requested'));
    }
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    loadData();
    return unsubscribe;
  }, [navigation]);

  const activeStatuses = ['accepted', 'in_progress', 'negotiating'];
  const displayedBookings = history.filter((b) => {
    if (activeTab === 'active') {
      return activeStatuses.includes(b.status);
    } else {
      return !activeStatuses.includes(b.status);
    }
  });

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
          renderItem={({ item }) => {
            const price = item.agreedPrice
              ? `${formatCurrency(item.agreedPrice)} (${t('agreedPrice')})`
              : item.currentOffer
              ? `${formatCurrency(item.currentOffer.amount)} (${t('pendingOffer')})`
              : `Est. ${formatCurrency(item.estimatedRate || item.indicativePrice || 0)}`;

            return (
              <TouchableOpacity
                onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: item.id })}
                activeOpacity={0.8}
              >
                <BaseCard style={styles.card}>
                  <View style={styles.row}>
                    <Text style={[styles.custName, { color: colors.textPrimary }]}>
                      {item.customerSummary?.name || item.customerName || 'Customer'}
                    </Text>
                    <Text style={[styles.rate, { color: colors.primary }]}>{price}</Text>
                  </View>
                  <View style={{ marginVertical: 6 }}>
                    <StatusBadge status={item.status} />
                  </View>
                  <Text style={[styles.details, { color: colors.textSecondary }]}>
                    📅 {item.date} at {item.startTime} ({item.durationHours}h)
                  </Text>
                  <Text style={[styles.details, { color: colors.textSecondary }]}>
                    📍 {item.pickupLocation}
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                    onPress={() =>
                      navigation.navigate('DriverBookingDetails', { bookingId: item.id })
                    }
                  >
                    <Text style={styles.actionBtnText}>💬 {t('viewDetailsAndChat')}</Text>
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
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  custName: { fontWeight: 'bold', fontSize: 16 },
  rate: { fontWeight: 'bold', fontSize: 14 },
  details: { fontSize: 13, marginBottom: 2 },
  actionBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
