import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ActivityIndicator } from 'react-native';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import {
  Pencil,
  UserRound,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Award,
  Star,
  FileBarChart,
  MapPin,
  LogOut,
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
import { IconBadge, IconBadgeTone } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LanguageSelector } from '../../components/LanguageSelector';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { ThemeSelector } from '../../components/ThemeSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { loadTrustedContacts, MAX_TRUSTED_CONTACTS } from '../../utils/safetyShareUtils';
import { ReputationCard } from '../../components/ReputationCard';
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
  const area = profile.baseLocation?.area || profile.serviceArea;
  const hasGps = !!(profile.baseLocation?.lat && profile.baseLocation?.lng);
  const goEdit = () => navigation.navigate('EditDriverProfile', { profile });

  const stats = [
    { value: String(metrics.completedTrips), label: t('tripsCompleted') },
    { value: String(metrics.activeTrips), label: t('activeTrips') },
    { value: `${profile.experienceYears} ${t('yearsShort')}`, label: t('yearsOfExp') },
  ];

  const rows: {
    key: string;
    icon: any;
    tone: IconBadgeTone;
    label: string;
    onPress: () => void;
    badge?: string;
    badgeActive?: boolean;
  }[] = [
    { key: 'edit', icon: UserRound, tone: 'primary', label: t('editProfile'), onPress: goEdit },
    {
      key: 'trustedContacts',
      icon: ShieldCheck,
      tone: 'primary',
      label: t('safety_trustedContactsTitle'),
      onPress: () => setContactsOpen(true),
      badge: contactCount + '/' + MAX_TRUSTED_CONTACTS,
      badgeActive: contactCount > 0,
    },
    {
      key: 'terms',
      icon: Scale,
      tone: 'info',
      label: t('profileTermsRowTitle'),
      onPress: () => setTermsOpen(true),
    },
    {
      key: 'verify',
      icon: ShieldCheck,
      tone: 'success',
      label: t('titleVerificationHub'),
      onPress: () => navigation.navigate('VerificationUI'),
    },
    {
      key: 'xp',
      icon: Award,
      tone: 'warning',
      label: t('titleReputationXP'),
      onPress: () => navigation.navigate('ReputationXP'),
    },
    {
      key: 'reviews',
      icon: Star,
      tone: 'accent',
      label: t('titleCustomerReviews'),
      onPress: () => navigation.navigate('DriverReviews'),
    },
    {
      key: 'earnings',
      icon: FileBarChart,
      tone: 'info',
      label: t('monthlyEarningsReport'),
      onPress: () => navigation.navigate('MonthlyEarningsReport'),
    },
  ];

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
      {/* HERO */}
      <AppCard variant="elevated" padding="lg">
        <View style={styles.heroRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            {profile.photoUrl ? (
              <Image source={{ uri: profile.photoUrl }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.avatarText, { color: colors.primarySoftText }]}>
                {profile.initials || profile.name?.substring(0, 2).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={styles.heroText}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {profile.name}
            </Text>
            <View
              style={[
                styles.pill,
                { backgroundColor: isVerified ? colors.successSoft : colors.warningSoft },
              ]}
            >
              {isVerified ? (
                <ShieldCheck size={12} color={colors.successSoftText} strokeWidth={2.5} />
              ) : (
                <ShieldAlert size={12} color={colors.warningSoftText} strokeWidth={2.5} />
              )}
              <Text
                style={[
                  styles.pillText,
                  { color: isVerified ? colors.successSoftText : colors.warningSoftText },
                ]}
              >
                {isVerified ? t('verified') : t('pendingVerification')}
              </Text>
            </View>
            {outstationCleared ? (
              <View style={styles.clearedBadge}>
                <OutstationClearedBadge />
              </View>
            ) : null}
          </View>
          <Pressable
            onPress={goEdit}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t('editProfile')}
            style={({ pressed }) => [
              styles.editIconBtn,
              { backgroundColor: colors.surfaceSunken, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <Pencil size={18} color={colors.textPrimary} strokeWidth={2.25} />
          </Pressable>
        </View>

        {area ? (
          <View style={styles.metaRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {t('operatingBasePrefix')} {area}
              {hasGps ? ` ${t('gpsActiveParen')}` : ''}
            </Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          {stats.map(s => (
            <View key={s.label} style={[styles.statBox, { backgroundColor: colors.surfaceSunken }]}>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </AppCard>

      {/* REPUTATION & PERFORMANCE */}
      <ReputationCard reputation={computeReputation(buildReputationInput(profile, metrics))} />

      {/* RECEIVED REVIEWS (revealed only, newest first) */}
      <SectionHeader
        title={`${t('customerReviews')} (${reviews.length})`}
        actionLabel={reviews.length > REVIEW_PREVIEW_COUNT ? t('viewAllReviewsAction') : undefined}
        onAction={() => navigation.navigate('DriverReviews')}
        style={styles.reviewsHeader}
      />
      {reviews.length > 0 ? (
        reviews.slice(0, REVIEW_PREVIEW_COUNT).map((r) => <DriverReviewCard key={r.id} review={r} />)
      ) : (
        <AppCard variant="outlined" padding="md">
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>{t('noReviewsYet')}</Text>
        </AppCard>
      )}

      {/* PAYOUT UPI */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('upiPayoutSection')}</Text>
      <UpiPayoutCard
        driver={profile}
        onVerify={() => navigation.navigate('VerificationUI')}
        onEdit={goEdit}
      />

      {/* MY DAILY RATE CARD */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('driverRateCardTitle')}</Text>
      <DriverRateCardEditor
        driver={profile}
        onSaved={(updated) => setProfile(updated)}
      />

      {/* DRIVING SKILLS, ROUTES & ETIQUETTE */}
      <DriverSkillsEditor
        driverId={profile.id}
        initialProfile={profile.skillProfile}
        endorsedBadges={profile.endorsedBadges || []}
        nonSmokerAdminClearedAt={profile.nonSmokerAdminClearedAt}
        onSaved={(skillProfile) => setProfile((prev) => (prev ? { ...prev, skillProfile } : prev))}
      />

      {/* APPEARANCE & LANGUAGE */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('c5b_appearanceLanguage')}</Text>
      <AppCard variant="elevated" padding="md">
        <Text style={[styles.prefLabel, { color: colors.textPrimary }]}>{t('theme')}</Text>
        <ThemeSelector />
        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.langRow}>
          <Text style={[styles.prefLabelInline, { color: colors.textPrimary }]}>{t('language')}</Text>
          <LanguageSelector compact />
        </View>
        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
        <NotificationPermissionRow />
      </AppCard>

      {/* DRIVER TOOLS */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('d6b_driverTools')}</Text>
      <AppCard variant="elevated" padding="none">
        {rows.map((row, i) => (
          <React.Fragment key={row.key}>
            {i > 0 ? <View style={[styles.rowDivider, { backgroundColor: colors.borderSubtle }]} /> : null}
            <Pressable
              onPress={row.onPress}
              accessibilityRole="button"
              accessibilityLabel={row.label}
              style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: colors.surfaceSunken }]}
            >
              <IconBadge icon={row.icon} tone={row.tone} size="sm" />
              <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{row.label}</Text>
              {row.badge ? (
                <View
                  style={[
                    styles.countPill,
                    { backgroundColor: row.badgeActive ? colors.successSoft : colors.surfaceSunken },
                  ]}
                >
                  <Text
                    style={[
                      styles.countPillText,
                      { color: row.badgeActive ? colors.successSoftText : colors.textSecondary },
                    ]}
                  >
                    {row.badge}
                  </Text>
                </View>
              ) : null}
              <ChevronRight size={20} color={colors.textMuted} />
            </Pressable>
          </React.Fragment>
        ))}
      </AppCard>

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
  clearedBadge: { marginTop: theme.spacing.xs },
  container: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  loadingText: { ...theme.typography.bodyMd },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 72, height: 72 },
  avatarText: { ...theme.typography.title },
  heroText: { flex: 1 },
  name: { ...theme.typography.heading },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  pillText: { ...theme.typography.micro },
  editIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  metaText: { ...theme.typography.small, flexShrink: 1 },
  statsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.md,
  },
  statValue: { ...theme.typography.heading, ...theme.tabularNums },
  statLabel: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  groupLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    marginLeft: theme.spacing.xs,
  },
  reviewsHeader: { marginTop: theme.spacing.lg },
  prefLabel: { ...theme.typography.label, marginBottom: theme.spacing.sm },
  prefLabelInline: { ...theme.typography.label, flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.minTouch,
  },
  listRowText: { ...theme.typography.subheading, flex: 1 },
  countPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  countPillText: { ...theme.typography.micro },
  rowDivider: { height: StyleSheet.hairlineWidth, marginLeft: theme.spacing.md },
  logoutBtn: { marginTop: theme.spacing.xl },
});
