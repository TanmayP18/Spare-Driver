import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ShieldCheck,
  Clock,
  Star,
  CheckCircle2,
  Inbox,
  Car,
  FileSpreadsheet,
  IndianRupee,
  ChevronRight,
  CalendarDays,
  MapPin,
  CalendarCheck,
  Wallet,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { canDriverAcceptBookingMode } from '../../utils/bookingModeUtils';
import { DriverService } from '../../services/driverService';
import { OutstationGateService } from '../../services/outstationGateService';
import { OutstationEligibility, isOutstationBookingType } from '../../utils/outstationGateUtils';
import { getAdminMinRates } from '../../utils/rateCardUtils';
import { evaluateDriverBoostStatus } from '../../utils/driverBoostUtils';
import { DriverBoostCard } from '../../components/DriverBoostCard';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { formatCurrency } from '../../utils/pricingUtils';
import { Booking, DriverSummary } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { SectionHeader } from '../../components/SectionHeader';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { FleetBroadcastFeed } from '../../components/fleet/FleetBroadcastFeed';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { useLanguage } from '../../context/LanguageContext';
import { isActiveBooking, isBookingExpired } from '../../utils/bookingLifecycleUtils';
import { getEffectiveBookingPricing } from '../../utils/tripExtensionUtils';
import { sortBookingsAscending } from '../../utils/scheduleUtils';
import { ReputationCard } from '../../components/ReputationCard';
import { buildReputationInput, computeReputation } from '../../utils/reputationEngine';

