import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { formatRating } from '../../utils/formatters';
import { formatCurrency } from '../../utils/pricingUtils';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const BookingRequests = ({ navigation }: any) => {
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'requested' | 'negotiating'>('all');

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadRequests = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const reqs = await BookingService.getDriverRequests(uid);
      setRequests(reqs);
    }
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadRequests);
    loadRequests();
    return unsubscribe;
  }, [navigation]);

  const filteredRequests = requests.filter((r) => {
    if (filterTab === 'requested') return r.status === 'requested';
    if (filterTab === 'negotiating') return r.status === 'negotiating';
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* FILTER TABS */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setFilterTab('all')}
          style={[
            styles.tabItem,
            filterTab === 'all' && [styles.activeTabItem, { borderBottomColor: colors.primary }],
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: filterTab === 'all' ? colors.primary : colors.textSecondary },
              filterTab === 'all' && styles.activeTabText,
            ]}
          >
            {t('tabAllRequests')} ({requests.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFilterTab('requested')}
          style={[
            styles.tabItem,
            filterTab === 'requested' && [styles.activeTabItem, { borderBottomColor: colors.primary }],
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: filterTab === 'requested' ? colors.primary : colors.textSecondary },
              filterTab === 'requested' && styles.activeTabText,
            ]}
          >
            {t('tabNewRequests')} ({requests.filter((r) => r.status === 'requested').length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFilterTab('negotiating')}
          style={[
            styles.tabItem,
            filterTab === 'negotiating' && [styles.activeTabItem, { borderBottomColor: colors.primary }],
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: filterTab === 'negotiating' ? colors.primary : colors.textSecondary },
              filterTab === 'negotiating' && styles.activeTabText,
            ]}
          >
            {t('tabInNegotiation')} ({requests.filter((r) => r.status === 'negotiating').length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading && requests.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={{ marginTop: 8, color: colors.textSecondary }}>{t('loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <TouchableOpacity
              onPress={() => navigation.navigate('DriverBookingHistory')}
              style={[
                styles.historyBanner,
                { backgroundColor: isDark ? colors.surfaceVariant : '#E0F2FE' },
              ]}
            >
              <Text style={{ color: isDark ? colors.primary : '#0369A1', fontWeight: 'bold' }}>
                📋 {t('viewBookingHistoryAndTrips')} →
              </Text>
            </TouchableOpacity>
          }
          renderItem={({ item }) => {
            const isNegotiating = item.status === 'negotiating';
            const isAcceptedOrActive = item.status === 'accepted' || item.status === 'in_progress' || item.status === 'completed' || isNegotiating;
            const price = item.agreedPrice
              ? formatCurrency(item.agreedPrice)
              : item.currentOffer
              ? `${formatCurrency(item.currentOffer.amount)} (${t('pendingOffer')})`
              : `${t('estimatedPrefix')}${formatCurrency(item.estimatedRate || item.indicativePrice || 0)}`;

            return (
              <TouchableOpacity
                onPress={() => {
                  if (isAcceptedOrActive) {
                    navigation.navigate('DriverBookingDetails', { bookingId: item.id });
                  } else {
                    navigation.navigate('RequestDetails', { requestId: item.id });
                  }
                }}
                activeOpacity={0.8}
              >
                <BaseCard style={styles.card}>
                  <View style={styles.row}>
                    <Text style={[styles.custName, { color: colors.textPrimary }]}>
                      {item.customerSummary?.name || item.customerName || 'Customer'}
                    </Text>
                    <Text style={[styles.rate, { color: colors.primary }]}>{price}</Text>
                  </View>
                  <View style={styles.badgeRow}>
                    <StatusBadge status={item.status} booking={item} />
                    <Text style={styles.reliab}>
                      ★ {formatRating(item.customerReliability || item.customerSummary?.reliabilityScore || 5.0)}
                    </Text>
                  </View>
                  <Text style={[styles.details, { color: colors.textSecondary }]}>
                    📅 {item.date} at {item.startTime} ({item.durationHours}h)
                  </Text>
                  <Text style={[styles.details, { color: colors.textSecondary }]}>
                    📍 {item.pickupLocation}
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      if (isAcceptedOrActive) {
                        navigation.navigate('DriverBookingDetails', { bookingId: item.id });
                      } else {
                        navigation.navigate('RequestDetails', { requestId: item.id });
                      }
                    }}
                  >
                    <Text style={styles.actionBtnText}>
                      {item.status === 'accepted'
                        ? '🚗 Open Trip Actions'
                        : item.status === 'in_progress'
                        ? '🏁 Complete Trip'
                        : isNegotiating
                        ? `💬 ${t('openChatAndNegotiate')}`
                        : `👉 ${t('reviewAndRespond')}`}
                    </Text>
                  </TouchableOpacity>
                </BaseCard>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('noPendingRequests')}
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
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabItem: {},
  tabText: { fontSize: 12, fontWeight: '500' },
  activeTabText: { fontWeight: '700' },
  list: { padding: theme.spacing.md },
  historyBanner: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  custName: { fontSize: 16, fontWeight: 'bold' },
  rate: { fontSize: 15, fontWeight: 'bold' },
  reliab: { fontSize: 12, color: '#059669', fontWeight: '600' },
  details: { fontSize: 13, marginTop: 2 },
  actionBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  empty: { alignItems: 'center', padding: theme.spacing.xl },
  emptyText: { fontSize: 14 },
});
