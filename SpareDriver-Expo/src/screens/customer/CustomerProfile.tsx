import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { BadgeCheck, Car, LogOut, Palette, PhoneCall, Scale, Star, Users } from 'lucide-react-native';
import { theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { FONT_LABELS } from '../../components/AppearanceCustomizationCard';
import { AppText as Text } from '../../components/AppText';
import { Avatar } from '../../components/Avatar';
import { CustomerTrustBadges } from '../../components/CustomerTrustBadges';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { ProfileActionList } from '../../components/ProfileActions';
import { ProfileIdentityHeader } from '../../components/ProfileIdentityHeader';
import { SectionHeader } from '../../components/SectionHeader';
import { AuthService } from '../../services/authService';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { UserPrivateService } from '../../services/userPrivateService';
import { CustomerProfile as CustomerProfileType, CustomerReputationSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { CustomerTripStats } from '../../utils/bookingLifecycleUtils';
import { evaluateCustomerTrustTiers } from '../../utils/customerTrustUtils';
import { loadTrustedContacts } from '../../utils/safetyShareUtils';

const THEME_LABELS = { light: 'themeLight', dark: 'themeDark', system: 'themeSystem' } as const;

/** Values shown on the menu rows. Undefined until loaded, so no row claims something is missing too early. */
interface HubStatus {
  cars?: number;
  hasEmergencyContact?: boolean;
  trustedDrivers?: number;
}

/** Profile hub: who you are, then one row per setting. Each row opens its own screen. */
export const CustomerProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<CustomerProfileType | null>(null);
  const [tripStats, setTripStats] = useState<CustomerTripStats | null>(null);
  const [myRating, setMyRating] = useState<CustomerReputationSummary | null>(null);
  const [status, setStatus] = useState<HubStatus>({});
  const [termsOpen, setTermsOpen] = useState(false);
  const { t, language } = useLanguage();
  const { colors, themeMode, fontPreset } = useAppTheme();

  useEffect(() => {
    const load = async () => {
      const uid = getAuth().currentUser?.uid;
      if (!uid) return;
      const patch = (next: HubStatus) => setStatus(prev => ({ ...prev, ...next }));
      UserPrivateService.getPrivateGarage(uid)
        .then(garage => patch({ cars: garage.savedCars.length }))
        .catch(e => console.warn('Garage not loaded:', e));
      Promise.all([UserPrivateService.getEmergencyContact(uid), loadTrustedContacts(uid)])
        .then(([contact, sosContacts]) => patch({ hasEmergencyContact: Boolean(contact) || sosContacts.length > 0 }))
        .catch(e => console.warn('Emergency contacts not loaded:', e));
      PreferredDriversService.getPreferredDriverIds(uid).then(ids => patch({ trustedDrivers: ids.length }));

      const [data, rep, trips] = await Promise.all([
        CustomerService.getCustomerProfile(uid),
        TwoWayReviewService.getCustomerReputationSummary(uid),
        BookingService.getCustomerTripStats(uid),
      ]);
      if (data) setProfile(data);
      setMyRating(rep);
      if (trips) setTripStats(trips);
    };
    load();
    return navigation.addListener('focus', load);
  }, [navigation]);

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

  const ownRating =
    myRating && myRating.averageRating !== null && myRating.averageRating !== undefined && myRating.ratedTripsCount > 0
      ? `${myRating.averageRating.toFixed(1)} · ${t('custOwnRatingTrips', { count: myRating.ratedTripsCount })}`
      : null;

  const { highestLevel } = evaluateCustomerTrustTiers({
    phoneVerified: profile?.phoneVerified,
    customerOwnerVerified: profile?.customerOwnerVerified,
    completedTripsCount: myRating?.provenTripsCount,
    averageRating: myRating?.averageRating,
  });

  const { cars, hasEmergencyContact, trustedDrivers } = status;
  const carsBadge =
    cars === undefined
      ? undefined
      : cars === 0
      ? t('phAdd')
      : cars === 1
      ? t('phGarageOne')
      : t('phGarageCount', { count: cars });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProfileIdentityHeader
          avatar={<Avatar name={profile?.name} size={56} />}
          name={profile?.name || t('loading')}
          subtitle={profile?.phone || profile?.email || undefined}
          stats={[
            { value: String(tripStats?.total ?? '–'), label: t('totalLabel') },
            { value: String(tripStats?.completed ?? '–'), label: t('completedLabel') },
            { value: String(tripStats?.cancelled ?? '–'), label: t('cancelledLabel') },
          ]}
          onEdit={profile ? () => navigation.navigate('EditCustomerProfile', { profile }) : undefined}
          editLabel={t('editProfile')}
        >
          {/* The customer's own overall average only, never individual driver reviews, tags or notes. */}
          <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
            <Star size={12} color={colors.accentSoftText} fill={ownRating ? colors.accentSoftText : 'transparent'} />
            <Text style={[styles.pillText, { color: colors.accentSoftText }]}>{ownRating ?? t('newCustomerLabel')}</Text>
          </View>
          <CustomerTrustBadges customer={profile} reputation={myRating} />
        </ProfileIdentityHeader>

        <SectionHeader title={t('phBookingGroup')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'garage',
              icon: Car,
              label: t('garageTitle'),
              onPress: () => navigation.navigate('CustomerGarage'),
              badge: carsBadge,
              badgeActive: Boolean(cars),
              testID: 'profile-row-garage',
            },
            {
              key: 'drivers',
              icon: Users,
              label: t('prefStripTitle'),
              onPress: () => navigation.navigate('MyDrivers'),
              badge: trustedDrivers ? t('phSavedCount', { count: trustedDrivers }) : undefined,
              badgeActive: true,
              testID: 'profile-row-drivers',
            },
          ]}
        />

        <SectionHeader title={t('phSafetyGroup')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'safety',
              icon: PhoneCall,
              tone: 'danger',
              label: t('phSafetyRow'),
              onPress: () => navigation.navigate('CustomerSafety'),
              badge: hasEmergencyContact === undefined ? undefined : t(hasEmergencyContact ? 'phSaved' : 'phAdd'),
              badgeActive: hasEmergencyContact,
              testID: 'profile-row-safety',
            },
            {
              key: 'verification',
              icon: BadgeCheck,
              tone: 'success',
              label: t('phVerification'),
              onPress: () => navigation.navigate('CustomerVerification'),
              badge: profile ? t('ctLevel', { level: highestLevel }) : undefined,
              badgeActive: highestLevel > 1,
              testID: 'profile-row-verification',
            },
          ]}
        />

        <SectionHeader title={t('phAppGroup')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'appearance',
              icon: Palette,
              label: t('phAppearance'),
              sub: [t(THEME_LABELS[themeMode]), language.toUpperCase(), t(FONT_LABELS[fontPreset])].join(' · '),
              onPress: () => navigation.navigate('CustomerAppearance'),
              testID: 'profile-row-appearance',
            },
            {
              key: 'terms',
              icon: Scale,
              tone: 'info',
              label: t('profileTermsRowTitle'),
              onPress: () => setTermsOpen(true),
              testID: 'customer-profile-terms-row',
            },
            {
              key: 'logout',
              icon: LogOut,
              tone: 'danger',
              label: t('logout'),
              onPress: handleLogout,
              testID: 'profile-row-logout',
            },
          ]}
        />
      </ScrollView>

      <LegalTermsModal visible={termsOpen} onClose={() => setTermsOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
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
