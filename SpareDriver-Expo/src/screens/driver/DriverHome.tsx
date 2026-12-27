import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import {
  Building2,
  CalendarCheck2,
  CalendarDays,
  CalendarOff,
  ChevronRight,
  Clock,
  FileBarChart,
  Inbox,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react-native';
import { makeShadow, theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { AppText as Text } from '../../components/AppText';
import { Avatar } from '../../components/Avatar';
import { DriverBoostCard } from '../../components/DriverBoostCard';
import { GradientSurface } from '../../components/GradientSurface';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProfileQuickTiles } from '../../components/ProfileActions';
import { LoadState } from '../../components/SettingsPage';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDriverBroadcasts } from '../../hooks/useDriverBroadcasts';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { AvailabilityService, findFullDayBlocks, isMultiDayBlock } from '../../services/availabilityService';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { OutstationGateService } from '../../services/outstationGateService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { UserPrivateService } from '../../services/userPrivateService';
import { Booking, DriverSummary, ScheduleBlock } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { evaluateDriverBoostStatus } from '../../utils/driverBoostUtils';
import { filterVisibleRequests, isPendingRequest, pickCurrentTrip } from '../../utils/driverRequestUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { OutstationEligibility } from '../../utils/outstationGateUtils';
import { formatCurrency } from '../../utils/pricingUtils';
import { getAdminMinRates } from '../../utils/rateCardUtils';
import { getTodayIST } from '../../utils/tripDateGateUtils';
import { getEffectiveBookingPricing } from '../../utils/tripExtensionUtils';
import { driverVerificationLabelKey } from '../../utils/verificationRules';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { createSubmitLock } from '../../utils/submitGuard';

const TRIP_TITLES: Record<string, string> = {
  in_progress: 'tripInProgressTitle',
  accepted: 'confirmedNextTrip',
  awaiting_confirmation_payment: 'driverAwaitingDepositTitle',
};

