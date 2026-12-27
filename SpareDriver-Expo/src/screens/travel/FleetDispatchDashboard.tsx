import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { Building2, Car, CheckCircle2, Clock, History, Radio, Send, UserCheck, XCircle } from 'lucide-react-native';
import { Avatar } from '../../components/Avatar';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { SectionHeader } from '../../components/SectionHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { BroadcastSummary } from '../../components/fleet/BroadcastSummary';
import { FleetBroadcastModal } from '../../components/fleet/FleetBroadcastModal';
import { FleetCarCard } from '../../components/fleet/FleetCarCard';
import { VolumeWaiverNote } from '../../components/fleet/VolumeWaiverNote';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTravelCompany } from '../../hooks/useTravelCompany';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import type { Booking, DriverSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { isActiveBooking, isPastBooking } from '../../utils/bookingLifecycleUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { normalizeBookingDateToIso } from '../../utils/tripDateGateUtils';
import { FleetBroadcast, TravelCompanyStatus, evaluateTravelVolumeWaiver, formatFleetCar } from '../../utils/travelCompanyUtils';
import { formatBookingDates } from '../../utils/tripExtensionUtils';

const startIso = (b: Booking) => normalizeBookingDateToIso(b.startDate) ?? normalizeBookingDateToIso(b.date) ?? '';

const PAST_TRIPS_SHOWN = 5;

/** Travel company home: dispatch, then every live car. Broadcasts and past trips stay one tap away. */
export const FleetDispatchDashboard = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const company = useTravelCompany();
  const uid = company?.id;
  const verified = company?.travelCompanyVerified === true;
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [bookingsFailed, setBookingsFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [broadcasts, setBroadcasts] = useState<FleetBroadcast[]>([]);
  const [drivers, setDrivers] = useState<Record<string, DriverSummary>>({});
  const [driverAttempt, setDriverAttempt] = useState(0);
  const [failedDriverIds, setFailedDriverIds] = useState<string[]>([]);
  const [reviewStatus, setReviewStatus] = useState<TravelCompanyStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [statusAttempt, setStatusAttempt] = useState(0);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  useEffect(() => {
    if (!uid) return undefined;
    setBookingsFailed(false);
    const stopBookings = BookingService.subscribeToUserBookings(uid, 'customer', setBookings, () => setBookingsFailed(true));
    const stopBroadcasts = TravelCompanyService.subscribeCompanyBroadcasts(uid, setBroadcasts);
    return () => {
      stopBookings();
      stopBroadcasts();
    };
  }, [uid, loadAttempt]);

  useEffect(() => {
    if (!uid || verified) return undefined;
    const loadStatus = () => {
      setStatusFailed(false);
      TravelCompanyService.getTravelCompanyVerification(uid)
        .then((record) => setReviewStatus(record?.status ?? 'pending'))
        .catch(() => setStatusFailed(true));
    };
    loadStatus();
    return navigation.addListener('focus', loadStatus);
  }, [uid, verified, navigation, statusAttempt]);

  const activeCars = useMemo(
    () =>
      (bookings ?? [])
        .filter((b) => isActiveBooking(b))
        .sort(
          (a, b) =>
            Number(b.status === 'in_progress') - Number(a.status === 'in_progress') ||
            startIso(a).localeCompare(startIso(b)),
        ),
    [bookings],
  );

  const pastTrips = useMemo(
    () =>
      (bookings ?? [])
        .filter((b) => isPastBooking(b))
        .sort((a, b) => startIso(b).localeCompare(startIso(a)))
        .slice(0, PAST_TRIPS_SHOWN),
    [bookings],
  );

  // Driver names for the board and the interested list; each profile is read once.
  const neededIds = Array.from(
    new Set([...activeCars.map((b) => b.driverId), ...broadcasts.flatMap((b) => b.interestedDriverIds)]),
  ).filter((id) => id && !drivers[id]);
  const neededKey = neededIds.join('|');
  useEffect(() => {
    if (!neededKey) return undefined;
    let current = true;
    Promise.all(neededKey.split('|').map((id) => DriverService.getDriverById(id).catch(() => undefined))).then((found) => {
      if (!current) return;
      const loaded = found.filter((d): d is DriverSummary => !!d);
      const loadedIds = new Set(loaded.map((d) => d.id));
      setFailedDriverIds(neededKey.split('|').filter((id) => !loadedIds.has(id)));
      if (loaded.length > 0) {
        setDrivers((prev) => ({ ...prev, ...Object.fromEntries(loaded.map((d) => [d.id, d])) }));
      }
    });
    return () => {
      current = false;
    };
  }, [neededKey, driverAttempt]);

  if (!company || !bookings) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {bookingsFailed ? (
          <LoadFailedState onRetry={() => setLoadAttempt((n) => n + 1)} />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }

  const isDispatched = (driverId: string, b: FleetBroadcast) =>
    activeCars.some((c) => c.driverId === driverId && startIso(c) >= b.startDate && startIso(c) <= b.endDate);

  const dispatchToDriver = (driver: DriverSummary, b: FleetBroadcast) =>
    navigation.navigate('TripRequirements', {
      preselectedDriver: driver,
      fleetPrefill: {
        startDate: b.startDate,
        endDate: b.endDate,
        pickupArea: b.pickupArea,
        dropArea: b.dropArea,
        tripType: b.tripType,
      },
    });

  const confirmClose = (b: FleetBroadcast) =>
    appAlert(
      t('fbCloseTitle'),
      t('fbCloseBody'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('fbCloseBtn'),
          onPress: () => {
            TravelCompanyService.closeFleetBroadcast(b.id).catch(() =>
              appAlert(t('error'), t('fbCloseFailed'), undefined, { variant: 'danger' }),
            );
          },
        },
      ],
      { variant: 'confirm' },
    );

  const rejected = reviewStatus === 'rejected';
  // Without the record we cannot say "pending": the document may have been rejected.
  const statusUnknown = statusFailed && !reviewStatus;
  const bannerFg = rejected ? colors.dangerSoftText : colors.warningSoftText;
  const BannerIcon = rejected ? XCircle : Clock;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHero icon={Building2} title={company.companyName} subtitle={t('s2DispatchHeroSub')} testID="dispatch-hero">
          {verified ? <FleetPartnerBadge booking={{ isTravelCompanyBooking: true }} style={styles.heroBadge} /> : null}
        </ScreenHero>

        {verified ? null : (
          <View
            style={[styles.banner, { backgroundColor: rejected ? colors.dangerSoft : colors.warningSoft }]}
            testID="company-pending-banner"
          >
            <BannerIcon size={20} color={bannerFg} />
            <View style={styles.flex}>
              <Text style={[styles.bannerTitle, { color: bannerFg }]}>
                {t(statusUnknown ? 's2StatusUnknownTitle' : rejected ? 'tcRejectedTitle' : 'tcPendingTitle')}
              </Text>
              <Text style={[styles.small, { color: bannerFg }]}>
                {t(statusUnknown ? 's2StatusUnknownBody' : rejected ? 'tcRejectedBody' : 'tcPendingBody')}
              </Text>
              {statusUnknown ? (
                <PrimaryButton
                  title={t('uxRetry')}
                  size="sm"
                  variant="outline"
                  onPress={() => setStatusAttempt((n) => n + 1)}
                  style={styles.bannerBtn}
                  testID="company-status-retry"
                />
              ) : null}
              {rejected ? (
                <PrimaryButton
                  title={t('tcResubmitBtn')}
                  size="sm"
                  variant="outline"
                  onPress={() => navigation.navigate('Profile')}
                  style={styles.bannerBtn}
                />
              ) : null}
            </View>
          </View>
        )}

        <View style={styles.actionRow}>
          <PrimaryButton
            title={t('fdDispatchBtn')}
            icon={Send}
            disabled={!verified}
            onPress={() => navigation.navigate('TripRequirements')}
            fullWidth
            testID="dispatch-car"
          />
          <PrimaryButton
            title={t('fdConvoyBtn')}
            icon={Radio}
            variant="outline"
            disabled={!verified}
            onPress={() => setBroadcastOpen(true)}
            fullWidth
            testID="broadcast-need"
          />
        </View>
        <VolumeWaiverNote waiver={evaluateTravelVolumeWaiver(bookings, company.id)} />

        <SectionHeader title={t('fdLiveTitle', { count: activeCars.length })} style={styles.section} />
        {activeCars.length === 0 ? (
          <EmptyState
            icon={Car}
            title={t('s2DispatchEmptyTitle')}
            body={t(verified ? 's2DispatchEmptyBody' : 's2DispatchEmptyLocked')}
            actionLabel={t(verified ? 'fdDispatchBtn' : 'fgAddBtn')}
            actionIcon={verified ? Send : Car}
            onAction={() => navigation.navigate(verified ? 'TripRequirements' : 'FleetGarage')}
            testID="dispatch-empty"
          />
        ) : (
          activeCars.map((b) => (
            <FleetCarCard
              key={b.id}
              booking={b}
              driverName={drivers[b.driverId]?.name}
              onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
            />
          ))
        )}

        {broadcasts.length > 0 ? (
          <CollapsibleCard
            title={t('fbOpenTitle')}
            summary={t('fbInterestedCount', {
              count: broadcasts.reduce((sum, b) => sum + b.interestedDriverIds.length, 0),
            })}
            value={String(broadcasts.length)}
            icon={Radio}
            style={styles.collapsed}
            testID="open-broadcasts"
          >
            {broadcasts.map((b) => (
              <View key={b.id} style={[styles.broadcast, { borderTopColor: colors.borderSubtle }]}>
                <BroadcastSummary broadcast={b} />
                <Text style={[styles.interested, { color: colors.textPrimary }]}>
                  {t('fbInterestedCount', { count: b.interestedDriverIds.length })}
                </Text>
                {b.interestedDriverIds.map((id) => {
                  const driver = drivers[id];
                  if (!driver) {
                    return failedDriverIds.includes(id) ? (
                      <Pressable
                        key={id}
                        onPress={() => setDriverAttempt((n) => n + 1)}
                        accessibilityRole="button"
                        style={[styles.driver, { backgroundColor: colors.surfaceSunken }]}
                        testID={`interested-retry-${id}`}
                      >
                        <Text style={[styles.small, { color: colors.textSecondary }]}>{t('s2DriverNotLoaded')}</Text>
                      </Pressable>
                    ) : (
                      <ActivityIndicator key={id} color={colors.primary} style={styles.driverLoading} />
                    );
                  }
                  return (
                    <View key={id} style={[styles.driver, { backgroundColor: colors.surfaceSunken }]}>
                      <View style={styles.driverRow}>
                        <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={36} />
                        <View style={styles.flex}>
                          <Text style={[styles.driverName, { color: colors.textPrimary }]}>{driver.name}</Text>
                          <Text style={[styles.small, { color: colors.textSecondary }]}>
                            {`${t('rating')}: ${getRatingLabel(driver, t('ratingNewLabel'))}`}
                          </Text>
                        </View>
                      </View>
                      {isDispatched(id, b) ? (
                        <View style={styles.dispatched}>
                          <CheckCircle2 size={16} color={colors.success} />
                          <Text style={[styles.small, { color: colors.success }]}>{t('fbDispatched')}</Text>
                        </View>
                      ) : (
                        <PrimaryButton
                          title={t('fbDispatchToDriver')}
                          icon={UserCheck}
                          size="sm"
                          fullWidth
                          disabled={!verified}
                          onPress={() => dispatchToDriver(driver, b)}
                        />
                      )}
                    </View>
                  );
                })}
                <PrimaryButton title={t('fbCloseBtn')} variant="ghost" size="sm" onPress={() => confirmClose(b)} />
              </View>
            ))}
          </CollapsibleCard>
        ) : null}

        {pastTrips.length > 0 ? (
          <CollapsibleCard
            title={t('fdPastTitle')}
            summary={t('fdPastSummary', { count: pastTrips.length })}
            icon={History}
            tone="neutral"
            style={styles.collapsed}
            testID="past-dispatches"
          >
            {pastTrips.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
                accessibilityRole="button"
                style={[styles.pastRow, { borderTopColor: colors.borderSubtle }]}
              >
                <View style={styles.flex}>
                  <Text style={[styles.driverName, { color: colors.textPrimary }]}>
                    {formatFleetCar({ carModel: b.carModel, registrationNumber: b.carRegistrationNumber }) || '-'}
                  </Text>
                  <Text style={[styles.small, { color: colors.textSecondary }]}>{formatBookingDates(b)}</Text>
                </View>
                <StatusBadge status={b.status} booking={b} size="sm" />
              </Pressable>
            ))}
          </CollapsibleCard>
        ) : null}
      </ScrollView>
      <FleetBroadcastModal visible={broadcastOpen} company={company} onClose={() => setBroadcastOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  heroBadge: { marginTop: theme.spacing.md },
  driverLoading: { marginTop: theme.spacing.sm },
  banner: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  bannerTitle: { ...theme.typography.label },
  bannerBtn: { marginTop: theme.spacing.sm, alignSelf: 'flex-start' },
  small: { ...theme.typography.small },
  actionRow: { gap: theme.spacing.sm, marginBottom: theme.spacing.sm + 4 },
  collapsed: { marginTop: theme.spacing.md },
  broadcast: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: theme.spacing.md },
  pastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    paddingVertical: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  section: { marginTop: theme.spacing.lg },
  interested: { ...theme.typography.label, marginTop: theme.spacing.md },
  driver: { gap: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.md, marginTop: theme.spacing.sm },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  driverName: { ...theme.typography.label },
  dispatched: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
});
