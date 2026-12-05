import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';
import { Avatar } from '../../components/Avatar';
import { DriverService } from '../../services/driverService';
import { StorageService } from '../../services/storageService';
import { RateCardService } from '../../services/rateCardService';
import { StandardRateCard, TripLocation } from '../../types';
import { LocationPicker } from '../../components/LocationPicker';
import { manualLocation } from '../../utils/locationUtils';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/pricingUtils';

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
  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const [saving, setSaving] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    RateCardService.getRateCard().then((card) => {
      if (card) setRateCard(card);
    });
  }, []);

  const handlePickPhoto = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (cameraStatus !== 'granted') {
          Alert.alert(t('permissionRequiredTitle'), t('cameraPermissionRequired'));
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
          Alert.alert(t('permissionRequiredTitle'), t('galleryAccessRequired'));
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
      Alert.alert(t('error'), err.message || t('couldNotPickImage'));
    }
  };

  const processPickedPhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    const fileName = asset.fileName || asset.uri.split('/').pop() || 'photo.jpg';
    const validation = StorageService.validatePhoto(fileName, asset.fileSize);
    if (!validation.valid) {
      Alert.alert(t('validationErrorTitle'), validation.error || t('invalidPhotoFormat'));
      return;
    }

    setUploadingPhoto(true);
    try {
      const imageData = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      const storedUrl = await StorageService.uploadDriverPhoto(profile.id, imageData);
      await DriverService.updateProfile(profile.id, { photoUrl: storedUrl });
      setPhotoUrl(storedUrl);
      Alert.alert(t('success'), t('profilePhotoUpdatedMsg'));
    } catch (e: any) {
      Alert.alert(t('uploadFailedTitle'), e.message || t('couldNotUploadPhoto'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const promptPhotoChoice = () => {
    Alert.alert(
      t('profilePhotoTitle'),
      t('profilePhotoSourcePrompt'),
      [
        { text: t('takePhotoBtn'), onPress: () => handlePickPhoto(true) },
        { text: t('chooseFromDeviceBtn'), onPress: () => handlePickPhoto(false) },
        { text: t('cancel'), style: 'cancel' },
      ]
    );
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert(t('error'), t('nameCannotBeEmpty'));
      return;
    }
    if (!/[a-zA-Z\u00C0-\u017F]/.test(trimmedName)) {
      Alert.alert(t('error'), t('nameAlphaCharacterError'));
      return;
    }

    setSaving(true);
    try {
      const resolvedArea = baseLocation?.area || serviceArea.trim() || undefined;
      await DriverService.updateProfile(profile.id, {
        name: trimmedName,
        about: about.trim(),
        experienceYears: parseInt(experience, 10) || 0,
        serviceArea: resolvedArea,
        baseLocation: baseLocation ? baseLocation : (resolvedArea ? manualLocation(resolvedArea) : undefined),
      });
      setSaving(false);
      Alert.alert(t('success'), t('profileUpdatedMsg'), [
        { text: t('ok'), onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      setSaving(false);
      Alert.alert(t('error'), e.message || t('profileUpdateError'));
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* PROFILE PHOTO EDIT SECTION */}
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <TouchableOpacity onPress={promptPhotoChoice} activeOpacity={0.8}>
          <Avatar name={name || t('driverLabel')} photoUrl={photoUrl} size={90} />
          <View style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            backgroundColor: colors.primary,
            borderRadius: 16,
            padding: 6,
            borderWidth: 2,
            borderColor: colors.surface,
          }}>
            <Text style={{ fontSize: 12 }}>📷</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={promptPhotoChoice} style={{ marginTop: 8 }}>
          <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>
            {uploadingPhoto ? t('uploadingLabel') : t('changeProfilePhoto')}
          </Text>
        </TouchableOpacity>
      </View>

      <FormInput label={t('fullName')} value={name} onChangeText={setName} />
      <FormInput
        label={t('yearsOfExp')}
        value={experience}
        onChangeText={setExperience}
        keyboardType="numeric"
      />
      <LocationPicker
        label={t('operatingBaseLocationLabel')}
        value={baseLocation}
        onChange={(loc) => {
          setBaseLocation(loc);
          if (loc?.area) setServiceArea(loc.area);
        }}
      />
      <FormInput
        label={t('aboutBioLabel')}
        placeholder={t('aboutBioPlaceholder')}
        value={about}
        onChangeText={setAbout}
        multiline
      />

      {/* PLATFORM STANDARD RATE SCHEDULE (READ-ONLY) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('standardPlatformPricing')}</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          {t('allDriversCentralRatesNote')}
        </Text>
      </View>

      <BaseCard style={[styles.rateCardBox, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border }]}>
        <View style={styles.rateHeaderRow}>
          <Text style={[styles.rateCardTitle, { color: colors.primary }]}>
            {t('platformRateCardVersion', { version: rateCard.version })}
          </Text>
          <View style={styles.enforcedPill}>
            <Text style={styles.enforcedPillText}>{t('centralizedBadge')}</Text>
          </View>
        </View>

        <View style={styles.rateDetailRow}>
          <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{t('localWithinCity')}:</Text>
          <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>
            {formatCurrency(rateCard.dailyRateLocal)}{t('perDay')}
          </Text>
        </View>

        <View style={styles.rateDetailRow}>
          <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{t('outstation')}:</Text>
          <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>
            {formatCurrency(rateCard.dailyRateOutstation)}{t('perDay')}
          </Text>
        </View>

        {rateCard.multiDayDiscountDailyRate ? (
          <View style={styles.rateDetailRow}>
            <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{t('multiDayRateLabel')}:</Text>
            <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>
              {formatCurrency(rateCard.multiDayDiscountDailyRate)}{t('perDay')}
            </Text>
          </View>
        ) : null}

        <View style={styles.rateDetailRow}>
          <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{t('standardDutyHoursLabel')}:</Text>
          <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>
            {rateCard.standardDutyHours || 8} {t('hrsPerDay')}
          </Text>
        </View>

        <View style={styles.rateDetailRow}>
          <Text style={[styles.rateDetailLabel, { color: colors.textSecondary }]}>{t('overtimeExtensionLabel')}:</Text>
          <Text style={[styles.rateDetailValue, { color: colors.textPrimary }]}>
            {formatCurrency(rateCard.extraHourRate || 100)} {t('perHr')}
          </Text>
        </View>

        <Text style={[styles.rateNote, { color: colors.textSecondary }]}>
          {t('negotiateCustomPerBookingNote')}
        </Text>
      </BaseCard>

      <PrimaryButton
        title={saving ? t('saving') : t('saveChanges')}
        onPress={handleSave}
        disabled={saving}
        style={styles.saveBtn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  sectionHeader: { marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: 'bold' },
  sectionSubtitle: { fontSize: 12, marginTop: 2 },
  rateCardBox: { borderWidth: 1, padding: theme.spacing.md, marginBottom: theme.spacing.lg },
  rateHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  rateCardTitle: { fontSize: 14, fontWeight: 'bold' },
  enforcedPill: { backgroundColor: '#10B981', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  enforcedPillText: { color: '#FFFFFF', fontSize: 9, fontWeight: 'bold' },
  rateDetailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rateDetailLabel: { fontSize: 13 },
  rateDetailValue: { fontSize: 13, fontWeight: 'bold' },
  rateNote: { fontSize: 11, fontStyle: 'italic', marginTop: 10, lineHeight: 16 },
  saveBtn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xl },
});
