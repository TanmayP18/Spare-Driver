import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { formatRating } from '../../utils/formatters';
import { formatCurrency } from '../../utils/pricingUtils';
import { Booking, DriverSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverHome = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [pendingItems, setPendingItems] = useState<Booking[]>([]);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    const activeProfile = await DriverService.getDriverById(uid);
    setProfile(activeProfile || null);

    if (activeProfile) {
      // Returns both 'requested' and 'negotiating'
      const pendingReqs = await BookingService.getDriverRequests(activeProfile.id);
      setPendingItems(pendingReqs);

      const allBookings = await BookingService.getDriverBookings(activeProfile.id);
      const active = allBookings.filter((b) => b.status === 'accepted' || b.status === 'in_progress');
      setNextBooking(active.length > 0 ? active[0] : null);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (!profile) return null;

  const newRequests = pendingItems.filter((b) => b.status === 'requested');
  const activeNegotiations = pendingItems.filter((b) => b.status === 'negotiating');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <Avatar initials={profile.initials} size={60} />
        <View style={styles.headerInfo}>
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            {t('driverGreeting', { name: profile.name })}
          </Text>
          <Text
            style={[
              styles.verification,
              profile.verificationStatus === 'verified' ? styles.verified : styles.pending,
            ]}
          >
            {profile.verificationStatus === 'verified'
              ? t('verified')
              : t('pendingVerification')}
          </Text>
        </View>
      </View>

      {/* STATS ROW */}
      <View style={styles.statsRow}>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {formatRating(profile.avgRating)} ★
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('rating')}</Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {profile.reputationScore || 98}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('reputation')}</Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            Lvl {profile.level || 4}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('currentXP')}</Text>
        </BaseCard>
      </View>

      {/* PENDING REQUESTS & NEGOTIATIONS SECTION */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t('pendingRequestsSection')}
          </Text>
          <View style={styles.badgeRow}>
            {newRequests.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: '#FEF3C7' }]}>
                <Text style={{ color: '#B45309', fontWeight: 'bold', fontSize: 11 }}>
                  {t('newRequestsBadge', { count: newRequests.length })}
                </Text>
              </View>
            )}
            {activeNegotiations.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: '#EDE9FE' }]}>
                <Text style={{ color: '#6D28D9', fontWeight: 'bold', fontSize: 11 }}>
                  {t('negotiationsBadge', { count: activeNegotiations.length })}
                </Text>
              </View>
            )}
          </View>
        </View>

        {pendingItems.length === 0 ? (
          <BaseCard style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('noPendingRequests')}
            </Text>
          </BaseCard>
        ) : (
          pendingItems.map((item) => {
            const isNegotiating = item.status === 'negotiating';
            const price = item.agreedPrice
              ? formatCurrency(item.agreedPrice)
              : item.currentOffer
              ? formatCurrency(item.currentOffer.amount)
              : formatCurrency(item.estimatedRate || item.indicativePrice || 0);

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                onPress={() => {
                  if (isNegotiating) {
                    navigation.navigate('DriverBookingDetails', { bookingId: item.id });
                  } else {
                    navigation.navigate('RequestDetails', { requestId: item.id });
                  }
                }}
              >
                <BaseCard style={styles.pendingCard}>
                  <View style={styles.pendingHeader}>
                    <StatusBadge status={item.status} />
                    <Text style={[styles.pendingPrice, { color: colors.primary }]}>{price}</Text>
                  </View>
                  <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                    {item.customerSummary?.name || item.customerName || 'Customer'}
                  </Text>
                  <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                    📅 {item.date} at {item.startTime} ({item.durationHours}h)
                  </Text>
                  <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                    📍 {item.pickupLocation}
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      if (isNegotiating) {
                        navigation.navigate('DriverBookingDetails', { bookingId: item.id });
                      } else {
                        navigation.navigate('RequestDetails', { requestId: item.id });
                      }
                    }}
                  >
                    <Text style={styles.actionBtnText}>
                      {isNegotiating ? `💬 ${t('openChatAndNegotiate')}` : `👉 ${t('reviewAndRespond')}`}
                    </Text>
                  </TouchableOpacity>
                </BaseCard>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* NEXT UPCOMING TRIP */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t('upcomingTripSection')}
        </Text>
        {nextBooking ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('DriverBookingDetails', { bookingId: nextBooking.id })
            }
          >
            <BaseCard style={styles.confirmedTripCard}>
              <View style={styles.pendingHeader}>
                <StatusBadge status={nextBooking.status} />
                <Text style={[styles.pendingPrice, { color: '#059669' }]}>
                  {formatCurrency(nextBooking.agreedPrice || nextBooking.estimatedRate || 0)} (Confirmed)
                </Text>
              </View>
              <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                {nextBooking.customerSummary?.name || 'Customer'}
              </Text>
              <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                📅 {nextBooking.date} at {nextBooking.startTime} ({nextBooking.durationHours}h)
              </Text>
              <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                📍 {nextBooking.pickupLocation}
              </Text>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#059669', marginTop: 10 }]}
                onPress={() =>
                  navigation.navigate('DriverBookingDetails', { bookingId: nextBooking.id })
                }
              >
                <Text style={styles.actionBtnText}>💬 {t('viewDetailsAndChat')}</Text>
              </TouchableOpacity>
            </BaseCard>
          </TouchableOpacity>
        ) : (
          <BaseCard style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('noUpcomingTrips')}
            </Text>
          </BaseCard>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.md },
  headerInfo: { marginLeft: theme.spacing.md },
  greeting: { fontSize: 20, fontWeight: 'bold' },
  verification: { fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  verified: { color: '#059669' },
  pending: { color: '#D97706' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  statBox: { flex: 1, marginHorizontal: 4, alignItems: 'center', padding: theme.spacing.sm },
  statValue: { fontSize: 18, fontWeight: 'bold' },
  statLabel: { fontSize: 10, marginTop: 4 },
  section: { marginBottom: theme.spacing.lg },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', gap: 6 },
  countBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  emptyCard: { padding: theme.spacing.lg, alignItems: 'center' },
  emptyText: { fontSize: 13, fontStyle: 'italic' },
  pendingCard: { marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  confirmedTripCard: { marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  pendingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  pendingPrice: { fontSize: 15, fontWeight: 'bold' },
  customerName: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  pendingDetails: { fontSize: 13, marginBottom: 2 },
  actionBtn: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
});
