import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import { ShieldCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AccountTrustCard } from '../../components/AccountTrustCard';
import { AppearanceCustomizationCard } from '../../components/AppearanceCustomizationCard';
import { AppText as Text } from '../../components/AppText';
import { BookingDefaultsCard } from '../../components/BookingDefaultsCard';
import { EmergencyContactCard } from '../../components/EmergencyContactCard';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { MyGarageSection } from '../../components/MyGarageSection';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProfileActionList } from '../../components/ProfileActions';
import { SectionHeader } from '../../components/SectionHeader';
import { TrustedContactsModal } from '../../components/TrustedContactsModal';
import { CustomerService } from '../../services/customerService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { UserPrivateService } from '../../services/userPrivateService';
import { CustomerProfile, CustomerReputationSummary, PrivateGarage } from '../../types';
import { MAX_TRUSTED_CONTACTS, loadTrustedContacts } from '../../utils/safetyShareUtils';

/** Scrolling body shared by the screens opened from the Profile hub. */
const SettingsPage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingContainer style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
      >
        {children}
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

/** Loads once per visit. Data that failed to load is never editable, so a save cannot overwrite it. */
function useLoaded<T>(load: (uid: string) => Promise<T | null>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const uid = getAuth().currentUser?.uid;

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      const result = uid ? await load(uid) : null;
      setData(result);
      setFailed(!result);
    } catch (e) {
      console.warn('Settings not loaded:', e);
      setFailed(true);
    }
    // `load` is a module-level function, so only the account can change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { uid, data, setData, failed, reload };
}

const LoadState: React.FC<{ failed: boolean; onRetry: () => void }> = ({ failed, onRetry }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  if (!failed) return <ActivityIndicator color={colors.primary} style={styles.state} />;
  return (
    <View style={styles.state}>
      <Text style={[styles.stateText, { color: colors.textSecondary }]}>{t('phLoadFailed')}</Text>
      <PrimaryButton title={t('uxRetry')} variant="outline" size="sm" onPress={onRetry} />
    </View>
  );
};

const loadGarage = (uid: string): Promise<PrivateGarage | null> => UserPrivateService.getPrivateGarage(uid);

/** Saved cars and the default pickup area. */
export const CustomerGarage = () => {
  const { t } = useLanguage();
  const { uid, data: garage, setData, failed, reload } = useLoaded(loadGarage);
  return (
    <SettingsPage>
      {garage && uid ? (
        <>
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
  const { data, failed, reload } = useLoaded(loadTrust);
  return (
    <SettingsPage>
      {data ? (
        <AccountTrustCard profile={data.profile} reputation={data.reputation} />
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

/** Theme, language, font, text size and trip alerts. */
export const CustomerAppearance = () => (
  <SettingsPage>
    <AppearanceCustomizationCard>
      <NotificationPermissionRow />
    </AppearanceCustomizationCard>
  </SettingsPage>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: theme.spacing.md },
  section: { marginTop: theme.spacing.lg },
  state: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xxl },
  stateText: { ...theme.typography.bodyMd, textAlign: 'center' },
});
