import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import {
  Award,
  BadgeCheck,
  CalendarDays,
  Car,
  FileBarChart,
  IndianRupee,
  LogOut,
  MapPin,
  Palette,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AppText as Text } from '../../components/AppText';
import { Avatar } from '../../components/Avatar';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { OutstationClearedBadge } from '../../components/OutstationClearedBadge';
import { ProfileActionList } from '../../components/ProfileActions';
import { ProfileIdentityHeader } from '../../components/ProfileIdentityHeader';
import { TierPill } from '../../components/ReputationCard';
import { LoadState } from '../../components/SettingsPage';
import { SectionHeader } from '../../components/SectionHeader';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAppearanceSummary } from '../../hooks/useAppearanceSummary';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { AuthService } from '../../services/authService';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { OutstationGateService } from '../../services/outstationGateService';
import { DriverSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { getVisibleDriverBadgeIds } from '../../utils/driverSkillBadgesUtils';
import { formatCurrency } from '../../utils/pricingUtils';
import { getAdminMinRates, inspectDriverRateCard } from '../../utils/rateCardUtils';
import { buildReputationInput, computeReputation } from '../../utils/reputationEngine';
import { MAX_TRUSTED_CONTACTS, loadTrustedContacts } from '../../utils/safetyShareUtils';
import { isDriverVerifiedForPayouts, isValidIndianUpiId } from '../../utils/upiUtils';
import { driverVerificationLabelKey } from '../../utils/verificationRules';

type DriverLiveMetrics = Awaited<ReturnType<typeof BookingService.getDriverLiveMetrics>>;

/** Profile hub: who I am, then one row per setting with its current value. */
export const DriverProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [outstationCleared, setOutstationCleared] = useState(false);
  /** Null until read, so an offline visit shows a dash instead of zero trips. */
  const [metrics, setMetrics] = useState<DriverLiveMetrics | null>(null);
  const [contactCount, setContactCount] = useState<number>();
  const [contactsOpen, setContactsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const rateCard = useLiveRateCard();
  const appearanceSummary = useAppearanceSummary();

  useEffect(() => {
    const load = async () => {
      const uid = getAuth().currentUser?.uid;
      if (!uid) return;
      setFailed(false);
      loadTrustedContacts(uid)
        .then((list) => setContactCount(list.length))
        .catch((e) => console.warn('Trusted contacts not loaded:', e));
      try {
        const [driver, liveMetrics] = await Promise.all([
          DriverService.getDriverById(uid),
          BookingService.getDriverLiveMetrics(uid, { throwOnError: true }).catch(() => null),
        ]);
        if (liveMetrics) setMetrics(liveMetrics);
        if (!driver) {
          setFailed(true);
          return;
        }
        setProfile(driver);
        OutstationGateService.getFromBookings(driver)
          .then((gate) => setOutstationCleared(gate.unlocked))
          .catch((e) => console.warn('Outstation status not loaded:', e));
      } catch (e) {
        console.warn('Driver profile not loaded:', e);
        setFailed(true);
      }
    };
    load();
    return navigation.addListener('focus', load);
  }, [navigation, loadAttempt]);

  const handleLogout = () => {
    appAlert(
      t('logout'),
      t('confirmLogout'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('logout'), style: 'destructive', onPress: () => AuthService.logout() },
      ],
      { variant: 'danger' },
    );
  };

  if (!profile) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={() => setLoadAttempt((n) => n + 1)} />
        ) : (
          <>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  const isVerified = profile.verificationStatus === 'verified';
  const VerifiedIcon = isVerified ? ShieldCheck : ShieldAlert;
  const verifiedFg = isVerified ? colors.successSoftText : colors.warningSoftText;
  const area = profile.baseLocation?.area || profile.serviceArea;
  const hasGps = Boolean(profile.baseLocation?.lat && profile.baseLocation?.lng);
  const reputation = metrics ? computeReputation(buildReputationInput(profile, metrics)) : null;
  const rates = inspectDriverRateCard(profile, getAdminMinRates(rateCard)).effective;
  const activeSkills = getVisibleDriverBadgeIds(profile.skillProfile).length;
  const ratingLabel = getRatingLabel(profile, t('ratingNewLabel'));
  const reviewCount = profile.reviewCount || 0;
  const canSetUpi = isDriverVerifiedForPayouts(profile);
  const hasUpi = canSetUpi && isValidIndianUpiId(profile.upiId || '');

  const go = (route: string) => () => navigation.navigate(route);
  const goEdit = () => navigation.navigate('EditDriverProfile', { profile });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProfileIdentityHeader
          avatar={<Avatar name={profile.name} initials={profile.initials} photoUrl={profile.photoUrl} size={64} />}
          name={profile.name}
          meta={
            area
              ? [{ icon: MapPin, text: `${t('operatingBasePrefix')} ${area}${hasGps ? ` ${t('gpsActiveParen')}` : ''}` }]
              : []
          }
          stats={[
            { value: metrics ? String(metrics.completedTrips) : '–', label: t('tripsCompleted') },
            { value: metrics ? String(metrics.activeTrips) : '–', label: t('activeTrips') },
            { value: `${profile.experienceYears} ${t('yearsShort')}`, label: t('yearsOfExp') },
          ]}
          onEdit={goEdit}
          editLabel={t('editProfile')}
        >
          <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
            <Star size={12} color={colors.accentSoftText} fill={colors.accentSoftText} />
            <Text style={[styles.pillText, { color: colors.accentSoftText }]}>{ratingLabel}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: isVerified ? colors.successSoft : colors.warningSoft }]}>
            <VerifiedIcon size={12} color={verifiedFg} strokeWidth={2.5} />
            <Text style={[styles.pillText, { color: verifiedFg }]}>
              {t(driverVerificationLabelKey(profile.verificationStatus))}
            </Text>
          </View>
          {outstationCleared ? <OutstationClearedBadge /> : null}
          {reputation ? <TierPill tier={reputation.tier} /> : null}
        </ProfileIdentityHeader>

        <SectionHeader title={t('dpWork')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'rates',
              icon: IndianRupee,
              label: t('driverRateCardTitle'),
              sub: t('dpRatesSub', { local: formatCurrency(rates.local), outstation: formatCurrency(rates.outstation) }),
              onPress: go('DriverRates'),
              testID: 'driver-row-rates',
            },
            {
              key: 'earnings',
              icon: FileBarChart,
              tone: 'success',
              label: t('monthlyEarningsReport'),
              onPress: go('MonthlyEarningsReport'),
              testID: 'driver-row-earnings',
            },
            {
              key: 'skills',
              icon: Car,
              label: t('dpSkills'),
              onPress: go('DriverSkills'),
              badge: activeSkills > 0 ? t('dpActiveCount', { count: activeSkills }) : t('phAdd'),
              badgeActive: activeSkills > 0,
              testID: 'driver-row-skills',
            },
            {
              key: 'calendar',
              icon: CalendarDays,
              label: t('dhOpenCalendar'),
              onPress: go('AvailabilityManager'),
              testID: 'driver-row-calendar',
            },
          ]}
        />

        <SectionHeader title={t('dpReputation')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'reviews',
              icon: Star,
              tone: 'accent',
              label: t('titleCustomerReviews'),
              onPress: go('DriverReviews'),
              badge: reviewCount > 0 ? t('dpReviewsBadge', { rating: ratingLabel, count: reviewCount }) : ratingLabel,
              badgeActive: reviewCount > 0,
              testID: 'driver-row-reviews',
            },
            {
              key: 'xp',
              icon: Award,
              tone: 'warning',
              label: t('titleReputationXP'),
              onPress: go('ReputationXP'),
              badge: reputation ? t('d6b_scoreOutOf', { score: reputation.score }) : undefined,
              testID: 'driver-row-reputation',
            },
          ]}
        />

        <SectionHeader title={t('dpAccount')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'verify',
              icon: BadgeCheck,
              tone: 'success',
              label: t('dpVerification'),
              onPress: go('VerificationUI'),
              badge: t(driverVerificationLabelKey(profile.verificationStatus)),
              badgeActive: isVerified,
              testID: 'driver-row-verification',
            },
            {
              key: 'upi',
              icon: Wallet,
              tone: 'success',
              label: t('dpUpi'),
              onPress: canSetUpi ? goEdit : go('VerificationUI'),
              badge: hasUpi ? t('dpUpiReady') : canSetUpi ? t('phAdd') : t('dpUpiLocked'),
              badgeActive: hasUpi,
              testID: 'driver-row-upi',
            },
            {
              key: 'contacts',
              icon: PhoneCall,
              tone: 'danger',
              label: t('safety_trustedContactsTitle'),
              onPress: () => setContactsOpen(true),
              badge: contactCount === undefined ? undefined : `${contactCount}/${MAX_TRUSTED_CONTACTS}`,
              badgeActive: Boolean(contactCount),
              testID: 'driver-row-contacts',
            },
            {
              key: 'appearance',
              icon: Palette,
              label: t('phAppearance'),
              sub: appearanceSummary,
              onPress: go('DriverAppearance'),
              testID: 'driver-row-appearance',
            },
            {
              key: 'terms',
              icon: Scale,
              tone: 'info',
              label: t('profileTermsRowTitle'),
              onPress: () => setTermsOpen(true),
              testID: 'driver-row-terms',
            },
            {
              key: 'logout',
              icon: LogOut,
              tone: 'danger',
              label: t('logout'),
              onPress: handleLogout,
              testID: 'driver-row-logout',
            },
          ]}
        />
      </ScrollView>

      <LegalTermsModal visible={termsOpen} onClose={() => setTermsOpen(false)} />
      <TrustedContactsModal
        visible={contactsOpen}
        onClose={() => setContactsOpen(false)}
        onContactsChange={(list) => setContactCount(list.length)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  loadingText: { ...theme.typography.bodyMd },
  section: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  pillText: { ...theme.typography.micro, ...theme.tabularNums },
});
