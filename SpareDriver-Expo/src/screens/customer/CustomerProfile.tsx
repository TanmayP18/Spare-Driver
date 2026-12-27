import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pencil, UserRound, ChevronRight, BarChart3, ShieldCheck, LogOut, Scale, Star } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { ThemeSelector } from '../../components/ThemeSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

import { getAuth } from '@react-native-firebase/auth';
import { CustomerService } from '../../services/customerService';
import { CustomerProfile as CustomerProfileType, CustomerReputationSummary, PrivateGarage } from '../../types';
import { UserPrivateService } from '../../services/userPrivateService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { EmergencyContactCard } from '../../components/EmergencyContactCard';
import { AccountTrustCard } from '../../components/AccountTrustCard';
import { BookingDefaultsCard } from '../../components/BookingDefaultsCard';
import { CustomerTrustBadges } from '../../components/CustomerTrustBadges';
import { MyGarageSection } from '../../components/MyGarageSection';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { loadTrustedContacts, MAX_TRUSTED_CONTACTS } from '../../utils/safetyShareUtils';

import { BookingService } from '../../services/bookingService';
import { CustomerTripStats } from '../../utils/bookingLifecycleUtils';

const TAB_BAR_CLEARANCE = 96;

export const CustomerProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<CustomerProfileType | null>(null);
  const [garage, setGarage] = useState<PrivateGarage | null>(null);
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [contactsOpen, setContactsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [contactCount, setContactCount] = useState(0);
  const [tripStats, setTripStats] = useState<CustomerTripStats | null>(null);
  const [myRating, setMyRating] = useState<CustomerReputationSummary | null>(null);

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

  useEffect(() => {
    const fetchProfile = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        // Shown only once loaded, so an edit can never overwrite cars that failed to load.
        UserPrivateService.getPrivateGarage(uid)
          .then(setGarage)
          .catch(e => console.warn('Garage not loaded:', e));
        const [data, rep, trips] = await Promise.all([
          CustomerService.getCustomerProfile(uid),
          TwoWayReviewService.getCustomerReputationSummary(uid),
          BookingService.getCustomerTripStats(uid),
        ]);
        if (data) setProfile(data);
        setMyRating(rep);
        if (trips) setTripStats(trips);
      }
    };
    const unsub = navigation.addListener('focus', fetchProfile);
    fetchProfile();
    return unsub;
  }, [navigation]);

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
          }
        }
      ],
      { variant: 'danger' }
    );
  };

  const name = profile?.name || t('loading');
  const phone = profile?.phone || '';
  const email = profile?.email || '';
  const initials = profile?.name ? profile.name.substring(0, 2).toUpperCase() : '??';

  const goEdit = () => navigation.navigate('EditCustomerProfile', { profile });

  const stats = [
    { value: tripStats?.total ?? '–', label: t('totalLabel') },
    { value: tripStats?.completed ?? '–', label: t('completedLabel') },
    { value: tripStats?.cancelled ?? '–', label: t('cancelledLabel') },
  ];

  return (
    <KeyboardAvoidingContainer style={[styles.container, { backgroundColor: colors.background }]}>
    <KeyboardAwareScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + theme.spacing.md, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
    >
      {/* HERO */}
      <AppCard variant="elevated" padding="lg">
        <View style={styles.heroRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.avatarText, { color: colors.primarySoftText }]}>{initials}</Text>
          </View>
          <View style={styles.heroText}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>{name}</Text>
            {phone || email ? (
              <Text style={[styles.contact, { color: colors.textSecondary }]} numberOfLines={1}>
                {phone || email}
              </Text>
            ) : null}
            <View style={[styles.rolePill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.rolePillText, { color: colors.accentSoftText }]}>{t('customerLabel')}</Text>
            </View>
            {/* Uber-style own overall average only (never individual driver reviews, caution tags, or notes) */}
            <View style={[styles.rolePill, { backgroundColor: colors.surfaceSunken, flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }]}>
              <Star size={12} color={myRating?.averageRating ? colors.warning : colors.textSecondary} fill={myRating?.averageRating ? colors.warning : 'transparent'} />
              <Text style={[styles.rolePillText, { color: colors.textPrimary }]}>
                {myRating?.averageRating !== null && myRating?.averageRating !== undefined && myRating.ratedTripsCount > 0
                  ? `${myRating.averageRating.toFixed(1)} · ${t('custOwnRatingTrips', { count: myRating.ratedTripsCount })}`
                  : t('newCustomerLabel')}
              </Text>
            </View>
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
        <View style={styles.trustBadges}>
          <CustomerTrustBadges customer={profile} reputation={myRating} />
        </View>
      </AppCard>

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

      {profile ? (
        <>
          {/* TRUST BADGES */}
          <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('ctSectionTitle')}</Text>
          <AccountTrustCard profile={profile} reputation={myRating} />

          {garage ? (
            <>
              {/* MY GARAGE */}
              <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('garageTitle')}</Text>
              <MyGarageSection
                uid={profile.id}
                cars={garage.savedCars}
                onChange={savedCars => setGarage(prev => (prev ? { ...prev, savedCars } : prev))}
              />

              {/* BOOKING DEFAULTS */}
              <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('dpSectionTitle')}</Text>
              <BookingDefaultsCard
                uid={profile.id}
                defaultPickupArea={garage.defaultPickupArea}
                onSaved={defaultPickupArea => setGarage(prev => (prev ? { ...prev, defaultPickupArea } : prev))}
              />
            </>
          ) : null}
        </>
      ) : null}

      {/* SAFETY */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('ecSectionLabel')}</Text>
      <EmergencyContactCard />

      {/* ACCOUNT */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('c5b_account')}</Text>
      <AppCard variant="elevated" padding="none">
        <Pressable
          onPress={goEdit}
          accessibilityRole="button"
          accessibilityLabel={t('editProfile')}
          style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: colors.surfaceSunken }]}
        >
          <IconBadge icon={UserRound} tone="primary" size="sm" />
          <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{t('editProfile')}</Text>
          <ChevronRight size={20} color={colors.textMuted} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.borderSubtle }]} />
        <Pressable
          onPress={() => setContactsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('safety_trustedContactsTitle')}
          style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: colors.surfaceSunken }]}
        >
          <IconBadge icon={ShieldCheck} tone="primary" size="sm" />
          <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{t('safety_trustedContactsTitle')}</Text>
          <View
            style={[
              styles.countPill,
              { backgroundColor: contactCount > 0 ? colors.successSoft : colors.surfaceSunken },
            ]}
          >
            <Text
              style={[
                styles.countPillText,
                { color: contactCount > 0 ? colors.successSoftText : colors.textSecondary },
              ]}
            >
              {contactCount}/{MAX_TRUSTED_CONTACTS}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.textMuted} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.borderSubtle }]} />
        <Pressable
          onPress={() => setTermsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('profileTermsRowTitle')}
          style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: colors.surfaceSunken }]}
          testID="customer-profile-terms-row"
        >
          <IconBadge icon={Scale} tone="info" size="sm" />
          <View style={styles.flex}>
            <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{t('profileTermsRowTitle')}</Text>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{t('profileTermsRowSub')}</Text>
          </View>
          <ChevronRight size={20} color={colors.textMuted} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.listRowStatic}>
          <View style={styles.statsHeader}>
            <IconBadge icon={BarChart3} tone="info" size="sm" />
            <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{t('bookingStatistics')}</Text>
          </View>
          <View style={styles.statsRow}>
            {stats.map((s, i) => (
              <View key={i} style={[styles.statBox, { backgroundColor: colors.surfaceSunken }]}>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.listRow}>
          <IconBadge icon={ShieldCheck} tone="success" size="sm" />
          <View style={styles.flex}>
            <Text style={[styles.listRowText, { color: colors.textPrimary }]}>{t('reliabilitySummary')}</Text>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{t('reliabilityGoodStanding')}</Text>
          </View>
        </View>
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
  trustBadges: { marginTop: theme.spacing.md },
  container: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...theme.typography.title },
  heroText: { flex: 1 },
  name: { ...theme.typography.heading },
  contact: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  rolePillText: { ...theme.typography.micro },
  editIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    marginLeft: theme.spacing.xs,
  },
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
  listRowStatic: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md },
  listRowText: { ...theme.typography.subheading, flex: 1 },
  rowDivider: { height: StyleSheet.hairlineWidth, marginLeft: theme.spacing.md },
  countPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  countPillText: { ...theme.typography.micro },
  statsHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  statsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  statValue: { ...theme.typography.heading },
  statLabel: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  flex: { flex: 1 },
  bodyText: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  logoutBtn: { marginTop: theme.spacing.xl },
});
