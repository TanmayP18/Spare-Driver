import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, UserRound } from 'lucide-react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PhoneChangeOtpCard } from '../../components/PhoneChangeOtpCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { ScreenHero } from '../../components/ScreenHero';
import { CustomerService } from '../../services/customerService';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { hasNameLetter } from '../../utils/formatters';
import { isPhoneOtpVerified, normalizeIndianPhone } from '../../utils/phoneOtpService';
import { createSubmitLock } from '../../utils/submitGuard';

export const EditCustomerProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const savedPhone = normalizeIndianPhone(profile.phone);
  const [name, setName] = useState<string>(profile.name ?? '');
  const [phone, setPhone] = useState<string>(savedPhone ?? '');
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const cleanPhone = normalizeIndianPhone(phone);
  const phoneChanged = cleanPhone !== savedPhone;
  const phoneReady = cleanPhone !== null && (!phoneChanged || verifiedPhone === cleanPhone);
  const nameError = name.trim() && !hasNameLetter(name) ? t('nameAlphaReq') : undefined;
  const canSave = name.trim() !== '' && !nameError && phoneReady;

  const handleSave = async () => {
    if (!canSave || !cleanPhone || !saveLock.acquire()) return;
    setSaving(true);
    try {
      const uid = getAuth().currentUser?.uid;
      if (!uid) throw new Error('not signed in');
      if (phoneChanged) {
        if (!isPhoneOtpVerified(cleanPhone)) {
          setVerifiedPhone(null);
          return;
        }
        await CustomerService.updateVerifiedPhone(uid, name.trim(), cleanPhone);
      } else {
        await CustomerService.updateCustomerProfile(uid, { name: name.trim() });
      }
      appAlert(
        t('success'),
        t('profileUpdatedSuccess'),
        [{ text: t('ok'), onPress: () => navigation.goBack() }],
        { variant: 'success' },
      );
    } catch (e) {
      console.warn('Profile not saved:', e);
      appAlert(t('error'), t('profileUpdateError'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingContainer style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHero icon={UserRound} title={t('s1EditHeroTitle')} subtitle={t('s1EditHeroSub')} />

        <AppCard variant="elevated" padding="md">
          <FormInput
            label={t('fullName')}
            value={name}
            onChangeText={setName}
            placeholder={t('exampleNamePlaceholder')}
            autoCapitalize="words"
            autoComplete="name"
            maxLength={80}
            error={nameError}
            testID="edit-name"
          />

          <FormInput
            label={t('mobileNumber')}
            prefix="+91"
            placeholder="9876543210"
            value={phone}
            onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ''))}
            keyboardType="phone-pad"
            maxLength={10}
            error={phone.length === 10 && !cleanPhone ? t('otpErrorInvalidPhone') : undefined}
            testID="edit-phone"
          />
          {cleanPhone && phoneChanged ? (
            phoneReady ? (
              <View style={[styles.verified, { backgroundColor: colors.successSoft }]} testID="edit-phone-verified">
                <CheckCircle2 size={16} color={colors.successSoftText} />
                <Text style={[styles.verifiedText, { color: colors.successSoftText }]}>{t('otpVerifiedPill')}</Text>
              </View>
            ) : (
              <PhoneChangeOtpCard key={cleanPhone} phone={cleanPhone} onVerified={() => setVerifiedPhone(cleanPhone)} />
            )
          ) : null}

          <FormInput label={t('emailReadOnly')} value={profile.email} editable={false} />
        </AppCard>

        <PrimaryButton
          title={saving ? t('saving') : t('saveChanges')}
          onPress={handleSave}
          disabled={!canSave || saving}
          loading={saving}
          size="lg"
          fullWidth
          style={styles.saveBtn}
          testID="edit-save"
        />
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    marginBottom: theme.spacing.md,
  },
  verifiedText: { ...theme.typography.label },
  saveBtn: { marginTop: theme.spacing.lg },
});
