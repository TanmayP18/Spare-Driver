import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Car, ChevronRight, History, Inbox, Star, CircleDot, MapPin } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { DriverService } from '../../services/driverService';
import { canDriverAcceptBookingMode } from '../../utils/bookingModeUtils';
import { CustomerReputationBadge } from '../../components/CustomerReputationBadge';
import { CustomerTrustBadges } from '../../components/CustomerTrustBadges';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { FleetBroadcastFeed } from '../../components/fleet/FleetBroadcastFeed';
import { OutstationGateService } from '../../services/outstationGateService';
import { isOutstationBookingType } from '../../utils/outstationGateUtils';
import { Booking, CustomerReputationSummary } from '../../types';
import { formatRating } from '../../utils/formatters';
import { formatCurrency } from '../../utils/pricingUtils';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isBookingExpired } from '../../utils/bookingLifecycleUtils';

type FilterTab = 'all' | 'requested' | 'negotiating';

export const BookingRequests = ({ navigation }: any) => {
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [broadcastAccess, setBroadcastAccess] = useState({ driverId: '', isVerified: false, outstationCleared: false });
  const [avoidedCustomerIds, setAvoidedCustomerIds] = useState<Set<string>>(new Set());
  const [customerReps, setCustomerReps] = useState<Record<string, CustomerReputationSummary>>({});

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadRequests = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const [reqs, avoided, drv] = await Promise.all([
        BookingService.getDriverRequests(uid),
        TwoWayReviewService.getDriverAvoidedCustomerIds(uid),
        DriverService.getDriverById(uid),
      ]);
      setAvoidedCustomerIds(avoided);
      const gate = drv ? await OutstationGateService.getFromBookings(drv).catch(() => null) : null;
      setBroadcastAccess({
        driverId: uid,
        isVerified: drv?.verificationStatus === 'verified',
        outstationCleared: gate?.unlocked === true,
      });
      // Silently omit requests from avoided customers, unverified Car Drop requests, and Outstation
      // requests the driver has not unlocked.
      const visible = reqs.filter(
        (r) =>
          !avoided.has(r.customerId) &&
          (r.bookingMode !== 'car_drop' || !drv || canDriverAcceptBookingMode(drv, 'car_drop')) &&
          (!isOutstationBookingType(r.tripType) || gate?.unlocked === true)
      );
      setRequests(visible);
      const uniqueCustIds = Array.from(new Set(visible.map((r) => r.customerId).filter(Boolean)));
      Promise.all(
        uniqueCustIds.map(async (cid) => [cid, await TwoWayReviewService.getCustomerReputationSummary(cid)] as const)
      )
        .then((pairs) => {
          const map: Record<string, CustomerReputationSummary> = {};
          for (const [cid, rep] of pairs) map[cid] = rep;
          setCustomerReps(map);
        })
        .catch(() => {});
    }
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadRequests);
    loadRequests();
    return unsubscribe;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  // Expired requests (date passed, trip never started) are not actionable: they
  // stay out of every counter and only appear at the end of the "All" tab.
  const liveRequests = requests.filter((r) => !isBookingExpired(r));
  const expiredRequests = requests.filter((r) => isBookingExpired(r));

  const filteredRequests =
    filterTab === 'requested'
      ? liveRequests.filter((r) => r.status === 'requested')
      : filterTab === 'negotiating'
      ? liveRequests.filter((r) => r.status === 'negotiating')
      : [...liveRequests, ...expiredRequests];

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: t('tabAllRequests'), count: liveRequests.length },
    { key: 'requested', label: t('tabNewRequests'), count: liveRequests.filter((r) => r.status === 'requested').length },
    {
      key: 'negotiating',
      label: t('tabInNegotiation'),
      count: liveRequests.filter((r) => r.status === 'negotiating').length,
    },
  ];

  const openItem = (item: Booking) => {
    const isNegotiating = item.status === 'negotiating';
    const isAcceptedOrActive =
      item.status === 'accepted' || item.status === 'in_progress' || item.status === 'completed' || isNegotiating;
    if (isAcceptedOrActive) {
      navigation.navigate('DriverBookingDetails', { bookingId: item.id });
    } else {
      navigation.navigate('RequestDetails', { requestId: item.id });
    }
  };

  const renderItem = ({ item }: { item: Booking }) => {
    const isNegotiating = item.status === 'negotiating';
    const isExpired = isBookingExpired(item);
    const priceValue = item.agreedPrice
      ? formatCurrency(item.agreedPrice)
      : item.currentOffer
      ? formatCurrency(item.currentOffer.amount)
      : formatCurrency(item.estimatedRate || item.indicativePrice || 0);
    const priceCaption = item.agreedPrice
      ? null
      : item.currentOffer
      ? t('pendingOffer')
      : t('estimatedPrefix').replace(/[:\s]+$/, '');
    const btnLabel =
      item.status === 'accepted'
        ? t('viewTripActionsBtn')
        : item.status === 'in_progress'
        ? t('completeTripBtn')
        : isNegotiating
        ? t('openChatAndNegotiate')
        : t('reviewAndRespond');
    const pickupLabel = item.pickupArea || item.pickupLocation;
    const dropLabel = item.destinationArea;

    return (
      <AppCard variant="elevated" padding="md" style={styles.card} onPress={() => openItem(item)}>
        <View style={styles.topRow}>
          <View style={styles.nameCol}>
            <Text style={[styles.custName, { color: colors.textPrimary }]} numberOfLines={1}>
              {item.customerSummary?.name || item.customerName || t('customerLabel')}
            </Text>
            <View style={styles.badgeRow}>
              <StatusBadge status={item.status} booking={item} size="sm" />
              {customerReps[item.customerId] ? (
                <CustomerReputationBadge summary={customerReps[item.customerId]} showTags />
              ) : (
                <View style={styles.ratingRow}>
                  <Star size={12} color={colors.starActive} fill={colors.starActive} />
                  <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                    {t('newCustomerLabel')}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.priceCol}>
            <Text style={[styles.price, { color: colors.textPrimary }]}>{priceValue}</Text>
            {priceCaption ? (
              <Text style={[styles.priceCaption, { color: colors.textSecondary }]}>
                {priceCaption}
              </Text>
            ) : null}
          </View>
        </View>

        <FleetPartnerBadge booking={item} />
        <CustomerTrustBadges customer={item.customerSummary} reputation={customerReps[item.customerId]} />

        {/* MASKED ROUTE */}
        <View style={[styles.routeBox, { backgroundColor: colors.surfaceSunken }]}>
          <View style={styles.routeRow}>
            <CircleDot size={14} color={colors.primary} />
            <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
              {pickupLabel}
            </Text>
          </View>
          {dropLabel ? (
            <View style={styles.routeRow}>
              <MapPin size={14} color={colors.accent} />
              <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
                {dropLabel}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <CalendarDays size={14} color={colors.textSecondary} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {t('dateAtTime', { date: item.date, time: item.startTime })} ·{' '}
            {t('durationHoursShort', { hours: item.durationHours })}
          </Text>
        </View>
        {item.vehicleType ? (
          <View style={styles.metaRow}>
            <Car size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {[item.carModel || t(getVehicleLabelKey(item.vehicleType)), item.carRegistrationNumber]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        ) : null}

        {isExpired ? null : (
          <PrimaryButton
            title={btnLabel}
            size="sm"
            variant={isNegotiating ? 'secondary' : 'primary'}
            fullWidth
            style={styles.actionBtn}
            onPress={() => openItem(item)}
          />
        )}
      </AppCard>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('navRequests')}</Text>
        <View style={[styles.countPill, { backgroundColor: colors.primarySoft }]}>
          <Text style={[styles.countText, { color: colors.primarySoftText }]}>{liveRequests.length}</Text>
        </View>
      </View>

      {/* FILTER TABS */}
      <View style={[styles.tabStrip, { backgroundColor: colors.surfaceSunken }]}>
        {tabs.map((tab) => {
          const active = filterTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilterTab(tab.key)}
              style={[styles.tabItem, active && { backgroundColor: colors.primary }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[styles.tabText, { color: active ? colors.textOnPrimary : colors.textSecondary }]}
              >
                {tab.label} <Text style={styles.tabular}>({tab.count})</Text>
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading && requests.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <>
            <AppCard
              variant="tinted"
              padding="md"
              style={styles.historyBanner}
              onPress={() => navigation.navigate('DriverBookingHistory')}
              accessibilityLabel={t('viewBookingHistoryAndTrips')}
            >
              <View style={styles.historyRow}>
                <IconBadge icon={History} tone="primary" size="sm" />
                <Text style={[styles.historyText, { color: colors.textPrimary }]}>
                  {t('viewBookingHistoryAndTrips')}
                </Text>
                <ChevronRight size={18} color={colors.textSecondary} />
              </View>
            </AppCard>
            <FleetBroadcastFeed {...broadcastAccess} avoidedCompanyIds={avoidedCustomerIds} />
            </>
          }
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.empty}>
              <IconBadge icon={Inbox} tone="neutral" size="lg" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noPendingRequests')}</Text>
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
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  title: { ...theme.typography.title, flexShrink: 1 },
  countPill: {
    minWidth: 28,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
  },
  countText: { ...theme.typography.label, fontVariant: ['tabular-nums'] },
  tabStrip: {
    flexDirection: 'row',
    marginHorizontal: theme.spacing.md,
    padding: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    gap: theme.spacing.xxs,
  },
  tabItem: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  tabText: { ...theme.typography.small, textAlign: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  list: { padding: theme.spacing.md, paddingBottom: 96 },
  historyBanner: { marginBottom: theme.spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  historyText: { ...theme.typography.label, flex: 1 },
  card: { marginBottom: theme.spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  nameCol: { flex: 1 },
  custName: { ...theme.typography.subheading },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xxs },
  ratingText: { ...theme.typography.small, fontVariant: ['tabular-nums'] },
  priceCol: { flexShrink: 0, maxWidth: '42%', alignItems: 'flex-end' },
  price: { ...theme.typography.subheading, fontVariant: ['tabular-nums'] },
  priceCaption: { ...theme.typography.micro, textAlign: 'right', marginTop: theme.spacing.xxs },
  routeBox: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    gap: theme.spacing.xs,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  routeText: { ...theme.typography.bodyMd, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  metaText: { ...theme.typography.bodyMd, flex: 1 },
  actionBtn: { marginTop: theme.spacing.sm },
  empty: { alignItems: 'center', padding: theme.spacing.xl, gap: theme.spacing.sm },
  emptyText: { ...theme.typography.bodyMd, textAlign: 'center' },
});
