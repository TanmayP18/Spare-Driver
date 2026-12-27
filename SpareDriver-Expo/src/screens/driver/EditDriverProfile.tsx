import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Car, CheckCircle2, IndianRupee, Lock, MapPin, UserRound } from 'lucide-react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { PhoneChangeOtpCard } from '../../components/PhoneChangeOtpCard';
import { ScreenHero } from '../../components/ScreenHero';
import { DriverService } from '../../services/driverService';
import { StorageService } from '../../services/storageService';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { TripLocation } from '../../types';
import { LocationPicker } from '../../components/LocationPicker';
import { manualLocation } from '../../utils/locationUtils';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/pricingUtils';
import { hasNameLetter } from '../../utils/formatters';
import { isDriverVerifiedForPayouts, isValidIndianUpiId, normalizeUpiId } from '../../utils/upiUtils';
import { actionErrorKey } from '../../utils/actionErrorText';
import { isPhoneOtpVerified, normalizeIndianPhone } from '../../utils/phoneOtpService';
import { getAdminMinRates, inspectDriverRateCard } from '../../utils/rateCardUtils';
import { createSubmitLock } from '../../utils/submitGuard';

const TAB_BAR_CLEARANCE = 96;
const MAX_EXPERIENCE_YEARS = 60;

