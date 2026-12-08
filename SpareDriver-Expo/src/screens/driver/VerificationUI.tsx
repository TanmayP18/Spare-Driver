import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Image, Modal, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FormInput } from '../../components/FormInput';
import { DigiLockerSandboxModal } from '../../components/DigiLockerSandboxModal';
import { DriverService } from '../../services/driverService';
import { StorageService } from '../../services/storageService';
import { DigiLockerService } from '../../services/digilockerService';
import { DriverSummary, DriverVerificationDocument, DigiLockerSession } from '../../types';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  DL_MAX_LENGTH,
  DL_VEHICLE_CLASSES,
  GOV_ID_RULES,
  MAX_SPARK_BASE64_BYTES,
  containsForbiddenAadhaarInput,
  formatLocalDateYmd,
  normalizeGovIdInput,
  normalizeIndianDLInput,
  validateDlExpiryDate,
  validateDlVehicleClasses,
  validateGovId,
  validateIndianDL,
  validateSparkBase64Size,
} from '../../utils/verificationRules';

type UploadTarget = 'portrait' | 'dl_front' | 'govid_front';

export const VerificationUI = () => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [status, setStatus] = useState<string>('unverified');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [dlNumber, setDlNumber] = useState<string>('');
  const [dlExpiryDate, setDlExpiryDate] = useState<string>('');
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [dlVehicleClasses, setDlVehicleClasses] = useState<string[]>([]);
  const [dlFrontUrl, setDlFrontUrl] = useState<string>('');
  const [dlFrontStoragePath, setDlFrontStoragePath] = useState<string>('');
  const [govIdType, setGovIdType] = useState<'pan' | 'voter_id' | 'passport'>('pan');
  const [govIdNumber, setGovIdNumber] = useState<string>('');
  const [govIdFrontUrl, setGovIdFrontUrl] = useState<string>('');
  const [govIdFrontStoragePath, setGovIdFrontStoragePath] = useState<string>('');

  const [errors, setErrors] = useState<{
    dl?: string;
    dlExpiry?: string;
    dlClasses?: string;
    govId?: string;
    photo?: string;
    dlDoc?: string;
    govIdDoc?: string;
  }>({});

  const [loading, setLoading] = useState(true);
  const [uploadingTarget, setUploadingTarget] = useState<UploadTarget | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // DigiLocker integration state
  const [digiSession, setDigiSession] = useState<DigiLockerSession | null>(null);
  const [showDigiConsentModal, setShowDigiConsentModal] = useState(false);
  const [showDigiSandboxModal, setShowDigiSandboxModal] = useState(false);
  const [digiConsentChecked, setDigiConsentChecked] = useState(false);
  const [digiActionLoading, setDigiActionLoading] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      try {
        const d = await DriverService.getDriverById(uid);
        if (d) {
          setProfile(d);
          setStatus(d.verificationStatus || 'unverified');
          if (d.photoUrl) setPhotoUrl(d.photoUrl);
          if (d.drivingLicenceNumber) setDlNumber(d.drivingLicenceNumber);
          if (d.dlExpiryDate) setDlExpiryDate(d.dlExpiryDate);
          if (Array.isArray(d.dlVehicleClasses)) setDlVehicleClasses(d.dlVehicleClasses);
          if (d.governmentIdType) setGovIdType(d.governmentIdType);
          if (d.governmentIdNumber) setGovIdNumber(d.governmentIdNumber);
        }

        // Hydrate any previously uploaded verification documents
        const docs = await DriverService.getDriverVerificationDocuments(uid);
        for (const doc of docs) {
          if (doc.type === 'driving_licence_front' || doc.documentType === 'driving_licence_front') {
            setDlFrontUrl(doc.fileUrl);
            if (doc.storagePath) setDlFrontStoragePath(doc.storagePath);
          } else if (doc.type === 'government_id_front' || doc.documentType === 'government_id_front') {
            setGovIdFrontUrl(doc.fileUrl);
            if (doc.storagePath) setGovIdFrontStoragePath(doc.storagePath);
            if (doc.governmentIdType) setGovIdType(doc.governmentIdType);
          }
        }

        // Hydrate DigiLocker verification session if available
        try {
          const session = await DigiLockerService.getDriverSession(uid);
          if (session) setDigiSession(session);
        } catch (e) {
          console.warn('Error hydrating DigiLocker session:', e);
        }
      } catch (err) {
        console.warn('Error loading driver profile & verification documents:', err);
      }
    }
    setLoading(false);
  };

  const handleStartDigiLocker = async () => {
    if (!digiConsentChecked) {
      Alert.alert(t('consentRequired'), t('digiLockerConsentPrompt'));
      return;
    }
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    setDigiActionLoading(true);
    try {
      const session = await DigiLockerService.createVerificationSession(
        uid,
        profile?.name || t('driverLabel'),
        true
      );
      setDigiSession(session);
      setShowDigiConsentModal(false);
      const config = DigiLockerService.checkDigiLockerConfig();
      if (!config.isConfigured) {
        Alert.alert(
          t('digiLockerGatewayReadyTitle'),
          t('digiLockerGatewayReadyMsg')
        );
      } else {
        Alert.alert(
          t('digiLockerSessionCreatedTitle'),
          t('digiLockerSessionCreatedMsg')
        );
      }
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedInitiateDigiLocker'));
    } finally {
      setDigiActionLoading(false);
    }
  };

  const handleCancelDigiLocker = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || !digiSession) return;
    try {
      await DigiLockerService.cancelSession(digiSession.sessionId, uid);
      setDigiSession(null);
      Alert.alert(t('cancelled'), t('digiLockerCancelledMsg'));
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedCancelSession'));
    }
  };

  const openSourceSelector = (target: UploadTarget, label: string) => {
    Alert.alert(
      t('uploadTargetTitle', { label }),
      t('uploadSourcePrompt'),
      [
        { text: t('takePhotoBtn'), onPress: () => handlePickImage(target, true) },
        { text: t('chooseFromGalleryBtn'), onPress: () => handlePickImage(target, false) },
        { text: t('cancel'), style: 'cancel' },
      ]
    );
  };

  const handlePickImage = async (target: UploadTarget, useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (cameraStatus !== 'granted') {
          Alert.alert(t('permissionRequiredTitle'), t('cameraPermissionRequired'));
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          allowsEditing: target === 'portrait',
          aspect: target === 'portrait' ? [1, 1] : [4, 3],
          quality: 0.4,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          await processPickedAsset(target, result.assets[0]);
        }
      } else {
        const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (mediaStatus !== 'granted') {
          Alert.alert(t('permissionRequiredTitle'), t('galleryAccessRequired'));
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: target === 'portrait',
          aspect: target === 'portrait' ? [1, 1] : [4, 3],
          quality: 0.4,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          await processPickedAsset(target, result.assets[0]);
        }
      }
    } catch (err: any) {
      Alert.alert(t('error'), err.message || t('couldNotOpenPhotoPicker'));
    }
  };

  const processPickedAsset = async (target: UploadTarget, asset: ImagePicker.ImagePickerAsset) => {
    const fileName = asset.fileName || asset.uri.split('/').pop() || 'photo.jpg';
    const validation =
      target === 'portrait'
        ? StorageService.validatePhoto(fileName, asset.fileSize)
        : StorageService.validateDocument(fileName, asset.fileSize);

    if (!validation.valid) {
      Alert.alert(t('validationErrorTitle'), validation.error || t('invalidPhotoFormat'));
      return;
    }

    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    setUploadingTarget(target);
    try {
      const imageData = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      const base64BudgetCheck = validateSparkBase64Size(imageData, MAX_SPARK_BASE64_BYTES);
      if (!base64BudgetCheck.valid) {
        Alert.alert(
          t('error'),
          t('imageTooLargeForUpload')
        );
        return;
      }

      if (target === 'portrait') {
        const storedUrl = await StorageService.uploadDriverPhoto(uid, imageData);
        await DriverService.updateProfile(uid, { photoUrl: storedUrl });
        setPhotoUrl(storedUrl);
        setErrors((prev) => ({ ...prev, photo: undefined }));
        Alert.alert(t('success'), t('driverPortraitUploaded'));
      } else if (target === 'dl_front') {
        const res = await StorageService.uploadVerificationDocument(uid, 'driving_licence_front', imageData);
        setDlFrontUrl(res.downloadUrl);
        setDlFrontStoragePath(res.storagePath);
        setErrors((prev) => ({ ...prev, dlDoc: undefined }));
        Alert.alert(t('success'), t('dlDocUploaded'));
      } else if (target === 'govid_front') {
        const res = await StorageService.uploadVerificationDocument(uid, 'government_id_front', imageData);
        setGovIdFrontUrl(res.downloadUrl);
        setGovIdFrontStoragePath(res.storagePath);
        setErrors((prev) => ({ ...prev, govIdDoc: undefined }));
        Alert.alert(t('success'), t('govIdDocUploaded'));
      }
    } catch (e: any) {
      const msg = String(e?.message || '');
      Alert.alert(
        t('uploadFailedTitle'),
        msg.includes('SPARK_BASE64_TOO_LARGE') ? t('imageTooLargeForUpload') : msg || t('failedUploadDocument')
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const toggleVehicleClass = (vehicleClass: string) => {
    if (!isEditable) return;
    setDlVehicleClasses((prev) => {
      const exists = prev.includes(vehicleClass);
      const next = exists ? prev.filter((item) => item !== vehicleClass) : [...prev, vehicleClass];
      if (next.length > 0 && errors.dlClasses) {
        setErrors((curr) => ({ ...curr, dlClasses: undefined }));
      }
      return next;
    });
  };

  const handleStartVerification = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    const newErrors: {
      dl?: string;
      dlExpiry?: string;
      dlClasses?: string;
      govId?: string;
      photo?: string;
      dlDoc?: string;
      govIdDoc?: string;
    } = {};

    // 1. Mandatory Profile Photo Check
    if (!photoUrl || photoUrl.trim() === '') {
      newErrors.photo = t('portraitPhotoStrictReq');
    }

    // 2. Driving Licence Format, Expiry Date, Vehicle Classes & Document
    const cleanDl = dlNumber.trim().toUpperCase();
    if (!cleanDl || !validateIndianDL(cleanDl)) {
      newErrors.dl = t('invalidDL');
    }
    const cleanExpiry = dlExpiryDate.trim();
    const expiryCheck = validateDlExpiryDate(cleanExpiry);
    if (!expiryCheck.valid) {
      newErrors.dlExpiry = expiryCheck.errorReason === 'expired' ? t('dlExpiredError') : t('dlExpiryInvalid');
    }
    if (!validateDlVehicleClasses(dlVehicleClasses)) {
      newErrors.dlClasses = t('dlVehicleClassesRequired');
    }
    if (!dlFrontUrl || dlFrontUrl.trim() === '') {
      newErrors.dlDoc = t('uploadDlPhotoReq');
    }

    // 3. Alternative Government Photo ID (PAN / Voter ID / Passport; Aadhaar excluded)
    const cleanGovId = govIdNumber.trim().toUpperCase();
    if (containsForbiddenAadhaarInput(govIdType, cleanGovId)) {
      newErrors.govId = t('aadhaarNotAllowedError');
    } else if (!cleanGovId || !validateGovId(govIdType, cleanGovId)) {
      newErrors.govId = t('invalidGovId');
    }
    if (!govIdFrontUrl || govIdFrontUrl.trim() === '') {
      newErrors.govIdDoc = t('uploadGovIdPhotoReq');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      Alert.alert(
        t('missingVerificationReqsTitle'),
        t('missingVerificationReqsMsg')
      );
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const documentsPayload: any[] = [];
      if (dlFrontUrl) {
        documentsPayload.push({
          docType: 'driving_licence_front',
          storagePath: dlFrontStoragePath || `driverVerification/${uid}/driving_licence_front/${Date.now()}.jpg`,
          fileUrl: dlFrontUrl,
        });
      }
      if (govIdFrontUrl) {
        documentsPayload.push({
          docType: 'government_id_front',
          storagePath: govIdFrontStoragePath || `driverVerification/${uid}/government_id_front/${Date.now()}.jpg`,
          fileUrl: govIdFrontUrl,
          governmentIdType: govIdType,
        });
      }

      await DriverService.submitVerification(uid, {
        photoUrl,
        drivingLicenceNumber: cleanDl,
        dlExpiryDate: cleanExpiry,
        dlVehicleClasses,
        governmentIdType: govIdType,
        governmentIdNumber: cleanGovId,
        documents: documentsPayload,
      });

      setStatus('pending');
      if (profile) {
        setProfile({
          ...profile,
          verificationStatus: 'pending',
          photoUrl,
          drivingLicenceNumber: cleanDl,
          dlExpiryDate: cleanExpiry,
          dlVehicleClasses,
          governmentIdType: govIdType,
          governmentIdNumber: cleanGovId,
          rejectionReason: undefined,
        });
      }
      Alert.alert(
        t('success') || 'Submitted',
        t('verificationSubmittedDesc') || 'Your verification request and credentials have been submitted for admin review.'
      );
    } catch (e: any) {
      Alert.alert(t('error') || 'Error', e.message || t('verificationSubmitError'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const isEditable = status === 'unverified' || status === 'none' || status === 'rejected';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('identityVerification')}</Text>

      {/* VERIFICATION STATUS CARD */}
      <BaseCard style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>{t('verificationStatus')}:</Text>
        <Text
          style={[
            styles.statusValue,
            status === 'verified'
              ? { color: colors.success }
              : status === 'rejected'
              ? { color: colors.danger }
              : { color: '#D97706' },
          ]}
        >
          {status === 'verified'
            ? `✓ ${t('verified')}`
            : status === 'pending'
            ? t('pendingVerification')
            : status.toUpperCase()}
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {status === 'pending' && t('verificationUnderReview')}
          {status === 'verified' && t('verifiedActiveDesc')}
          {status === 'rejected' && t('rejectedResubmitDesc')}
          {(status === 'unverified' || status === 'none') && t('verificationNotStartedDesc')}
        </Text>
      </BaseCard>

      {/* REJECTION ALERT BANNER */}
      {status === 'rejected' && profile?.rejectionReason && (
        <BaseCard style={[styles.rejectionCard, { backgroundColor: isDark ? '#450A0A' : '#FEF2F2', borderColor: colors.danger }]}>
          <Text style={[styles.rejectionTitle, { color: colors.danger }]}>
            {t('adminRejectionNotice')}
          </Text>
          <Text style={[styles.rejectionReason, { color: isDark ? '#FECACA' : '#991B1B' }]}>
            {t('reasonPrefix', { reason: profile.rejectionReason })}
          </Text>
          <Text style={[styles.rejectionHint, { color: isDark ? '#FCA5A5' : '#7F1D1D' }]}>
            {t('rejectedReplaceHint')}
          </Text>
        </BaseCard>
      )}

      {/* ZERO-FEE MANUAL VERIFICATION REASSURANCE BANNER */}
      <BaseCard
        style={[
          styles.zeroFeeBanner,
          {
            backgroundColor: isDark ? '#064E3B' : '#ECFDF5',
            borderColor: isDark ? '#10B981' : '#6EE7B7',
          },
        ]}
      >
        <Text style={[styles.zeroFeeTitle, { color: isDark ? '#A7F3D0' : '#065F46' }]}>
          ✅ {t('zeroFeeVerificationTitle')}
        </Text>
        <Text style={[styles.zeroFeeBody, { color: isDark ? '#D1FAE5' : '#047857' }]}>
          {t('zeroFeeVerificationBody')}
        </Text>
      </BaseCard>

      {/* DIGILOCKER FAST-TRACK VERIFICATION CARD */}
      <BaseCard style={[styles.digiLockerCard, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.primary }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Text style={{ fontSize: 22, marginRight: 8 }}>⚡</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.digiLockerHeading, { color: colors.textPrimary }]}>
              {t('fastTrackDigiLocker')}
            </Text>
            <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600' }}>
              {t('govtAuthorizedSetu')}
            </Text>
          </View>
          {digiSession?.status ? (
            <View style={[styles.digiStatusPill, { backgroundColor: digiSession.status === 'verified_pending_admin' ? '#D1FAE5' : '#FEF3C7' }]}>
              <Text style={{ fontSize: 10, fontWeight: 'bold', color: digiSession.status === 'verified_pending_admin' ? '#065F46' : '#92400E' }}>
                {digiSession.status.replace(/_/g, ' ').toUpperCase()}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.digiLockerDesc, { color: colors.textSecondary }]}>
          {t('digiLockerDesc')}
        </Text>

        <View style={styles.digiPrivacyNote}>
          <Text style={{ fontSize: 11, color: isDark ? '#34D399' : '#059669', fontWeight: '600' }}>
            {t('digiLockerPrivacyGuarantee')}
          </Text>
        </View>

        {digiSession?.status === 'awaiting_credentials' ? (
          <View style={[styles.integrationNotice, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: '#93C5FD' }]}>
            <Text style={{ fontSize: 12, color: colors.textPrimary, fontWeight: '600', marginBottom: 2 }}>
              {t('integrationScaffoldingActive')}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }}>
              {t('integrationScaffoldingDesc')}
            </Text>
            <TouchableOpacity onPress={handleCancelDigiLocker} style={{ marginTop: 6 }}>
              <Text style={{ fontSize: 11, color: colors.danger, fontWeight: '600' }}>{t('resetSessionBtn')}</Text>
            </TouchableOpacity>
          </View>
        ) : digiSession?.status === 'expired' ? (
          <View style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 12, color: colors.danger, marginBottom: 6 }}>
              {t('digiLockerExpiredDesc')}
            </Text>
            <PrimaryButton
              title={t('retryDigiLockerBtn')}
              onPress={() => setShowDigiConsentModal(true)}
              style={{ height: 42 }}
            />
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.digiLockerBtn, { backgroundColor: colors.primary }]}
            onPress={() => setShowDigiConsentModal(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.digiLockerBtnText}>{t('verifyWithDigiLockerBtn')}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.digiLockerBtn,
            {
              backgroundColor: 'transparent',
              borderWidth: 1.5,
              borderColor: '#D97706',
              marginTop: 8,
            },
          ]}
          onPress={() => setShowDigiSandboxModal(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.digiLockerBtnText, { color: isDark ? '#FBBF24' : '#B45309' }]}>
            🛡️ {t('tryDigiSandboxDemoBtn')}
          </Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 11, color: '#D97706', textAlign: 'center', marginTop: 6, fontWeight: '600' }}>
          {t('digiSandboxPermanentBadge')}
        </Text>
      </BaseCard>

      {/* 1. MANDATORY DRIVER PORTRAIT PHOTO */}
      <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
        {t('sectionPortraitTitle')} <Text style={{ color: colors.danger }}>{t('mandatoryStar')}</Text>
      </Text>

      <BaseCard style={[styles.photoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.photoContainer}>
          {uploadingTarget === 'portrait' ? (
            <View style={[styles.photoPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0' }]}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={[styles.uploadingText, { color: colors.textSecondary }]}>{t('uploadingPortrait')}</Text>
            </View>
          ) : photoUrl ? (
            <Image
              source={{ uri: photoUrl }}
              style={styles.photoPreview}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.photoPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#FEE2E2' }]}>
              <Text style={{ fontSize: 36 }}>📷</Text>
              <Text style={[styles.noPhotoText, { color: colors.danger }]}>{t('noPortraitUploaded')}</Text>
              <Text style={[styles.noPhotoSub, { color: colors.textSecondary }]}>{t('clearFrontPortraitMax5')}</Text>
            </View>
          )}

          {isEditable && (
            <TouchableOpacity
              style={[styles.uploadBtn, { backgroundColor: colors.primary }]}
              onPress={() => openSourceSelector('portrait', t('driverPortraitLabel'))}
              activeOpacity={0.8}
              disabled={uploadingTarget !== null}
            >
              <Text style={styles.uploadBtnText}>
                {photoUrl ? t('replacePortraitBtn') : t('uploadPortraitBtn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {errors.photo ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.photo}</Text> : null}
        <Text style={[styles.photoRequirementNote, { color: colors.textSecondary }]}>
          {t('portraitRequirementNote')}
        </Text>
      </BaseCard>

      {/* 2. COMMERCIAL DRIVING LICENCE */}
      <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
        {t('sectionCommercialDlTitle')} <Text style={{ color: colors.danger }}>{t('mandatoryStar')}</Text>
      </Text>

      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <FormInput
          label={`${t('drivingLicenceNumber')} *`}
          placeholder="MH12 20180012345"
          value={dlNumber}
          onChangeText={(val) => {
            setDlNumber(normalizeIndianDLInput(val));
            if (errors.dl) setErrors({ ...errors, dl: undefined });
          }}
          error={errors.dl}
          maxLength={DL_MAX_LENGTH}
          autoCapitalize="characters"
          autoCorrect={false}
          editable={isEditable}
        />
        <Text style={[styles.hint, { color: colors.textSecondary, marginBottom: 12 }]}>
          {t('dlFormatHint')}
        </Text>

        {/* DL EXPIRY DATE */}
        <View style={styles.expiryRow}>
          <View style={{ flex: 1 }}>
            <FormInput
              label={`${t('dlExpiryDate')} *`}
              placeholder={t('dlExpiryPlaceholder')}
              value={dlExpiryDate}
              onChangeText={(val) => {
                setDlExpiryDate(val.replace(/[^0-9-]/g, '').slice(0, 10));
                if (errors.dlExpiry) setErrors({ ...errors, dlExpiry: undefined });
              }}
              error={errors.dlExpiry}
              maxLength={10}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
              editable={isEditable}
            />
          </View>
          {isEditable && (
            <TouchableOpacity
              style={[styles.calendarBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '15' }]}
              onPress={() => setShowExpiryPicker(true)}
              accessibilityLabel={t('dlExpiryDate')}
            >
              <Text style={{ fontSize: 18 }}>📅</Text>
            </TouchableOpacity>
          )}
        </View>
        {showExpiryPicker && (
          <DateTimePicker
            value={(() => {
              const parsed = dlExpiryDate ? new Date(dlExpiryDate) : new Date();
              return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
            })()}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={(_event, selectedDate) => {
              setShowExpiryPicker(Platform.OS === 'ios');
              if (selectedDate) {
                setDlExpiryDate(formatLocalDateYmd(selectedDate));
                if (errors.dlExpiry) setErrors({ ...errors, dlExpiry: undefined });
              }
            }}
          />
        )}
        {dlExpiryDate.length === 10 && (() => {
          const check = validateDlExpiryDate(dlExpiryDate);
          if (check.valid && check.isExpiringSoon) {
            return (
              <Text style={[styles.hint, { color: '#D97706', marginBottom: 10, fontWeight: '600' }]}>
                ⚠️ {t('dlExpiringSoonNotice')}
              </Text>
            );
          }
          return null;
        })()}

        {/* LICENCE VEHICLE CLASSES MULTI-SELECT */}
        <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
          {t('dlVehicleClassesLabel')} *
        </Text>
        <View style={styles.vehicleClassRow}>
          {DL_VEHICLE_CLASSES.map((cls) => {
            const selected = dlVehicleClasses.includes(cls);
            return (
              <TouchableOpacity
                key={cls}
                style={[
                  styles.vehicleClassChip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary + '18' : colors.surface,
                  },
                ]}
                onPress={() => toggleVehicleClass(cls)}
                disabled={!isEditable}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.vehicleClassText,
                    { color: selected ? colors.primary : colors.textSecondary },
                    selected && { fontWeight: 'bold' },
                  ]}
                >
                  {selected ? `✓ ${cls}` : cls}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.hint, { color: colors.textSecondary, marginBottom: errors.dlClasses ? 4 : 12 }]}>
          {t('dlVehicleClassesHint')}
        </Text>
        {errors.dlClasses ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.dlClasses}</Text> : null}

        <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
          {t('dlFrontPhotoLabel')}
        </Text>

        <View style={styles.docUploadRow}>
          {uploadingTarget === 'dl_front' ? (
            <View style={[styles.docPreviewPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0' }]}>
              <ActivityIndicator color={colors.primary} size="small" />
              <Text style={[styles.uploadingText, { color: colors.textSecondary }]}>{t('uploadingLabel')}</Text>
            </View>
          ) : dlFrontUrl ? (
            <Image source={{ uri: dlFrontUrl }} style={styles.docPreviewImage} resizeMode="cover" />
          ) : (
            <View style={[styles.docPreviewPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9' }]}>
              <Text style={{ fontSize: 24 }}>📄</Text>
              <Text style={[styles.docPlaceholderText, { color: colors.textSecondary }]}>{t('noDocumentPhoto')}</Text>
            </View>
          )}

          {isEditable && (
            <TouchableOpacity
              style={[styles.docUploadBtn, { backgroundColor: dlFrontUrl ? colors.surface : colors.primary, borderColor: colors.primary }]}
              onPress={() => openSourceSelector('dl_front', t('dlPhotoLabel'))}
              disabled={uploadingTarget !== null}
            >
              <Text style={[styles.docUploadBtnText, { color: dlFrontUrl ? colors.primary : '#FFFFFF' }]}>
                {dlFrontUrl ? t('replaceDlPhotoBtn') : t('uploadDlPhotoBtn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {errors.dlDoc ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.dlDoc}</Text> : null}
      </BaseCard>

      {/* 3. ALTERNATIVE GOVERNMENT PHOTO ID */}
      <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
        {t('sectionGovIdTitle')} <Text style={{ color: colors.danger }}>{t('mandatoryStar')}</Text>
      </Text>

      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
          {t('governmentIdType')} *
        </Text>
        <View style={styles.idTypeRow}>
          {(['pan', 'voter_id', 'passport'] as const).map((idType) => (
            <TouchableOpacity
              key={idType}
              style={[
                styles.idTypeBtn,
                { borderColor: colors.border, backgroundColor: colors.surface },
                govIdType === idType && { borderColor: colors.primary, backgroundColor: colors.primary + '15' },
              ]}
              onPress={() => {
                if (isEditable) {
                  setGovIdType(idType);
                  setGovIdNumber((curr) => normalizeGovIdInput(idType, curr));
                  if (errors.govId) setErrors({ ...errors, govId: undefined });
                }
              }}
              activeOpacity={0.7}
              disabled={!isEditable}
            >
              <Text
                style={[
                  styles.idTypeBtnText,
                  { color: govIdType === idType ? colors.primary : colors.textSecondary },
                  govIdType === idType && { fontWeight: 'bold' },
                ]}
              >
                {idType === 'pan' ? t('panCard') : idType === 'voter_id' ? t('voterId') : t('passport')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FormInput
          label={`${t('governmentIdNumber')} *`}
          placeholder={GOV_ID_RULES[govIdType].placeholder}
          value={govIdNumber}
          onChangeText={(val) => {
            setGovIdNumber(normalizeGovIdInput(govIdType, val));
            if (errors.govId) setErrors({ ...errors, govId: undefined });
          }}
          error={errors.govId}
          maxLength={GOV_ID_RULES[govIdType].maxLength}
          keyboardType={GOV_ID_RULES[govIdType].keyboardType}
          autoCapitalize={GOV_ID_RULES[govIdType].autoCapitalize}
          autoCorrect={false}
          editable={isEditable}
        />
        <Text style={[styles.hint, { color: colors.textSecondary, marginBottom: 12 }]}>
          {govIdType === 'pan'
            ? t('govIdFormatHintPan')
            : govIdType === 'voter_id'
            ? t('govIdFormatHintVoter')
            : t('govIdFormatHintPassport')}
        </Text>

        <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
          {govIdType === 'pan' ? t('panCardPhotoLabel') : govIdType === 'voter_id' ? t('voterIdPhotoLabel') : t('passportPhotoLabel')}
        </Text>

        <View style={styles.docUploadRow}>
          {uploadingTarget === 'govid_front' ? (
            <View style={[styles.docPreviewPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0' }]}>
              <ActivityIndicator color={colors.primary} size="small" />
              <Text style={[styles.uploadingText, { color: colors.textSecondary }]}>{t('uploadingLabel')}</Text>
            </View>
          ) : govIdFrontUrl ? (
            <Image source={{ uri: govIdFrontUrl }} style={styles.docPreviewImage} resizeMode="cover" />
          ) : (
            <View style={[styles.docPreviewPlaceholder, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9' }]}>
              <Text style={{ fontSize: 24 }}>🪪</Text>
              <Text style={[styles.docPlaceholderText, { color: colors.textSecondary }]}>{t('noDocumentPhoto')}</Text>
            </View>
          )}

          {isEditable && (
            <TouchableOpacity
              style={[styles.docUploadBtn, { backgroundColor: govIdFrontUrl ? colors.surface : colors.primary, borderColor: colors.primary }]}
              onPress={() => openSourceSelector('govid_front', t('govIdPhotoLabel'))}
              disabled={uploadingTarget !== null}
            >
              <Text style={[styles.docUploadBtnText, { color: govIdFrontUrl ? colors.primary : '#FFFFFF' }]}>
                {govIdFrontUrl ? t('replaceIdPhotoBtn') : t('uploadIdPhotoBtn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {errors.govIdDoc ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.govIdDoc}</Text> : null}

        {/* LEGAL & ONBOARDING DISCLAIMER */}
        <View style={[styles.disclaimerBox, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9', borderColor: colors.border }]}>
          <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
            ℹ️ {t('verificationDisclaimer')} {t('aadhaarExcludedNote')}
          </Text>
        </View>
      </BaseCard>

      {/* SUBMISSION / RESUBMISSION BUTTON */}
      {isEditable && (
        <PrimaryButton
          title={submitting ? t('loading') : status === 'rejected' ? t('resubmitVerificationBtn') : t('submitVerificationRequest')}
          onPress={handleStartVerification}
          disabled={submitting || uploadingTarget !== null}
          style={styles.submitBtn}
        />
      )}
      {/* DIGILOCKER CONSENT MODAL */}
      <Modal
        visible={showDigiConsentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDigiConsentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? colors.surface : '#FFFFFF' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 24, marginRight: 8 }}>⚡</Text>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('digiLockerConsentTitle')}
              </Text>
            </View>

            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              {t('digiLockerConsentSub')}
            </Text>

            <View style={[styles.consentTermsBox, { backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC', borderColor: colors.border }]}>
              <Text style={[styles.consentTermsHeading, { color: colors.textPrimary }]}>{t('documentsRequestedLabel')}</Text>
              <Text style={[styles.consentTermItem, { color: colors.textPrimary }]}>
                {t('docReqDl')}
              </Text>
              <Text style={[styles.consentTermItem, { color: colors.textPrimary }]}>
                {t('docReqPan')}
              </Text>

              <View style={styles.noAadhaarPill}>
                <Text style={{ fontSize: 11, color: '#15803D', fontWeight: 'bold' }}>
                  {t('noAadhaarStrictPrivacy')}
                </Text>
              </View>

              <Text style={[styles.consentNotice, { color: colors.textSecondary }]}>
                {t('digiLockerConsentNotice')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.consentCheckboxRow}
              onPress={() => setDigiConsentChecked(!digiConsentChecked)}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 20, marginRight: 10 }}>
                {digiConsentChecked ? '☑️' : '⬜'}
              </Text>
              <Text style={[styles.consentCheckboxLabel, { color: colors.textPrimary }]}>
                {t('digiLockerConsentCheckboxLabel')}
              </Text>
            </TouchableOpacity>

            <PrimaryButton
              title={digiActionLoading ? t('loading') : t('proceedDigiLockerBtn')}
              onPress={handleStartDigiLocker}
              disabled={digiActionLoading || !digiConsentChecked}
              style={{ marginTop: 12, marginBottom: 8 }}
            />

            <TouchableOpacity
              onPress={() => setShowDigiConsentModal(false)}
              style={{ paddingVertical: 8, alignItems: 'center' }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{t('cancel') || 'Cancel'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <DigiLockerSandboxModal
        visible={showDigiSandboxModal}
        driverId={getAuth().currentUser?.uid || 'drv_demo'}
        driverName="Driver"
        onClose={() => setShowDigiSandboxModal(false)}
        onSessionCreated={(createdSession) => {
          setDigiSession(createdSession);
        }}
        onAutoFillSample={({ expiryDate, vehicleClasses, session: filledSession }) => {
          setDigiSession(filledSession);
          setDlExpiryDate(expiryDate);
          setDlVehicleClasses(vehicleClasses);
          setErrors((prev) => ({ ...prev, dlExpiry: undefined, dlClasses: undefined }));
          Alert.alert(t('digiSandboxModalTitle'), t('digiSandboxAutoFillAppliedMsg'));
        }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.md },
  statusCard: { alignItems: 'center', paddingVertical: theme.spacing.lg, marginBottom: theme.spacing.md, borderWidth: 1 },
  statusLabel: { fontSize: 13, marginBottom: 4 },
  statusValue: { fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  desc: { fontSize: 13, textAlign: 'center', paddingHorizontal: theme.spacing.md, lineHeight: 18 },
  rejectionCard: { borderWidth: 1.5, padding: theme.spacing.md, marginBottom: theme.spacing.md },
  rejectionTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  rejectionReason: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  rejectionHint: { fontSize: 12, lineHeight: 16 },
  zeroFeeBanner: { borderWidth: 1, padding: theme.spacing.md, marginBottom: theme.spacing.md },
  zeroFeeTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  zeroFeeBody: { fontSize: 12, lineHeight: 17 },
  expiryRow: { flexDirection: 'row', alignItems: 'center' },
  calendarBtn: {
    marginLeft: 8,
    marginTop: 6,
    height: 46,
    width: 46,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleClassRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  vehicleClassChip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  vehicleClassText: { fontSize: 12, fontWeight: '600' },
  sectionHeading: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm, marginTop: theme.spacing.sm },
  photoCard: { borderWidth: 1, padding: theme.spacing.md, marginBottom: theme.spacing.md, alignItems: 'center' },
  card: { borderWidth: 1, padding: theme.spacing.md, marginBottom: theme.spacing.lg },
  photoContainer: { alignItems: 'center', width: '100%' },
  photoPreview: { width: 120, height: 120, borderRadius: 60, marginBottom: 12, borderWidth: 2, borderColor: '#10B981' },
  photoPlaceholder: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#EF4444' },
  noPhotoText: { fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  noPhotoSub: { fontSize: 10, marginTop: 2 },
  uploadingText: { fontSize: 11, marginTop: 6 },
  uploadBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, marginTop: 4 },
  uploadBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  photoRequirementNote: { fontSize: 11, marginTop: 12, lineHeight: 16, width: '100%' },
  inputLabel: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  idTypeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  idTypeBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 6, borderWidth: 1, borderRadius: 6, marginHorizontal: 3, alignItems: 'center' },
  idTypeBtnText: { fontSize: 12, fontWeight: '500' },
  hint: { fontSize: 11, lineHeight: 15 },
  docUploadRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 12 },
  docPreviewPlaceholder: { width: 90, height: 65, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', marginRight: 12 },
  docPlaceholderText: { fontSize: 9, marginTop: 2 },
  docPreviewImage: { width: 90, height: 65, borderRadius: 8, borderWidth: 1.5, borderColor: '#10B981', marginRight: 12 },
  docUploadBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6, borderWidth: 1 },
  docUploadBtnText: { fontSize: 12, fontWeight: 'bold' },
  disclaimerBox: { padding: 10, borderRadius: 6, borderWidth: 1, marginTop: 8 },
  disclaimerText: { fontSize: 11, lineHeight: 16 },
  errorText: { fontSize: 12, marginTop: 4, marginBottom: 6 },
  submitBtn: { marginBottom: theme.spacing.xl },
  digiLockerCard: {
    borderWidth: 1.5,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  digiLockerHeading: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  digiStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  digiLockerDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  digiPrivacyNote: {
    marginBottom: 10,
  },
  integrationNotice: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    marginTop: 4,
  },
  digiLockerBtn: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  digiLockerBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    padding: theme.spacing.md,
  },
  modalContent: {
    borderRadius: theme.radii.standard,
    padding: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  consentTermsBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  consentTermsHeading: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  consentTermItem: {
    fontSize: 12,
    lineHeight: 18,
  },
  noAadhaarPill: {
    backgroundColor: '#DCFCE7',
    padding: 6,
    borderRadius: 6,
    marginVertical: 8,
  },
  consentNotice: {
    fontSize: 11,
    lineHeight: 15,
  },
  consentCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  consentCheckboxLabel: {
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
});