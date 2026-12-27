import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import {
  UserRound,
  ShieldCheck,
  ShieldAlert,
  Award,
  Star,
  FileBarChart,
  MapPin,
  LogOut,
  PhoneCall,
  Scale,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
import { AuthService } from '../../services/authService';
import { ReviewService } from '../../services/reviewService';
import { DriverSummary, Review } from '../../types';
import { DriverReviewCard } from '../../components/DriverReviewCard';
import { SectionHeader } from '../../components/SectionHeader';
import { AppCard } from '../../components/AppCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppearanceCustomizationCard } from '../../components/AppearanceCustomizationCard';
import { Avatar } from '../../components/Avatar';
import { ProfileActionList, ProfileQuickTiles } from '../../components/ProfileActions';
import { ProfileIdentityHeader } from '../../components/ProfileIdentityHeader';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { loadTrustedContacts, MAX_TRUSTED_CONTACTS } from '../../utils/safetyShareUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { ReputationCard, TierPill } from '../../components/ReputationCard';
import { UpiPayoutCard } from '../../components/UpiPayoutCard';
import { DriverRateCardEditor } from '../../components/DriverRateCardEditor';
import { DriverSkillsEditor } from '../../components/DriverSkillsEditor';
import { OutstationClearedBadge } from '../../components/OutstationClearedBadge';
import { OutstationGateService } from '../../services/outstationGateService';
import { buildReputationInput, computeReputation } from '../../utils/reputationEngine';

const TAB_BAR_CLEARANCE = 96;
const REVIEW_PREVIEW_COUNT = 3;

export const DriverProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [outstationCleared, setOutstationCleared] = useState(false);
  const [metrics, setMetrics] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    completionRate: 100,
    cancelledByDriver: 0,
    recentCompletedLast30Days: 0,
  });
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [contactsOpen, setContactsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [contactCount, setContactCount] = useState(0);

  useEffect(() => {
    let active = true;
    loadTrustedContacts(getAuth().currentUser?.uid)
      .then(list => {
        if (active) setContactCount(list.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    appAlert(
      t('logout'),
      t('confirmLogout'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('logout'),
          style: 'destructive',
          onPress: async () => {
            await AuthService.logout();
          },
        },
      ], { variant: 'danger' },
    );
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        const [activeProfile, liveMetrics, receivedReviews] = await Promise.all([
          DriverService.getDriverById(uid),
          BookingService.getDriverLiveMetrics(uid),
          ReviewService.getDriverReviews(uid),
        ]);
        if (activeProfile) setProfile(activeProfile);
        if (liveMetrics) setMetrics(liveMetrics);
        setReviews(receivedReviews);
        if (activeProfile) {
          OutstationGateService.getFromBookings(activeProfile)
            .then((gate) => setOutstationCleared(gate.unlocked))
            .catch((e) => console.warn('Outstation status not loaded:', e));
        }
      }
    });
    return unsub;
  }, [navigation]);

  if (!profile) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const isVerified = profile.verificationStatus === 'verified';
  const VerifiedIcon = isVerified ? ShieldCheck : ShieldAlert;
  const verifiedFg = isVerified ? colors.successSoftText : colors.warningSoftText;
  const area = profile.baseLocation?.area || profile.serviceArea;
  const hasGps = !!(profile.baseLocation?.lat && profile.baseLocation?.lng);
  const goEdit = () => navigation.navigate('EditDriverProfile', { profile });

  const stats = [
    { value: String(metrics.completedTrips), label: t('tripsCompleted') },
    { value: String(metrics.activeTrips), label: t('activeTrips') },
    { value: `${profile.experienceYears} ${t('yearsShort')}`, label: t('yearsOfExp') },
  ];

  const goEarnings = () => navigation.navigate('MonthlyEarningsReport');
  const goVerify = () => navigation.navigate('VerificationUI');
  const goReviews = () => navigation.navigate('DriverReviews');
  const goReputation = () => navigation.navigate('ReputationXP');
  const reputation = computeReputation(buildReputationInput(profile, metrics));

  return (
    <KeyboardAvoidingContainer style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + theme.spacing.md, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
        ]}
        keyboardShouldPersistTaps="handled"
      >
      <ProfileIdentityHeader
        avatar={<Avatar name={profile.name} initials={profile.initials} photoUrl={profile.photoUrl} size={72} />}
        name={profile.name}
        meta={
          area
            ? [{ icon: MapPin, text: `${t('operatingBasePrefix')} ${area}${hasGps ? ` ${t('gpsActiveParen')}` : ''}` }]
            : []
        }
        stats={stats}
        onEdit={goEdit}
        editLabel={t('editProfile')}
      >
        <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
          <Star size={12} color={colors.accentSoftText} fill={colors.accentSoftText} />
          <Text style={[styles.pillText, { color: colors.accentSoftText }]}>
            {getRatingLabel(profile, t('ratingNewLabel'))}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: isVerified ? colors.successSoft : colors.warningSoft }]}>
          <VerifiedIcon size={12} color={verifiedFg} strokeWidth={2.5} />
          <Text style={[styles.pillText, { color: verifiedFg }]}>
            {isVerified ? t('verified') : t('pendingVerification')}
          </Text>
        </View>
        {outstationCleared ? <OutstationClearedBadge /> : null}
        <TierPill tier={reputation.tier} />
      </ProfileIdentityHeader>

      <ProfileQuickTiles
        actions={[
          { key: 'earnings', icon: FileBarChart, tone: 'success', label: t('monthlyEarningsReport'), onPress: goEarnings },
          { key: 'reviews', icon: Star, tone: 'accent', label: t('titleCustomerReviews'), onPress: goReviews },
          { key: 'xp', icon: Award, tone: 'warning', label: t('titleReputationXP'), onPress: goReputation },
          { key: 'verify', icon: ShieldCheck, tone: 'primary', label: t('titleVerificationHub'), onPress: goVerify },
        ]}
      />

      {/* EARNINGS & PRICING */}
      <SectionHeader title={t('profEarningsPricing')} style={styles.section} />
      <DriverRateCardEditor driver={profile} onSaved={(updated) => setProfile(updated)} />
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('upiPayoutSection')}</Text>
      <UpiPayoutCard driver={profile} onVerify={goVerify} onEdit={goEdit} />

      {/* REPUTATION & SKILLS */}
      <SectionHeader title={t('profReputationSkills')} style={styles.section} />
      <ReputationCard reputation={reputation} />
      <DriverSkillsEditor
        driverId={profile.id}
        initialProfile={profile.skillProfile}
        endorsedBadges={profile.endorsedBadges || []}
        nonSmokerAdminClearedAt={profile.nonSmokerAdminClearedAt}
        onSaved={(skillProfile) => setProfile((prev) => (prev ? { ...prev, skillProfile } : prev))}
      />

      {/* RECEIVED REVIEWS (revealed only, newest first) */}
      <SectionHeader
        title={`${t('customerReviews')} (${reviews.length})`}
        actionLabel={reviews.length > REVIEW_PREVIEW_COUNT ? t('viewAllReviewsAction') : undefined}
        onAction={goReviews}
        style={styles.section}
      />
      {reviews.length > 0 ? (
        reviews.slice(0, REVIEW_PREVIEW_COUNT).map((r) => <DriverReviewCard key={r.id} review={r} />)
      ) : (
        <AppCard variant="outlined" padding="md">
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noReviewsYet')}</Text>
        </AppCard>
      )}

      {/* APP PREFERENCES */}
      <SectionHeader title={t('profPreferences')} style={styles.section} />
      <AppearanceCustomizationCard>
        <NotificationPermissionRow />
      </AppearanceCustomizationCard>

      {/* ACCOUNT */}
      <SectionHeader title={t('c5b_account')} style={styles.section} />
      <ProfileActionList
        actions={[
          { key: 'edit', icon: UserRound, label: t('editProfile'), onPress: goEdit },
          { key: 'verify', icon: ShieldCheck, tone: 'success', label: t('titleVerificationHub'), onPress: goVerify },
          {
            key: 'trustedContacts',
            icon: PhoneCall,
            label: t('safety_trustedContactsTitle'),
            onPress: () => setContactsOpen(true),
            badge: `${contactCount}/${MAX_TRUSTED_CONTACTS}`,
            badgeActive: contactCount > 0,
          },
          {
            key: 'terms',
            icon: Scale,
            tone: 'info',
            label: t('profileTermsRowTitle'),
            sub: t('profileTermsRowSub'),
            onPress: () => setTermsOpen(true),
          },
        ]}
      />

      <PrimaryButton
        title={t('logout')}
        onPress={handleLogout}
        variant="danger"
        icon={LogOut}
        fullWidth
        style={styles.logoutBtn}
      />

      <LegalTermsModal visible={termsOpen} onClose={() => setTermsOpen(false)} />

      <TrustedContactsModal
        visible={contactsOpen}
        onClose={() => setContactsOpen(false)}
        onContactsChange={list => setContactCount(list.length)}
      />
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  loadingText: { ...theme.typography.bodyMd },
  section: { marginTop: theme.spacing.lg },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  pillText: { ...theme.typography.micro, ...theme.tabularNums },
  emptyText: { ...theme.typography.small },
  groupLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  logoutBtn: { marginTop: theme.spacing.xl },
});