export const EditDriverProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const [name, setName] = useState(profile.name || '');
  const [about, setAbout] = useState(profile.about || '');
  const [experience, setExperience] = useState((profile.experienceYears || 0).toString());
  const [serviceArea, setServiceArea] = useState(profile.serviceArea || '');
  const [baseLocation, setBaseLocation] = useState<TripLocation | undefined>(
    profile.baseLocation || (profile.serviceArea ? manualLocation(profile.serviceArea) : undefined)
  );
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const rateCard = useLiveRateCard();
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;
  const photoLock = useRef(createSubmitLock()).current;
  const savedPhone = normalizeIndianPhone(profile.phone);
  const [phone, setPhone] = useState<string>(savedPhone ?? '');
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [upiId, setUpiId] = useState<string>(profile.upiId || '');
  const payoutVerified = isDriverVerifiedForPayouts(profile);
  const upiTrimmed = normalizeUpiId(upiId);
  const cleanPhone = normalizeIndianPhone(phone);
  // An older account without a number can still save its other details.
  const phoneChanged = phone !== (savedPhone ?? '');
  const phoneReady = !phoneChanged || (cleanPhone !== null && verifiedPhone === cleanPhone);
  const experienceYears = Number(experience);
  const experienceValid = experience !== '' && experienceYears >= 0 && experienceYears <= MAX_EXPERIENCE_YEARS;

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const upiError = upiTrimmed && !isValidIndianUpiId(upiTrimmed) ? t('upiInvalid') : undefined;
  const insets = useSafeAreaInsets();

  const handlePickPhoto = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (cameraStatus !== 'granted') {
          appAlert(t('permissionRequiredTitle'), t('cameraPermissionRequired'), undefined, { variant: 'warning' });
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          await processPickedPhoto(result.assets[0]);
        }
      } else {
        const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (mediaStatus !== 'granted') {
          appAlert(t('permissionRequiredTitle'), t('galleryAccessRequired'), undefined, { variant: 'warning' });
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          await processPickedPhoto(result.assets[0]);
        }
      }
    } catch (err: any) {
      console.warn('Photo picker failed to open:', err?.message);
      appAlert(t('error'), t('couldNotOpenPhotoPicker'), undefined, { variant: 'danger' });
    }
  };

  const processPickedPhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    const fileName = asset.fileName || asset.uri.split('/').pop() || 'photo.jpg';
    const validation = StorageService.validatePhoto(fileName, asset.fileSize);
    if (!validation.valid) {
      appAlert(t('validationErrorTitle'), t('invalidPhotoFormat'), undefined, { variant: 'warning' });
      return;
    }

    if (!photoLock.acquire()) return;
    setUploadingPhoto(true);
    try {
      const imageData = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      const storedUrl = await StorageService.uploadDriverPhoto(profile.id, imageData);
      await DriverService.updateProfile(profile.id, { photoUrl: storedUrl });
      setPhotoUrl(storedUrl);
      appAlert(t('success'), t('profilePhotoUpdatedMsg'), undefined, { variant: 'success' });
    } catch (e) {
      console.warn('Profile photo not uploaded:', e);
      appAlert(t('uploadFailedTitle'), t('couldNotUploadPhoto'), undefined, { variant: 'danger' });
    } finally {
      photoLock.release();
      setUploadingPhoto(false);
    }
  };

  const promptPhotoChoice = () => {
    appAlert(
      t('profilePhotoTitle'),
      t('profilePhotoSourcePrompt'),
      [
        { text: t('takePhotoBtn'), onPress: () => handlePickPhoto(true) },
        { text: t('chooseFromDeviceBtn'), onPress: () => handlePickPhoto(false) },
        { text: t('cancel'), style: 'cancel' },
      ], { variant: 'confirm' }
    );
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      appAlert(t('error'), t('nameCannotBeEmpty'), undefined, { variant: 'warning' });
      return;
    }
    if (!hasNameLetter(trimmedName)) {
      appAlert(t('error'), t('nameAlphaCharacterError'), undefined, { variant: 'warning' });
      return;
    }

    const originalUpi = normalizeUpiId(profile.upiId || '');
    const upiChanged = upiTrimmed !== originalUpi;
    if (upiChanged && !payoutVerified) {
      appAlert(t('upiPayoutTitle'), t('upiLockedMessage'), undefined, { variant: 'warning' });
      return;
    }
    if (upiChanged && upiTrimmed && !isValidIndianUpiId(upiTrimmed)) {
      appAlert(t('error'), t('upiInvalid'), undefined, { variant: 'warning' });
      return;
    }

    if (!experienceValid) {
      appAlert(t('error'), t('s1ErrExperience'), undefined, { variant: 'warning' });
      return;
    }
    if (!phoneReady) {
      appAlert(t('error'), t(cleanPhone ? 's1PhoneChanged' : 'otpErrorInvalidPhone'), undefined, { variant: 'warning' });
      return;
    }
    // The OTP proof expires after a while, so it is checked again at the moment of saving.
    if (phoneChanged && cleanPhone && !isPhoneOtpVerified(cleanPhone)) {
      setVerifiedPhone(null);
      return;
    }

    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      const resolvedArea = baseLocation?.area || serviceArea.trim() || undefined;
      const updates = {
        name: trimmedName,
        about: about.trim(),
        experienceYears: experienceYears,
        serviceArea: resolvedArea,
        baseLocation: baseLocation ? baseLocation : (resolvedArea ? manualLocation(resolvedArea) : undefined),
        ...(payoutVerified && upiChanged ? { upiId: upiTrimmed } : {}),
      };
      if (phoneChanged && cleanPhone) await DriverService.updateVerifiedPhone(profile.id, updates, cleanPhone);
      else await DriverService.updateProfile(profile.id, updates);
      if (payoutVerified && upiChanged && upiTrimmed) {
        appAlert(t('upiSavedTitle'), t('upiSavedMessage'), [
          { text: t('ok'), onPress: () => navigation.goBack() },
        ], { variant: 'success' });
        return;
      }
      appAlert(t('success'), t('profileUpdatedMsg'), [
        { text: t('ok'), onPress: () => navigation.goBack() },
      ], { variant: 'success' });
    } catch (e) {
      console.warn('Driver profile not saved:', e);
      appAlert(t('error'), t(actionErrorKey(e, 'profileUpdateError')), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const vehicleClasses: string[] = Array.isArray(profile.dlVehicleClasses) ? profile.dlVehicleClasses : [];
  const localityChips: string[] = Array.from(
    new Set([baseLocation?.area, serviceArea.trim()].filter((v): v is string => !!v)),
  );

  // The driver's own rates, never below the Admin minimum: the same figures customers are charged.
  const rates = inspectDriverRateCard(profile, getAdminMinRates(rateCard)).effective;
  const perDay = (amount: number) => `${formatCurrency(amount)}${t('perDay')}`;
  const rateRows: { key: string; label: string; value: string }[] = [
    { key: 'local', label: t('driverRateLocalLabel'), value: perDay(rates.local) },
    { key: 'multi', label: t('driverRateMultiDayLabel'), value: perDay(rates.multiDay) },
    { key: 'out', label: t('driverRateOutstationLabel'), value: perDay(rates.outstation) },
    { key: 'duty', label: t('standardDutyHoursLabel'), value: `${rateCard.standardDutyHours} ${t('hrsPerDay')}` },
    { key: 'ot', label: t('overtimeExtensionLabel'), value: `${formatCurrency(rateCard.extraHourRate)} ${t('perHr')}` },
  ];

  const initials = (name || t('driverLabel')).trim().substring(0, 2).toUpperCase();

  return (
    <KeyboardAvoidingContainer
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAwareScrollView
        style={styles.container}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + TAB_BAR_CLEARANCE }]}
      >
        <ScreenHero icon={UserRound} title={t('s2EditHeroTitle')} subtitle={t('s2EditHeroSub')} />

        {/* PHOTO */}
        <View style={styles.photoBlock}>
          <Pressable
            onPress={promptPhotoChoice}
            disabled={uploadingPhoto}
            accessibilityRole="button"
            accessibilityLabel={t('changeProfilePhoto')}
            style={({ pressed }) => [styles.avatarWrap, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
              {photoUrl ? (
                <Image source={{ uri: photoUrl }} style={styles.avatarImg} />
              ) : (
                <Text style={[styles.avatarText, { color: colors.primarySoftText }]}>{initials}</Text>
              )}
            </View>
            <View style={[styles.cameraBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color={colors.textOnPrimary} />
              ) : (
                <Camera size={16} color={colors.textOnPrimary} strokeWidth={2.25} />
              )}
            </View>
          </Pressable>
          <Pressable onPress={promptPhotoChoice} disabled={uploadingPhoto} hitSlop={theme.hitSlop}>
            <Text style={[styles.photoLink, { color: colors.primary }]}>
              {uploadingPhoto ? t('uploadingLabel') : t('changeProfilePhoto')}
            </Text>
          </Pressable>
        </View>

        {/* PERSONAL DETAILS */}
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('d6b_personalDetails')}</Text>
        <AppCard variant="elevated" padding="md">
          <FormInput label={t('fullName')} value={name} onChangeText={setName} maxLength={80} testID="edit-name" />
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
                <Text style={[styles.chipText, { color: colors.successSoftText }]}>{t('otpVerifiedPill')}</Text>
              </View>
            ) : (
              <PhoneChangeOtpCard key={cleanPhone} phone={cleanPhone} onVerified={() => setVerifiedPhone(cleanPhone)} />
            )
          ) : (
            <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>{t('s2EditPhoneHint')}</Text>
          )}
          <FormInput
            label={t('yearsOfExp')}
            value={experience}
            onChangeText={(text) => setExperience(text.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={2}
            error={experience !== '' && !experienceValid ? t('s1ErrExperience') : undefined}
            testID="edit-experience"
          />
          <FormInput
            label={t('aboutBioLabel')}
            placeholder={t('aboutBioPlaceholder')}
            value={about}
            onChangeText={setAbout}
            multiline
            containerStyle={styles.lastInput}
          />
        </AppCard>

        {/* WORK AREA */}
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('d6b_workArea')}</Text>
        <AppCard variant="elevated" padding="md">
          <LocationPicker
            label={t('operatingBaseLocationLabel')}
            value={baseLocation}
            onChange={(loc) => {
              setBaseLocation(loc);
              if (loc?.area) setServiceArea(loc.area);
            }}
          />
          {localityChips.length > 0 ? (
            <View style={styles.chipRow}>
              {localityChips.map(area => (
                <View key={area} style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
                  <MapPin size={12} color={colors.primarySoftText} strokeWidth={2.5} />
                  <Text style={[styles.chipText, { color: colors.primarySoftText }]}>{area}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {vehicleClasses.length > 0 ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('dlVehicleClassesLabel')}</Text>
              <View style={styles.chipRow}>
                {vehicleClasses.map(vc => (
                  <View key={vc} style={[styles.chip, { backgroundColor: colors.surfaceSunken }]}>
                    <Car size={12} color={colors.textOnSurface} strokeWidth={2.5} />
                    <Text style={[styles.chipText, { color: colors.textOnSurface }]}>{vc}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </AppCard>

        {/* PAYOUT UPI (VERIFIED ONLY) */}
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('upiPayoutSection')}</Text>
        <AppCard variant="elevated" padding="md">
          {payoutVerified ? (
            <FormInput
              label={t('upiLabel')}
              placeholder={t('upiPlaceholder')}
              value={upiId}
              onChangeText={setUpiId}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              error={upiError}
              containerStyle={styles.lastInput}
            />
          ) : (
            <Pressable
              onPress={() => navigation.navigate('VerificationUI')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.upiLockedRow, { opacity: pressed ? 0.85 : 1 }]}
            >
              <View style={[styles.upiLockIcon, { backgroundColor: colors.surfaceSunken }]}>
                <Lock size={16} color={colors.textSecondary} strokeWidth={2.25} />
              </View>
              <View style={styles.upiLockedText}>
                <Text style={[styles.rateSubtitle, { color: colors.textSecondary }]}>{t('upiLockedMessage')}</Text>
                <Text style={[styles.photoLink, { color: colors.primary }]}>{t('upiVerifyCta')}</Text>
              </View>
            </Pressable>
          )}
        </AppCard>

        {/* MY RATES (EDITED ON THEIR OWN SCREEN) */}
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('driverRateCardTitle')}</Text>
        <AppCard variant="outlined" padding="md">
          <Text style={[styles.rateSubtitle, styles.rateIntro, { color: colors.textSecondary }]}>{t('s2MyRatesNote')}</Text>
          <View style={[styles.rateTable, { backgroundColor: colors.surfaceSunken }]}>
            {rateRows.map((r, i) => (
              <React.Fragment key={r.key}>
                {i > 0 ? <View style={[styles.rateDivider, { backgroundColor: colors.borderSubtle }]} /> : null}
                <View style={styles.rateDetailRow}>
                  <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{r.label}</Text>
                  <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>{r.value}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
          <Text style={[styles.rateNote, { color: colors.textSecondary }]}>{t('negotiateCustomPerBookingNote')}</Text>
          <PrimaryButton
            title={t('s2ChangeRates')}
            icon={IndianRupee}
            variant="outline"
            size="sm"
            fullWidth
            onPress={() => navigation.navigate('DriverRates')}
            style={styles.ratesBtn}
            testID="edit-open-rates"
          />
        </AppCard>

        <PrimaryButton
          title={saving ? t('saving') : t('saveChanges')}
          onPress={handleSave}
          disabled={saving}
          loading={saving}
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
  photoBlock: { alignItems: 'center', marginTop: theme.spacing.sm },
  avatarWrap: { width: 96, height: 96 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 96, height: 96 },
  avatarText: { ...theme.typography.title },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoLink: { ...theme.typography.label, marginTop: theme.spacing.sm },
  groupLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    marginLeft: theme.spacing.xs,
  },
  lastInput: { marginBottom: 0 },
  upiLockedRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: theme.minTouch },
  upiLockIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  upiLockedText: { flex: 1, minWidth: 0 },
  fieldLabel: { ...theme.typography.label, marginBottom: theme.spacing.sm },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  chipText: { ...theme.typography.small },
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
  fieldHint: { ...theme.typography.small, marginTop: -theme.spacing.sm, marginBottom: theme.spacing.md },
  rateIntro: { marginTop: 0 },
  ratesBtn: { marginTop: theme.spacing.md },
  rateSubtitle: { ...theme.typography.small, marginTop: theme.spacing.sm },
  rateTable: {
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  rateDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  rateDivider: { height: StyleSheet.hairlineWidth },
  rateDetailLabel: { ...theme.typography.bodyMd, flexShrink: 1 },
  rateDetailValue: { ...theme.typography.label, ...theme.tabularNums },
  rateNote: { ...theme.typography.small, marginTop: theme.spacing.md },
  saveBtn: { marginTop: theme.spacing.xl },
});
