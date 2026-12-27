import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRound, ShieldCheck, LogOut, Scale, Star } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { AppearanceCustomizationCard } from '../../components/AppearanceCustomizationCard';
import { Avatar } from '../../components/Avatar';
import { ProfileActionList } from '../../components/ProfileActions';
import { ProfileIdentityHeader } from '../../components/ProfileIdentityHeader';
import { SectionHeader } from '../../components/SectionHeader';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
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
  const ownRating =
    myRating && myRating.averageRating !== null && myRating.averageRating !== undefined && myRating.ratedTripsCount > 0
      ? `${myRating.averageRating.toFixed(1)} · ${t('custOwnRatingTrips', { count: myRating.ratedTripsCount })}`
      : null;

  const goEdit = () => navigation.navigate('EditCustomerProfile', { profile });

  const stats = [
    { value: String(tripStats?.total ?? '–'), label: t('totalLabel') },
    { value: String(tripStats?.completed ?? '–'), label: t('completedLabel') },
    { value: String(tripStats?.cancelled ?? '–'), label: t('cancelledLabel') },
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
      <ProfileIdentityHeader
        avatar={<Avatar name={profile?.name} size={72} />}
        name={name}
        subtitle={phone || email || undefined}
        stats={stats}
        onEdit={goEdit}
        editLabel={t('editProfile')}
      >
        {/* The customer's own overall average only, never individual driver reviews, tags or notes. */}
        <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
          <Star size={12} color={colors.accentSoftText} fill={ownRating ? colors.accentSoftText : 'transparent'} />
          <Text style={[styles.pillText, { color: colors.accentSoftText }]}>{ownRating ?? t('newCustomerLabel')}</Text>
        </View>
        <CustomerTrustBadges customer={profile} reputation={myRating} />
      </ProfileIdentityHeader>

      {profile ? (
        <>
          {/* TRUST BADGES */}
          <SectionHeader title={t('ctSectionTitle')} style={styles.section} />
          <AccountTrustCard profile={profile} reputation={myRating} />

          {garage ? (
            <>
              {/* MY GARAGE */}
              <SectionHeader title={t('garageTitle')} style={styles.section} />
              <MyGarageSection
                uid={profile.id}
                cars={garage.savedCars}
                onChange={savedCars => setGarage(prev => (prev ? { ...prev, savedCars } : prev))}
              />

              {/* BOOKING DEFAULTS */}
              <SectionHeader title={t('dpSectionTitle')} style={styles.section} />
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
      <SectionHeader title={t('ecSectionLabel')} style={styles.section} />
      <EmergencyContactCard />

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
          {
            key: 'contacts',
            icon: ShieldCheck,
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
            testID: 'customer-profile-terms-row',
          },
        ]}
      />
      <AppCard variant="outlined" padding="md" style={styles.reliability}>
        <IconBadge icon={ShieldCheck} tone="success" size="md" />
        <View style={styles.flex}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('reliabilitySummary')}</Text>
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{t('reliabilityGoodStanding')}</Text>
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
  container: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md },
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
  reliability: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginTop: theme.spacing.sm },
  flex: { flex: 1 },
  label: { ...theme.typography.subheading },
  bodyText: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  logoutBtn: { marginTop: theme.spacing.xl },
});
