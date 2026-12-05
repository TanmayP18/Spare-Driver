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
  const [metrics, setMetrics] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    pendingRequests: 0,
    completionRate: 100,
    reliabilityScore: 100,
  });
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    const activeProfile = await DriverService.getDriverById(uid);
    setProfile(activeProfile || null);

    if (activeProfile) {
      // Fetch requests and active bookings
      const [pendingReqs, allBookings, liveMetrics] = await Promise.all([
        BookingService.getDriverRequests(activeProfile.id),
        BookingService.getDriverBookings(activeProfile.id),
        BookingService.getDriverLiveMetrics(activeProfile.id),
      ]);

      setPendingItems(pendingReqs);
      setMetrics(liveMetrics);

      const active = allBookings.filter((b) => b.status === 'accepted' || b.status === 'in_progress');
      setNextBooking(active.length > 0 ? active[0] : null);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    loadData();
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
        <Avatar initials={profile.initials} photoUrl={profile.photoUrl} size={60} />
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
              ? `✓ ${t('verified')}`
              : t('pendingVerification')}
          </Text>
        </View>
      </View>

      {/* LIVE DERIVED METRICS ROW */}
      <View style={styles.statsRow}>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {formatRating(profile.avgRating)} ★
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('rating')}</Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {metrics.completedTrips}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t('tripsCompleted') || 'Completed'}
          </Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {metrics.activeTrips}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t('activeTrips') || 'Active'}
          </Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {metrics.completionRate}%
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t('reliability') || 'Reliability'}
          </Text>
        </BaseCard>
      </View>

      {/* MONTHLY REVENUE STATEMENT ENTRY CARD */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('MonthlyEarningsReport')}
        style={{ marginBottom: theme.spacing.md }}
      >
        <BaseCard
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 14,
            paddingHorizontal: 16,
            backgroundColor: isDark ? colors.surface : '#EFF6FF',
            borderColor: colors.primary,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <Text style={{ fontSize: 24, marginRight: 12 }}>📊</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                {t('monthlyEarningsReport')}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {t('monthlyReportCardSub')}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 18, color: colors.primary, fontWeight: 'bold' }}>→</Text>
        </BaseCard>
      </TouchableOpacity>

      {/* PENDING REQUESTS & NEGOTIATIONS SECTION */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t('pendingRequestsSection')}
          </Text>
          <View style={styles.badgeRow}>
            {newRequests.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: isDark ? colors.surfaceVariant : '#FEF3C7' }]}>
                <Text style={{ color: isDark ? '#FDE68A' : '#B45309', fontWeight: 'bold', fontSize: 11 }}>
                  {t('newRequestsBadge', { count: newRequests.length })}
                </Text>
              </View>
            )}
            {activeNegotiations.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: isDark ? colors.surfaceVariant : '#EDE9FE' }]}>
                <Text style={{ color: isDark ? '#DDD6FE' : '#6D28D9', fontWeight: 'bold', fontSize: 11 }}>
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

            const isAcceptedOrActive = item.status === 'accepted' || item.status === 'in_progress' || item.status === 'completed' || isNegotiating;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                onPress={() => {
                  if (isAcceptedOrActive) {
                    navigation.navigate('DriverBookingDetails', { bookingId: item.id });
                  } else {
                    navigation.navigate('RequestDetails', { requestId: item.id });
                  }
                }}
              >
                <BaseCard style={styles.pendingCard}>
                  <View style={styles.pendingHeader}>
                    <StatusBadge status={item.status} booking={item} />
                    <Text style={[styles.pendingPrice, { color: colors.primary }]}>{price}</Text>
                  </View>
                  <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                    {item.customerSummary?.name || item.customerName || t('customerLabel')}
                  </Text>
                  <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                    📅 {t('dateAtTime', { date: item.date, time: item.startTime })} ({t('durationHoursShort', { hours: item.durationHours })})
                  </Text>
                  <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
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
                        ? t('viewTripActionsBtn')
                        : item.status === 'in_progress'
                        ? t('completeTripBtn')
                        : isNegotiating
                        ? t('viewDetailsAndChat')
                        : t('reviewBooking')}
                    </Text>
                  </TouchableOpacity>
                </BaseCard>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* CONFIRMED NEXT TRIP */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
          {t('confirmedNextTrip')}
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
                <StatusBadge status={nextBooking.status} booking={nextBooking} />
                <Text style={[styles.pendingPrice, { color: colors.primary }]}>
                  {nextBooking.agreedPrice
                    ? formatCurrency(nextBooking.agreedPrice)
                    : formatCurrency(nextBooking.estimatedRate || 0)}
                </Text>
              </View>
              <Text style={[styles.customerName, { color: colors.textPrimary }]}>
                {nextBooking.customerSummary?.name || nextBooking.customerName || t('customerLabel')}
              </Text>
              <Text style={[styles.pendingDetails, { color: colors.textSecondary }]}>
                📅 {t('dateAtTime', { date: nextBooking.date, time: nextBooking.startTime })} ({t('durationHoursShort', { hours: nextBooking.durationHours })})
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
  headerInfo: { marginLeft: theme.spacing.md, flex: 1 },
  greeting: { fontSize: 20, fontWeight: 'bold' },
  verification: { fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  verified: { color: '#059669' },
  pending: { color: '#D97706' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  statBox: { flex: 1, marginHorizontal: 2, alignItems: 'center', paddingVertical: theme.spacing.sm, paddingHorizontal: 2 },
  statValue: { fontSize: 16, fontWeight: 'bold' },
  statLabel: { fontSize: 10, marginTop: 4, textAlign: 'center' },
  section: { marginBottom: theme.spacing.lg },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', flexShrink: 1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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
