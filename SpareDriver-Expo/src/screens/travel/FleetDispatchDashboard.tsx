import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { Car, CheckCircle2, Clock, Radio, Send, UserCheck, XCircle } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { GradientSurface } from '../../components/GradientSurface';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionHeader } from '../../components/SectionHeader';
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
import { makeShadow, theme } from '../../theme';
import type { Booking, DriverSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { normalizeBookingDateToIso } from '../../utils/tripDateGateUtils';
import { FleetBroadcast, TravelCompanyStatus, evaluateTravelVolumeWaiver } from '../../utils/travelCompanyUtils';

const startIso = (b: Booking) => normalizeBookingDateToIso(b.startDate) ?? normalizeBookingDateToIso(b.date) ?? '';

/** Travel company home: every live car, the monthly fee perk, and open convoy broadcasts. */
export const FleetDispatchDashboard = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const company = useTravelCompany();
  const uid = company?.id;
  const verified = company?.travelCompanyVerified === true;
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [broadcasts, setBroadcasts] = useState<FleetBroadcast[]>([]);
  const [drivers, setDrivers] = useState<Record<string, DriverSummary>>({});
  const [reviewStatus, setReviewStatus] = useState<TravelCompanyStatus | null>(null);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  useEffect(() => {
    if (!uid) return undefined;
    const stopBookings = BookingService.subscribeToUserBookings(uid, 'customer', setBookings);
    const stopBroadcasts = TravelCompanyService.subscribeCompanyBroadcasts(uid, setBroadcasts);
    return () => {
      stopBookings();
      stopBroadcasts();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || verified) return undefined;
    const loadStatus = () =>
      TravelCompanyService.getTravelCompanyVerification(uid)
        .then((record) => setReviewStatus(record?.status ?? 'pending'))
        .catch(() => {});
    loadStatus();
    return navigation.addListener('focus', loadStatus);
  }, [uid, verified, navigation]);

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
      if (loaded.length > 0) {
        setDrivers((prev) => ({ ...prev, ...Object.fromEntries(loaded.map((d) => [d.id, d])) }));
      }
    });
    return () => {
      current = false;
    };
  }, [neededKey]);

  if (!company || !bookings) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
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
  const bannerFg = rejected ? colors.dangerSoftText : colors.warningSoftText;
  const BannerIcon = rejected ? XCircle : Clock;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <GradientSurface preset="hero" style={[styles.hero, makeShadow(2, colors.shadow)]}>
          <Text style={[styles.company, { color: colors.textOnHero }]}>{company.companyName}</Text>
          {verified ? <FleetPartnerBadge booking={{ isTravelCompanyBooking: true }} /> : null}
          <View style={styles.heroStats}>
            {[
              { label: t('fdActiveCars'), value: activeCars.length },
              { label: t('fdOpenBroadcasts'), value: broadcasts.length },
            ].map((stat) => (
              <View
                key={stat.label}
                style={[styles.heroStat, { backgroundColor: colors.gradientChip, borderColor: colors.gradientChipBorder }]}
              >
                <Text style={[styles.heroValue, { color: colors.textOnHero }]}>{stat.value}</Text>
                <Text style={[styles.small, { color: colors.textOnHeroMuted }]}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </GradientSurface>

        {verified ? null : (
          <View
            style={[styles.banner, { backgroundColor: rejected ? colors.dangerSoft : colors.warningSoft }]}
            testID="company-pending-banner"
          >
            <BannerIcon size={20} color={bannerFg} />
            <View style={styles.flex}>
              <Text style={[styles.bannerTitle, { color: bannerFg }]}>
                {t(rejected ? 'tcRejectedTitle' : 'tcPendingTitle')}
              </Text>
              <Text style={[styles.small, { color: bannerFg }]}>{t(rejected ? 'tcRejectedBody' : 'tcPendingBody')}</Text>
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

        <VolumeWaiverNote waiver={evaluateTravelVolumeWaiver(bookings, company.id)} style={styles.gap} />

        <PrimaryButton
          title={t('fdDispatchBtn')}
          icon={Send}
          size="lg"
          fullWidth
          disabled={!verified}
          onPress={() => navigation.navigate('TripRequirements')}
          testID="dispatch-car"
        />
        <PrimaryButton
          title={t('fdBroadcastBtn')}
          icon={Radio}
          variant="outline"
          fullWidth
          disabled={!verified}
          onPress={() => setBroadcastOpen(true)}
          style={styles.broadcastBtn}
          testID="broadcast-need"
        />

        <SectionHeader title={t('fdLiveTitle', { count: activeCars.length })} style={styles.section} />
        {activeCars.length === 0 ? (
          <AppCard variant="outlined" padding="lg" style={styles.empty}>
            <IconBadge icon={Car} tone="neutral" size="lg" />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('fdEmpty')}</Text>
          </AppCard>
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

        {broadcasts.length > 0 ? <SectionHeader title={t('fbOpenTitle')} style={styles.section} /> : null}
        {broadcasts.map((b) => (
          <AppCard key={b.id} variant="elevated" padding="md" style={styles.card}>
            <BroadcastSummary broadcast={b} />
            <Text style={[styles.interested, { color: colors.textPrimary }]}>
              {t('fbInterestedCount', { count: b.interestedDriverIds.length })}
            </Text>
            {b.interestedDriverIds.map((id) => {
              const driver = drivers[id];
              if (!driver) return null;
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
          </AppCard>
        ))}
      </ScrollView>
      <FleetBroadcastModal visible={broadcastOpen} company={company} onClose={() => setBroadcastOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  hero: { padding: theme.spacing.md + 4, marginBottom: theme.spacing.md },
  company: { ...theme.typography.title },
  heroStats: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  heroStat: { flex: 1, borderWidth: 1, borderRadius: theme.radii.md, padding: theme.spacing.sm + 4 },
  heroValue: { ...theme.typography.title, ...theme.tabularNums },
  gap: { marginBottom: theme.spacing.md },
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
  broadcastBtn: { marginTop: theme.spacing.sm },
  section: { marginTop: theme.spacing.lg },
  card: { marginBottom: theme.spacing.sm },
  empty: { alignItems: 'center', gap: theme.spacing.md },
  emptyText: { ...theme.typography.bodyMd, textAlign: 'center' },
  interested: { ...theme.typography.label, marginTop: theme.spacing.md },
  driver: { gap: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.md, marginTop: theme.spacing.sm },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  driverName: { ...theme.typography.label },
  dispatched: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
});