/** What matters right now: am I available, which trip is next, and who is waiting for my reply. */
export const DriverHome = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState<Booking[]>([]);
  const [trip, setTrip] = useState<Booking | null>(null);
  const [metrics, setMetrics] = useState({
    completedTrips: 0,
    completionRate: 100,
    recentCompletedLast30Days: 0,
    uniqueCustomerCount: 0,
  });
  const [avoidedCustomerIds, setAvoidedCustomerIds] = useState<Set<string>>(new Set());
  const [outstationGate, setOutstationGate] = useState<OutstationEligibility | null>(null);
  /** Blocks that cover the whole of today. Undefined until loaded. */
  const [dayOff, setDayOff] = useState<ScheduleBlock[]>();
  const [dayOffFailed, setDayOffFailed] = useState(false);
  /** False until bookings have been read once, so "no requests" is never shown for a failed load. */
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const availabilityLock = useRef(createSubmitLock()).current;
  const [refreshing, setRefreshing] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const rateCard = useLiveRateCard();

  const uid = getAuth().currentUser?.uid ?? '';
  const isVerified = profile?.verificationStatus === 'verified';
  const outstationUnlocked = outstationGate?.unlocked === true;
  const broadcasts = useDriverBroadcasts({
    driverId: uid,
    isVerified,
    outstationCleared: outstationUnlocked,
    avoidedCompanyIds: avoidedCustomerIds,
  });

  const loadToday = async () => {
    const today = getTodayIST();
    setDayOffFailed(false);
    try {
      const blocks = await AvailabilityService.getBlocksForDate(uid, today, { throwOnError: true });
      setDayOff(findFullDayBlocks(blocks, today));
    } catch {
      // The switch stays off limits until today's real state is known.
      setDayOff(undefined);
      setDayOffFailed(true);
    }
  };

  const loadData = async () => {
    if (!uid) return;
    setFailed(false);
    loadToday();
    try {
      const driver = await DriverService.getDriverById(uid);
      if (!driver) {
        // A failed refresh keeps what is already on screen.
        setFailed(true);
        return;
      }
      setProfile(driver);

      const [requests, bookings, liveMetrics, avoided, gate] = await Promise.all([
        BookingService.getDriverRequests(driver.id, { throwOnError: true }),
        BookingService.getDriverBookings(driver.id, { throwOnError: true }),
        BookingService.getDriverLiveMetrics(driver.id, { throwOnError: true }),
        TwoWayReviewService.getDriverAvoidedCustomerIds(driver.id),
        OutstationGateService.getFromBookings(driver).catch(() => null),
      ]);
      setOutstationGate(gate);
      setAvoidedCustomerIds(avoided);
      setPending(
        filterVisibleRequests(
          requests.filter((b) => isPendingRequest(b)),
          { driver, avoidedCustomerIds: avoided, outstationUnlocked: gate?.unlocked === true },
        ),
      );
      setMetrics(liveMetrics);
      setTrip(pickCurrentTrip(bookings));
      setJobsLoaded(true);
    } catch (e) {
      console.warn('Driver home not loaded:', e);
      setFailed(true);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    loadData();
    if (uid) UserPrivateService.hideLegacyIdentityNumbers(uid);
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const openCalendar = () => navigation.navigate('AvailabilityManager');

  const toggleAvailable = async (available: boolean) => {
    if (!dayOff || savingAvailability) return;
    if (available && dayOff.some(isMultiDayBlock)) {
      openCalendar();
      return;
    }
    if (!availabilityLock.acquire()) return;
    setSavingAvailability(true);
    try {
      if (available) await Promise.all(dayOff.map((b) => AvailabilityService.deleteBlock(b.id)));
      else await AvailabilityService.blockFullDay(uid, getTodayIST(), t('personalWorkReason'));
    } catch {
      appAlert(t('error'), t('dhAvailabilityFailed'), undefined, { variant: 'danger' });
    } finally {
      await loadToday();
      availabilityLock.release();
      setSavingAvailability(false);
    }
  };

  if (!profile) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={loadData} />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }

  const isAvailable = dayOff?.length === 0;
  const newCount = pending.filter((b) => b.status === 'requested').length;
  const talkingCount = pending.length - newCount;
  const pricing = trip ? getEffectiveBookingPricing(trip) : null;
  const openTrip = () => trip && navigation.navigate('DriverBookingDetails', { bookingId: trip.id });

  const pill = (bg: string, fg: string, text: string, Icon?: typeof Star) => (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {Icon ? <Icon size={14} color={fg} /> : null}
      <Text style={[styles.pillText, { color: fg }]}>{text}</Text>
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      {/* WHO I AM AND WHETHER I AM AVAILABLE */}
      <GradientSurface preset="hero" style={[styles.header, makeShadow(2, colors.shadow)]}>
        <Avatar name={profile.name} initials={profile.initials} photoUrl={profile.photoUrl} size={48} />
        <View style={styles.flex}>
          <Text style={[styles.greeting, { color: colors.textOnHero }]}>{t('driverGreeting', { name: profile.name })}</Text>
          <View style={styles.pillRow}>
            {isVerified
              ? pill(colors.successSoft, colors.successSoftText, t('verified'), ShieldCheck)
              : pill(colors.warningSoft, colors.warningSoftText, t(driverVerificationLabelKey(profile?.verificationStatus)), Clock)}
            {pill(colors.accentSoft, colors.accentSoftText, getRatingLabel(profile, t('ratingNewLabel')), Star)}
          </View>
        </View>
      </GradientSurface>

      <AppCard variant="elevated" padding="md" style={styles.card} testID="driver-availability">
        <View style={styles.row}>
          <IconBadge icon={isAvailable ? CalendarCheck2 : CalendarOff} tone={isAvailable ? 'success' : 'neutral'} size="md" />
          <View style={styles.flex}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('dhAvailableToday')}</Text>
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              {t(dayOffFailed ? 's2AvailUnknown' : !dayOff ? 'loading' : isAvailable ? 'dhAvailableOnSub' : 'dhAvailableOffSub')}
            </Text>
          </View>
          <Switch
            value={isAvailable}
            onValueChange={toggleAvailable}
            disabled={!dayOff || savingAvailability}
            trackColor={{ false: colors.borderStrong, true: colors.success }}
            thumbColor={colors.textOnHero}
            accessibilityLabel={t('dhAvailableToday')}
            testID="driver-availability-switch"
          />
        </View>
        <PrimaryButton
          title={t('dhOpenCalendar')}
          icon={CalendarDays}
          variant="ghost"
          size="sm"
          onPress={openCalendar}
          testID="driver-open-calendar"
        />
      </AppCard>

      {failed ? (
        <AppCard variant="outlined" padding="none" style={styles.card} testID="driver-home-failed">
          <LoadState failed onRetry={loadData} />
        </AppCard>
      ) : null}

      {/* CURRENT OR NEXT TRIP */}
      {trip && pricing ? (
        <AppCard variant="featured" padding="md" style={styles.card} onPress={openTrip} testID="driver-current-trip">
          <Text style={[styles.overline, { color: colors.primary }]}>{t(TRIP_TITLES[trip.status])}</Text>
          <View style={styles.row}>
            <Text style={[styles.title, styles.flex, { color: colors.textPrimary }]}>
              {trip.customerSummary?.name || trip.customerName || t('customerLabel')}
            </Text>
            <Text style={[styles.title, theme.tabularNums, { color: colors.textPrimary }]}>
              {formatCurrency(pricing.effectiveTotal)}
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <StatusBadge status={trip.status} booking={trip} size="sm" />
          </View>
          <View style={styles.metaRow}>
            <CalendarDays size={14} color={colors.textSecondary} />
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {t('dateAtTime', { date: formatIsoToDisplay(trip.date), time: trip.startTime })}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{trip.pickupArea || trip.pickupLocation}</Text>
          </View>
          {pricing.driverDepositAdvance > 0 ? (
            <View style={styles.metaRow}>
              <Wallet size={14} color={colors.successSoftText} />
              <Text style={[styles.meta, theme.tabularNums, { color: colors.successSoftText }]}>
                {t('zeroCommissionNote', {
                  advance: formatCurrency(pricing.driverDepositAdvance),
                  balance: formatCurrency(pricing.remainingDirectBalance),
                  total: formatCurrency(pricing.driverDepositAdvance + pricing.remainingDirectBalance),
                })}
              </Text>
            </View>
          ) : null}
          <PrimaryButton title={t('fdOpenTrip')} fullWidth style={styles.cardBtn} onPress={openTrip} />
        </AppCard>
      ) : null}

      {/* REQUESTS WAITING FOR A REPLY */}
      {jobsLoaded ? <AppCard
        variant={pending.length > 0 ? 'tinted' : 'elevated'}
        padding="md"
        style={styles.card}
        onPress={() => navigation.navigate('Requests', { segment: 'bookings' })}
        accessibilityLabel={
          pending.length > 0 ? t('dhRequestsWaiting', { count: pending.length }) : t('dhNoRequests')
        }
        testID="driver-requests-summary"
      >
        <View style={styles.row}>
          <IconBadge icon={Inbox} tone={pending.length > 0 ? 'warning' : 'neutral'} size="md" />
          <View style={styles.flex}>
            <Text style={[styles.title, theme.tabularNums, { color: colors.textPrimary }]}>
              {pending.length > 0 ? t('dhRequestsWaiting', { count: pending.length }) : t('dhNoRequests')}
            </Text>
            {pending.length > 0 ? (
              <View style={styles.pillRow}>
                {newCount > 0 ? pill(colors.infoSoft, colors.infoSoftText, t('newRequestsBadge', { count: newCount })) : null}
                {talkingCount > 0
                  ? pill(colors.warningSoft, colors.warningSoftText, t('negotiationsBadge', { count: talkingCount }))
                  : null}
              </View>
            ) : (
              <Text style={[styles.small, { color: colors.textSecondary }]}>{t('s2NoRequestsHint')}</Text>
            )}
          </View>
          <ChevronRight size={20} color={colors.textSecondary} />
        </View>
      </AppCard> : null}

      {broadcasts.length > 0 ? (
        <AppCard
          variant="tinted"
          padding="md"
          style={styles.card}
          onPress={() => navigation.navigate('Requests', { segment: 'convoys' })}
          accessibilityLabel={t('dhConvoyOpen', { count: broadcasts.length })}
          testID="driver-convoy-summary"
        >
          <View style={styles.row}>
            <IconBadge icon={Building2} tone="primary" size="md" />
            <Text style={[styles.title, styles.flex, theme.tabularNums, { color: colors.textPrimary }]}>
              {t('dhConvoyOpen', { count: broadcasts.length })}
            </Text>
            <ChevronRight size={20} color={colors.textSecondary} />
          </View>
        </AppCard>
      ) : null}

      <ProfileQuickTiles
        actions={[
          {
            key: 'rates',
            icon: IndianRupee,
            tone: 'primary',
            label: t('dhMyRates'),
            onPress: () => navigation.navigate('DriverRates'),
            testID: 'driver-tile-rates',
          },
          {
            key: 'earnings',
            icon: FileBarChart,
            tone: 'success',
            label: t('dhEarnings'),
            onPress: () => navigation.navigate('MonthlyEarningsReport'),
            testID: 'driver-tile-earnings',
          },
        ]}
      />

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
          style={styles.boost}
        />
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md },
  greeting: { ...theme.typography.heading },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs + 1,
    borderRadius: theme.radii.pill,
  },
  pillText: { ...theme.typography.small, ...theme.tabularNums },
  card: { marginTop: theme.spacing.sm + 4 },
  boost: { marginTop: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm + 4 },
  title: { ...theme.typography.subheading },
  small: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  overline: { ...theme.typography.label, marginBottom: theme.spacing.xs },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', marginVertical: theme.spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  meta: { ...theme.typography.bodyMd, flex: 1 },
  cardBtn: { marginTop: theme.spacing.md },
});