export const DriverHome = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [pendingItems, setPendingItems] = useState<Booking[]>([]);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const nextPricing = nextBooking ? getEffectiveBookingPricing(nextBooking) : null;
  const [metrics, setMetrics] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    pendingRequests: 0,
    completionRate: 100,
    reliabilityScore: 100,
    cancelledByDriver: 0,
    recentCompletedLast30Days: 0,
    uniqueCustomerCount: 0,
  });
  const [avoidedCustomerIds, setAvoidedCustomerIds] = useState<Set<string>>(new Set());
  const [outstationGate, setOutstationGate] = useState<OutstationEligibility | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();
  const rateCard = useLiveRateCard();
  const insets = useSafeAreaInsets();

  const loadData = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    const activeProfile = await DriverService.getDriverById(uid);
    setProfile(activeProfile || null);

    if (activeProfile) {
      const [pendingReqs, allBookings, liveMetrics, avoided, gate] = await Promise.all([
        BookingService.getDriverRequests(activeProfile.id),
        BookingService.getDriverBookings(activeProfile.id),
        BookingService.getDriverLiveMetrics(activeProfile.id),
        TwoWayReviewService.getDriverAvoidedCustomerIds(activeProfile.id),
        OutstationGateService.getFromBookings(activeProfile).catch(() => null),
      ]);
      setOutstationGate(gate);
      setAvoidedCustomerIds(avoided);
      // Expired requests, avoided customers, unverified Car Drop requests, and Outstation requests
      // the driver has not unlocked are silently omitted.
      setPendingItems(
        pendingReqs.filter(
          (b) =>
            !isBookingExpired(b) &&
            !avoided.has(b.customerId) &&
            (b.bookingMode !== 'car_drop' || canDriverAcceptBookingMode(activeProfile, 'car_drop')) &&
            (!isOutstationBookingType(b.tripType) || gate?.unlocked === true)
        )
      );
      setMetrics(liveMetrics);

      const active = sortBookingsAscending(
        allBookings.filter(
          (b) => (b.status === 'accepted' || b.status === 'in_progress') && isActiveBooking(b),
        ),
      );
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
  const isVerified = profile.verificationStatus === 'verified';
  const navyBg = isDark ? '#0F1A33' : '#1E3A8A';
  const navyText = '#FFFFFF';
  const navySubText = 'rgba(255,255,255,0.82)';

  const kpis = [
    {
      key: 'rating',
      icon: Star,
      tone: 'warning' as const,
      value: getRatingLabel(profile, t('ratingNewLabel')),
      label: t('rating'),
      valueColor: colors.starActive,
    },
    {
      key: 'completed',
      icon: CheckCircle2,
      tone: 'success' as const,
      value: String(metrics.completedTrips),
      label: t('tripsCompleted'),
      valueColor: colors.textPrimary,
    },
    {
      key: 'pending',
      icon: Inbox,
      tone: 'info' as const,
      value: String(pendingItems.length),
      label: t('pendingRequestsSection'),
      valueColor: colors.textPrimary,
    },
    {
      key: 'active',
      icon: Car,
      tone: 'primary' as const,
      value: String(metrics.activeTrips),
      label: t('activeTrips'),
      valueColor: colors.textPrimary,
    },
  ];

  const openPendingItem = (item: Booking) => {
    const isNegotiating = item.status === 'negotiating';
    const isAcceptedOrActive =
      item.status === 'accepted' || item.status === 'in_progress' || item.status === 'completed' || isNegotiating;
    if (isAcceptedOrActive) {
      navigation.navigate('DriverBookingDetails', { bookingId: item.id });
    } else {
      navigation.navigate('RequestDetails', { requestId: item.id });
    }
  };

  const renderEmpty = (icon: any, text: string) => (
    <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
      <IconBadge icon={icon} tone="neutral" size="lg" />
      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{text}</Text>
    </AppCard>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + theme.spacing.md }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
          {profile.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={styles.avatarImg} />
          ) : (
            <Text style={[styles.avatarText, { color: colors.primarySoftText }]}>{profile.initials}</Text>
          )}
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            {t('driverGreeting', { name: profile.name })}
          </Text>
          <View style={styles.pillRow}>
            <View
              style={[styles.pill, { backgroundColor: isVerified ? colors.successSoft : colors.warningSoft }]}
            >
              {isVerified ? (
                <ShieldCheck size={14} color={colors.successSoftText} />
              ) : (
                <Clock size={14} color={colors.warningSoftText} />
              )}
              <Text
                style={[styles.pillText, { color: isVerified ? colors.successSoftText : colors.warningSoftText }]}
              >
                {isVerified ? t('verified') : t('pendingVerification')}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: colors.neutralSoft }]}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={[styles.pillText, { color: colors.neutralSoftText }]}>{t('availableStatus')}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* KPI GRID */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <AppCard key={kpi.key} variant="elevated" padding="md" style={styles.kpiCard}>
            <IconBadge icon={kpi.icon} tone={kpi.tone} size="sm" />
            <Text style={[styles.kpiValue, { color: kpi.valueColor }]}>
              {kpi.value}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
              {kpi.label}
            </Text>
          </AppCard>
        ))}
      </View>
      <Text style={[styles.reliabilityText, { color: colors.textSecondary }]}>
        {t('reliability')}: <Text style={styles.tabular}>{metrics.completionRate}%</Text>
      </Text>

      {profile ? <ReputationCard reputation={computeReputation(buildReputationInput(profile, metrics))} /> : null}

      {outstationGate ? (
        <DriverBoostCard
          outstation={outstationGate}
          status={evaluateDriverBoostStatus({
            driver: { ...profile, completedTrips: Math.max(profile.completedTrips || 0, metrics.completedTrips) },
            outstationEligibility: outstationGate,
            ratingSummary: { averageRating: profile.avgRating, uniqueReviewCount: profile.reviewCount },
            completionRatePercent: metrics.completionRate,
            recentTripsLast30Days: metrics.recentCompletedLast30Days,
            // Every counted review comes from a different customer.
            uniqueCustomerCount: Math.max(metrics.uniqueCustomerCount, profile.reviewCount || 0),
          })}
          minOutstationRate={getAdminMinRates(rateCard).outstation}
          style={styles.boostCard}
        />
      ) : null}

      {/* MONTHLY EARNINGS CARD */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('MonthlyEarningsReport')}
        style={[styles.navyCard, { backgroundColor: navyBg }]}
        accessibilityRole="button"
        accessibilityLabel={t('monthlyEarningsReport')}
      >
        <View style={[styles.navyIcon, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
          <FileSpreadsheet size={22} color={navyText} />
        </View>
        <View style={styles.navyTextWrap}>
          <View style={styles.navyTitleRow}>
            <IndianRupee size={14} color={navyText} />
            <Text style={[styles.navyTitle, { color: navyText }]}>
              {t('monthlyEarningsReport')}
            </Text>
          </View>
          <Text style={[styles.navySub, { color: navySubText }]}>
            {t('monthlyReportCardSub', { food: formatCurrency(rateCard.foodAllowancePerDay) })}
          </Text>
        </View>
        <ChevronRight size={20} color={navyText} />
      </TouchableOpacity>

      {/* ACTIVE TRIP */}
      <SectionHeader title={t('confirmedNextTrip')} style={styles.sectionHeader} />
      {nextBooking ? (
        <AppCard
          variant="elevated"
          padding="md"
          onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: nextBooking.id })}
          accessibilityLabel={t('confirmedNextTrip')}
        >
          <View style={styles.cardTopRow}>
            <Text style={[styles.cardName, { color: colors.textPrimary }]} numberOfLines={1}>
              {nextBooking.customerSummary?.name || nextBooking.customerName || t('customerLabel')}
            </Text>
            <Text style={[styles.cardPrice, { color: colors.textPrimary }]}>
              {formatCurrency(getEffectiveBookingPricing(nextBooking).effectiveTotal)}
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <StatusBadge status={nextBooking.status} booking={nextBooking} size="sm" />
          </View>
          <View style={styles.metaRow}>
            <CalendarDays size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {t('dateAtTime', { date: nextBooking.date, time: nextBooking.startTime })} ·{' '}
              {t('durationHoursShort', { hours: nextBooking.durationHours })}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
              {nextBooking.pickupArea || nextBooking.pickupLocation}
            </Text>
          </View>
          {nextPricing && nextPricing.driverDepositAdvance > 0 ? (
            <View style={styles.metaRow}>
              <Wallet size={14} color={colors.successSoftText} />
              <Text style={[styles.metaText, { color: colors.successSoftText }]}>
                {t('zeroCommissionNote', {
                  advance: formatCurrency(nextPricing.driverDepositAdvance),
                  balance: formatCurrency(nextPricing.remainingDirectBalance),
                  total: formatCurrency(nextPricing.driverDepositAdvance + nextPricing.remainingDirectBalance),
                })}
              </Text>
            </View>
          ) : null}
          <PrimaryButton
            title={t('viewDetailsAndChat')}
            size="sm"
            fullWidth
            style={styles.cardBtn}
            onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: nextBooking.id })}
          />
        </AppCard>
      ) : (
        renderEmpty(CalendarCheck, t('noUpcomingTrips'))
      )}

      <FleetBroadcastFeed
        driverId={profile.id}
        isVerified={isVerified}
        outstationCleared={outstationGate?.unlocked === true}
        avoidedCompanyIds={avoidedCustomerIds}
      />

      {/* PENDING REQUESTS */}
      <SectionHeader title={t('pendingRequestsSection')} style={styles.sectionHeader} />
      {(newRequests.length > 0 || activeNegotiations.length > 0) && (
        <View style={styles.pillRow}>
          {newRequests.length > 0 && (
            <View style={[styles.pill, { backgroundColor: colors.infoSoft }]}>
              <Text style={[styles.pillText, { color: colors.infoSoftText }]}>
                {t('newRequestsBadge', { count: newRequests.length })}
              </Text>
            </View>
          )}
          {activeNegotiations.length > 0 && (
            <View style={[styles.pill, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.pillText, { color: colors.warningSoftText }]}>
                {t('negotiationsBadge', { count: activeNegotiations.length })}
              </Text>
            </View>
          )}
        </View>
      )}

      {pendingItems.length === 0
        ? renderEmpty(Inbox, t('noPendingRequests'))
        : pendingItems.map((item) => {
            const isNegotiating = item.status === 'negotiating';
            const pricing = getEffectiveBookingPricing(item);
            const price = pricing.isAgreed
              ? formatCurrency(pricing.effectiveTotal)
              : item.currentOffer
              ? formatCurrency(item.currentOffer.amount)
              : formatCurrency(pricing.effectiveTotal);
            const btnLabel =
              item.status === 'accepted'
                ? t('viewTripActionsBtn')
                : item.status === 'in_progress'
                ? t('completeTripBtn')
                : isNegotiating
                ? t('viewDetailsAndChat')
                : t('reviewBooking');

            return (
              <AppCard
                key={item.id}
                variant="elevated"
                padding="md"
                style={styles.listCard}
                onPress={() => openPendingItem(item)}
              >
                <View style={styles.cardTopRow}>
                  <Text style={[styles.cardName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {item.customerSummary?.name || item.customerName || t('customerLabel')}
                  </Text>
                  <Text style={[styles.cardPrice, { color: colors.textPrimary }]}>{price}</Text>
                </View>
                <View style={styles.badgeRow}>
                  <StatusBadge status={item.status} booking={item} size="sm" />
                </View>
                <FleetPartnerBadge booking={item} />
                <View style={styles.metaRow}>
                  <CalendarDays size={14} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {t('dateAtTime', { date: item.date, time: item.startTime })} ·{' '}
                    {t('durationHoursShort', { hours: item.durationHours })}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <MapPin size={14} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.pickupArea || item.pickupLocation}
                  </Text>
                </View>
                <PrimaryButton
                  title={btnLabel}
                  size="sm"
                  variant={isNegotiating ? 'secondary' : 'primary'}
                  fullWidth
                  style={styles.cardBtn}
                  onPress={() => openPendingItem(item)}
                />
              </AppCard>
            );
          })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  boostCard: { marginTop: theme.spacing.md },
  container: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md, paddingBottom: 96 },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.lg },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 56, height: 56 },
  avatarText: { ...theme.typography.heading },
  headerText: { flex: 1 },
  greeting: { ...theme.typography.title },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs + 1,
    borderRadius: theme.radii.pill,
  },
  pillText: { ...theme.typography.small },
  dot: { width: 8, height: 8, borderRadius: 4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: theme.spacing.sm },
  kpiCard: { width: '48.5%', gap: theme.spacing.xs },
  kpiValue: { ...theme.typography.title, fontVariant: ['tabular-nums'], marginTop: theme.spacing.xs },
  kpiLabel: { ...theme.typography.small },
  reliabilityText: { ...theme.typography.small, marginTop: theme.spacing.sm },
  tabular: { fontVariant: ['tabular-nums'] },
  navyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    marginTop: theme.spacing.lg,
    minHeight: theme.minTouch,
  },
  navyIcon: { width: 44, height: 44, borderRadius: theme.radii.md, alignItems: 'center', justifyContent: 'center' },
  navyTextWrap: { flex: 1 },
  navyTitleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xxs },
  navyTitle: { ...theme.typography.subheading, flexShrink: 1 },
  navySub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  sectionHeader: { marginTop: theme.spacing.lg },
  listCard: { marginTop: theme.spacing.sm },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  cardName: { ...theme.typography.subheading, flex: 1 },
  cardPrice: { ...theme.typography.subheading, flexShrink: 0, fontVariant: ['tabular-nums'] },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: theme.spacing.xs, marginBottom: theme.spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  metaText: { ...theme.typography.bodyMd, flex: 1 },
  cardBtn: { marginTop: theme.spacing.sm },
  emptyCard: { alignItems: 'center', gap: theme.spacing.sm },
  emptyText: { ...theme.typography.bodyMd, textAlign: 'center' },
});
