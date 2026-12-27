import React, { useEffect, useState } from 'react';
import { View, FlatList, ScrollView, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { CalendarDays, Car, Inbox, Radio, Star, CircleDot, MapPin } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { DriverService } from '../../services/driverService';
import { filterVisibleRequests } from '../../utils/driverRequestUtils';
import { CustomerReputationBadge } from '../../components/CustomerReputationBadge';
import { CustomerTrustBadges } from '../../components/CustomerTrustBadges';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { FleetBroadcastFeed } from '../../components/fleet/FleetBroadcastFeed';
import { OutstationGateService } from '../../services/outstationGateService';
import { useDriverBroadcasts } from '../../hooks/useDriverBroadcasts';
import { Booking, CustomerReputationSummary } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { AppCard } from '../../components/AppCard';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { OptionChips } from '../../components/OptionChips';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isBookingExpired } from '../../utils/bookingLifecycleUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';

type Segment = 'bookings' | 'convoys';
type FilterTab = 'all' | 'requested' | 'negotiating';

/** Jobs waiting for an answer. Direct bookings and convoy broadcasts are kept on separate tabs. */
export const BookingRequests = ({ navigation, route }: any) => {
  const [segment, setSegment] = useState<Segment>('bookings');
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [broadcastAccess, setBroadcastAccess] = useState({ driverId: '', isVerified: false, outstationCleared: false });
  const [avoidedCustomerIds, setAvoidedCustomerIds] = useState<Set<string>>(new Set());
  const [customerReps, setCustomerReps] = useState<Record<string, CustomerReputationSummary>>({});

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const broadcasts = useDriverBroadcasts({ ...broadcastAccess, avoidedCompanyIds: avoidedCustomerIds });

  const requestedSegment: Segment | undefined = route?.params?.segment;
  useEffect(() => {
    if (!requestedSegment) return;
    setSegment(requestedSegment);
    navigation.setParams({ segment: undefined });
  }, [requestedSegment, navigation]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const [reqs, avoided, drv] = await Promise.all([
          BookingService.getDriverRequests(uid, { throwOnError: true }),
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
        const visible = filterVisibleRequests(reqs, {
          driver: drv,
          avoidedCustomerIds: avoided,
          outstationUnlocked: gate?.unlocked === true,
        });
        setRequests(visible);
        // Without the profile the convoy tab cannot tell "none for you" from "not verified".
        setLoadFailed(!drv);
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
    } catch (e) {
      console.warn('Requests not loaded:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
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

  const newCount = liveRequests.filter((r) => r.status === 'requested').length;
  const negotiatingCount = liveRequests.length - newCount;
  // The status filter is only useful when both kinds are waiting.
  const showFilter = newCount > 0 && negotiatingCount > 0;
  const filteredRequests =
    showFilter && filterTab !== 'all'
      ? liveRequests.filter((r) => r.status === filterTab)
      : [...liveRequests, ...expiredRequests];

  const filters: { key: FilterTab; label: string }[] = [
    { key: 'all', label: `${t('tabAllRequests')} (${liveRequests.length})` },
    { key: 'requested', label: `${t('tabNewRequests')} (${newCount})` },
    { key: 'negotiating', label: `${t('tabInNegotiation')} (${negotiatingCount})` },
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
            {t('dateAtTime', { date: formatIsoToDisplay(item.date), time: item.startTime })} ·{' '}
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

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
  );
  const convoyEmpty = broadcastAccess.isVerified ? (
    <EmptyState icon={Radio} title={t('brNoConvoys')} body={t('s2ConvoyHint')} testID="convoys-empty" />
  ) : (
    <EmptyState
      icon={Radio}
      tone="warning"
      title={t('brConvoyUnverified')}
      actionLabel={t('upiVerifyCta')}
      onAction={() => navigation.navigate('VerificationUI')}
      testID="convoys-unverified"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SegmentedTabs
        tabs={[
          { key: 'bookings', label: t('brTabBookings'), count: liveRequests.length },
          { key: 'convoys', label: t('brTabConvoy'), count: broadcasts.length },
        ]}
        selected={segment}
        onSelect={setSegment}
        style={styles.segments}
      />

      {loading && requests.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
        </View>
      ) : segment === 'convoys' ? (
        <ScrollView contentContainerStyle={styles.list} refreshControl={refreshControl}>
          {loadFailed && !broadcastAccess.driverId ? (
            <LoadFailedState onRetry={loadRequests} />
          ) : broadcasts.length > 0 ? (
            <FleetBroadcastFeed driverId={broadcastAccess.driverId} broadcasts={broadcasts} />
          ) : (
            convoyEmpty
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={refreshControl}
          ListHeaderComponent={
            showFilter ? <OptionChips options={filters} selected={filterTab} onSelect={setFilterTab} /> : null
          }
          renderItem={renderItem}
          ListEmptyComponent={
            loadFailed ? (
              <LoadFailedState onRetry={loadRequests} />
            ) : (
              <EmptyState
                icon={Inbox}
                title={t('noPendingRequests')}
                body={t('s2NoRequestsHint')}
                actionLabel={t('dhOpenCalendar')}
                actionIcon={CalendarDays}
                onAction={() => navigation.navigate('AvailabilityManager')}
                testID="requests-empty"
              />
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
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  segments: { marginHorizontal: theme.spacing.md, marginTop: theme.spacing.md },
  list: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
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
});
