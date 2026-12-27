import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { BadgeCheck, CarFront, HeartHandshake, ShieldCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { useLanguage } from '../../context/LanguageContext';
import { AccountTrustCard } from '../../components/AccountTrustCard';
import { BookingDefaultsCard } from '../../components/BookingDefaultsCard';
import { EmergencyContactCard } from '../../components/EmergencyContactCard';
import { MyGarageSection } from '../../components/MyGarageSection';
import { ProfileActionList } from '../../components/ProfileActions';
import { ScreenHero } from '../../components/ScreenHero';
import { SectionHeader } from '../../components/SectionHeader';
import { LoadState, SettingsPage, useLoaded } from '../../components/SettingsPage';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { CustomerService } from '../../services/customerService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { UserPrivateService } from '../../services/userPrivateService';
import { CustomerProfile, CustomerReputationSummary, PrivateGarage } from '../../types';
import { MAX_TRUSTED_CONTACTS, loadTrustedContacts } from '../../utils/safetyShareUtils';

const loadGarage = (uid: string): Promise<PrivateGarage | null> => UserPrivateService.getPrivateGarage(uid);

/** Saved cars and the default pickup area. */
export const CustomerGarage = () => {
  const { t } = useLanguage();
  const { uid, data: garage, setData, failed, reload } = useLoaded(loadGarage);
  return (
    <SettingsPage>
      {garage && uid ? (
        <>
          <ScreenHero icon={CarFront} title={t('s1GarageHeroTitle')} subtitle={t('s1GarageHeroSub')} />
          <MyGarageSection
            uid={uid}
            cars={garage.savedCars}
            onChange={savedCars => setData(prev => (prev ? { ...prev, savedCars } : prev))}
          />
          <SectionHeader title={t('dpSectionTitle')} style={styles.section} />
          <BookingDefaultsCard
            uid={uid}
            defaultPickupArea={garage.defaultPickupArea}
            onSaved={defaultPickupArea => setData(prev => (prev ? { ...prev, defaultPickupArea } : prev))}
          />
        </>
      ) : (
        <LoadState failed={failed} onRetry={reload} />
      )}
    </SettingsPage>
  );
};

const loadTrust = async (
  uid: string,
): Promise<{ profile: CustomerProfile; reputation: CustomerReputationSummary | null } | null> => {
  const [profile, reputation] = await Promise.all([
    CustomerService.getCustomerProfile(uid),
    TwoWayReviewService.getCustomerReputationSummary(uid),
  ]);
  return profile ? { profile, reputation } : null;
};

/** The three trust levels, including the optional RC / DL upload. */
export const CustomerVerification = () => {
  const { t } = useLanguage();
  const { data, failed, reload } = useLoaded(loadTrust);
  return (
    <SettingsPage>
      {data ? (
        <>
          <ScreenHero
            icon={BadgeCheck}
            preset="emeraldTrust"
            title={t('s1VerifyHeroTitle')}
            subtitle={t('s1VerifyHeroSub')}
          />
          <AccountTrustCard profile={data.profile} reputation={data.reputation} />
        </>
      ) : (
        <LoadState failed={failed} onRetry={reload} />
      )}
    </SettingsPage>
  );
};

/** Everyone who can be told about a trip: the one-tap emergency contact and the SOS contacts. */
export const CustomerSafety = () => {
  const { t } = useLanguage();
  const [contactsOpen, setContactsOpen] = useState(false);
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

  return (
    <SettingsPage>
      <ScreenHero
        icon={HeartHandshake}
        preset="emeraldTrust"
        title={t('s1SafetyHeroTitle')}
        subtitle={t('s1SafetyHeroSub')}
      />
      <EmergencyContactCard />
      <View style={styles.section}>
        <ProfileActionList
          actions={[
            {
              key: 'contacts',
              icon: ShieldCheck,
              label: t('safety_trustedContactsTitle'),
              onPress: () => setContactsOpen(true),
              badge: `${contactCount}/${MAX_TRUSTED_CONTACTS}`,
              badgeActive: contactCount > 0,
              testID: 'safety-trusted-contacts-row',
            },
          ]}
        />
      </View>
      <TrustedContactsModal
        visible={contactsOpen}
        onClose={() => setContactsOpen(false)}
        onContactsChange={list => setContactCount(list.length)}
      />
    </SettingsPage>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: theme.spacing.lg },
});
