import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  CircleCheck,
  Clock,
  CreditCard,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Info,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  TriangleAlert,
  UserRound,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge, IconBadgeTone, resolveTone } from '../../components/IconBadge';
import { MissingItemsHint } from '../../components/MissingItemsHint';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FormInput } from '../../components/FormInput';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView, SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { DigiLockerSandboxModal } from '../../components/DigiLockerSandboxModal';
import { DriverService } from '../../services/driverService';
import { StorageService } from '../../services/storageService';
import { UserPrivateService } from '../../services/userPrivateService';
import { DigiLockerService } from '../../services/digilockerService';
import { DriverSummary, DigiLockerSession } from '../../types';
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
import { LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { actionErrorKey } from '../../utils/actionErrorText';
import { isoToPickerDate } from '../../utils/schedulePickerUtils';
import { createSubmitLock } from '../../utils/submitGuard';
import { getTodayIST } from '../../utils/tripDateGateUtils';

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
  const [loadFailed, setLoadFailed] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;

  // DigiLocker integration state
  const [digiSession, setDigiSession] = useState<DigiLockerSession | null>(null);
  const [showDigiConsentModal, setShowDigiConsentModal] = useState(false);
  const [showDigiSandboxModal, setShowDigiSandboxModal] = useState(false);
  const [digiConsentChecked, setDigiConsentChecked] = useState(false);
  const [digiActionLoading, setDigiActionLoading] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    setLoading(true);
    setLoadFailed(false);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      try {
        const [d, identity] = await Promise.all([
          DriverService.getDriverById(uid),
          UserPrivateService.getIdentityNumbers(uid),
        ]);
        // Never fall back to an empty editable form: a verified driver would be asked to start over.
        if (!d) throw new Error('driver profile not readable');
        setProfile(d);
        setStatus(d.verificationStatus || 'unverified');
        if (d.photoUrl) setPhotoUrl(d.photoUrl);
        if (identity.drivingLicenceNumber) setDlNumber(identity.drivingLicenceNumber);
        if (d.dlExpiryDate) setDlExpiryDate(d.dlExpiryDate);
        if (Array.isArray(d.dlVehicleClasses)) setDlVehicleClasses(d.dlVehicleClasses);
        if (d.governmentIdType) setGovIdType(d.governmentIdType);
        if (identity.governmentIdNumber) setGovIdNumber(identity.governmentIdNumber);

        // Hydrate any previously uploaded verification documents
        const docs = await DriverService.getDriverVerificationDocuments(uid, { throwOnError: true });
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
        setLoadFailed(true);
      }
    }
    setLoading(false);
  };

  const handleStartDigiLocker = async () => {
    if (!digiConsentChecked) {
      appAlert(t('consentRequired'), t('digiLockerConsentPrompt'), undefined, { variant: 'warning' });
      return;
    }
    const uid = getAuth().currentUser?.uid;
    if (!uid || !actionLock.acquire()) return;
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
        appAlert(
          t('digiLockerGatewayReadyTitle'),
          t('digiLockerGatewayReadyMsg'), undefined, { variant: 'info' }
        );
      } else {
        appAlert(
          t('digiLockerSessionCreatedTitle'),
          t('digiLockerSessionCreatedMsg'), undefined, { variant: 'success' }
        );
      }
    } catch (e) {
      console.warn('DigiLocker session not started:', e);
      appAlert(t('error'), t('failedInitiateDigiLocker'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setDigiActionLoading(false);
    }
  };

  const handleCancelDigiLocker = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || !digiSession) return;
    try {
      await DigiLockerService.cancelSession(digiSession.sessionId, uid);
      setDigiSession(null);
      appAlert(t('cancelled'), t('digiLockerCancelledMsg'), undefined, { variant: 'info' });
    } catch (e) {
      console.warn('DigiLocker session not cancelled:', e);
      appAlert(t('error'), t('failedCancelSession'), undefined, { variant: 'danger' });
    }
  };

  const openSourceSelector = (target: UploadTarget, label: string) => {
    appAlert(
      t('uploadTargetTitle', { label }),
      t('uploadSourcePrompt'),
      [
        { text: t('takePhotoBtn'), onPress: () => handlePickImage(target, true) },
        { text: t('chooseFromGalleryBtn'), onPress: () => handlePickImage(target, false) },
        { text: t('cancel'), style: 'cancel' },
      ], { variant: 'confirm' }
    );
  };

  const handlePickImage = async (target: UploadTarget, useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (cameraStatus !== 'granted') {
          appAlert(t('permissionRequiredTitle'), t('cameraPermissionRequired'), undefined, { variant: 'warning' });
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
          appAlert(t('permissionRequiredTitle'), t('galleryAccessRequired'), undefined, { variant: 'warning' });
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
      console.warn('Photo picker failed to open:', err?.message);
      appAlert(t('error'), t('couldNotOpenPhotoPicker'), undefined, { variant: 'danger' });
    }
  };

  const processPickedAsset = async (target: UploadTarget, asset: ImagePicker.ImagePickerAsset) => {
    const fileName = asset.fileName || asset.uri.split('/').pop() || 'photo.jpg';
    const validation =
      target === 'portrait'
        ? StorageService.validatePhoto(fileName, asset.fileSize)
        : StorageService.validateDocument(fileName, asset.fileSize);

    if (!validation.valid) {
      appAlert(t('validationErrorTitle'), t('invalidPhotoFormat'), undefined, { variant: 'warning' });
      return;
    }

    const uid = getAuth().currentUser?.uid;
    if (!uid) return;

    setUploadingTarget(target);
    try {
      const imageData = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      const base64BudgetCheck = validateSparkBase64Size(imageData, MAX_SPARK_BASE64_BYTES);
      if (!base64BudgetCheck.valid) {
        appAlert(
          t('error'),
          t('imageTooLargeForUpload'), undefined, { variant: 'warning' }
        );
        return;
      }

      if (target === 'portrait') {
        const storedUrl = await StorageService.uploadDriverPhoto(uid, imageData);
        await DriverService.updateProfile(uid, { photoUrl: storedUrl });
        setPhotoUrl(storedUrl);
        setErrors((prev) => ({ ...prev, photo: undefined }));
        appAlert(t('success'), t('driverPortraitUploaded'), undefined, { variant: 'success' });
      } else if (target === 'dl_front') {
        const res = await StorageService.uploadVerificationDocument(uid, 'driving_licence_front', imageData);
        setDlFrontUrl(res.downloadUrl);
        setDlFrontStoragePath(res.storagePath);
        setErrors((prev) => ({ ...prev, dlDoc: undefined }));
        appAlert(t('success'), t('dlDocUploaded'), undefined, { variant: 'success' });
      } else if (target === 'govid_front') {
        const res = await StorageService.uploadVerificationDocument(uid, 'government_id_front', imageData);
        setGovIdFrontUrl(res.downloadUrl);
        setGovIdFrontStoragePath(res.storagePath);
        setErrors((prev) => ({ ...prev, govIdDoc: undefined }));
        appAlert(t('success'), t('govIdDocUploaded'), undefined, { variant: 'success' });
      }
    } catch (e: any) {
      const msg = String(e?.message || '');
      appAlert(
        t('uploadFailedTitle'),
        msg.includes('SPARK_BASE64_TOO_LARGE') ? t('imageTooLargeForUpload') : t(actionErrorKey(e, 'failedUploadDocument')), undefined, { variant: 'danger' }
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
      appAlert(
        t('missingVerificationReqsTitle'),
        t('missingVerificationReqsMsg'), undefined, { variant: 'warning' }
      );
      return;
    }

    if (!actionLock.acquire()) return;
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
      appAlert(
        t('success'),
        t('verificationSubmittedDesc'), undefined, { variant: 'success' }
      );
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'verificationSubmitError')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setSubmitting(false);
    }
  };

  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (loadFailed) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <LoadFailedState onRetry={loadProfileData} />
      </View>
    );
  }

  const isEditable = status === 'unverified' || status === 'none' || status === 'rejected';

  const statusMeta: { tone: IconBadgeTone; icon: LucideIcon; label: string } =
    status === 'verified'
      ? { tone: 'success', icon: ShieldCheck, label: t('verified') }
      : status === 'pending'
      ? { tone: 'warning', icon: Clock, label: t('pendingVerification') }
      : status === 'rejected'
      ? { tone: 'danger', icon: ShieldAlert, label: t('d6b_statusRejected') }
      : { tone: 'neutral', icon: ShieldQuestion, label: t('d6b_statusNotStarted') };
  const statusPill = resolveTone(colors, statusMeta.tone, false);

  const digiVerified = digiSession?.status === 'verified_pending_admin';
  const digiPill = resolveTone(colors, digiVerified ? 'success' : 'warning', false);

  const renderUploadFrame = (
    target: UploadTarget,
    url: string,
    pickerLabel: string,
    EmptyIcon: LucideIcon,
    emptyTitle: string,
    emptySub: string | null,
    tall: boolean,
  ) => {
    const uploading = uploadingTarget === target;
    const borderColor = url ? colors.success : isEditable ? colors.warning : colors.border;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={!isEditable || uploadingTarget !== null}
        onPress={() => openSourceSelector(target, pickerLabel)}
        accessibilityRole="button"
        accessibilityLabel={pickerLabel}
        style={[
          styles.frame,
          tall ? styles.frameTall : styles.frameShort,
          { borderColor, backgroundColor: colors.surfaceSunken },
        ]}
      >
        {uploading ? (
          <View style={styles.frameInner}>
            <ActivityIndicator color={colors.primary} size={tall ? 'large' : 'small'} />
            <Text style={[styles.frameSub, { color: colors.textSecondary }]}>
              {target === 'portrait' ? t('uploadingPortrait') : t('uploadingLabel')}
            </Text>
          </View>
        ) : url ? (
          <>
            <Image source={{ uri: url }} style={styles.frameImage} resizeMode="cover" />
            <View style={[styles.framePill, { backgroundColor: colors.successSoft }]}>
              <CircleCheck size={12} color={colors.successSoftText} />
              <Text style={[styles.framePillText, { color: colors.successSoftText }]}>{t('d6b_uploaded')}</Text>
            </View>
          </>
        ) : (
          <View style={styles.frameInner}>
            <IconBadge icon={EmptyIcon} tone={isEditable ? 'warning' : 'neutral'} size="lg" />
            <Text style={[styles.frameTitle, { color: colors.textPrimary }]}>{emptyTitle}</Text>
            {emptySub ? (
              <Text style={[styles.frameSub, { color: colors.textSecondary }]}>{emptySub}</Text>
            ) : null}
            <Text style={[styles.frameSub, { color: colors.textSecondary }]}>{t('d6b_notUploaded')}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderUploadActions = (target: UploadTarget) =>
    isEditable ? (
      <View style={styles.actionRow}>
        <PrimaryButton
          title={t('d6b_cameraBtn')}
          icon={Camera}
          variant="outline"
          size="sm"
          onPress={() => handlePickImage(target, true)}
          disabled={uploadingTarget !== null}
          style={styles.actionBtn}
        />
        <PrimaryButton
          title={t('d6b_galleryBtn')}
          icon={ImageIcon}
          variant="outline"
          size="sm"
          onPress={() => handlePickImage(target, false)}
          disabled={uploadingTarget !== null}
          style={styles.actionBtn}
        />
      </View>
    ) : null;

  const renderSectionTitle = (title: string) => (
    <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
      {title} <Text style={{ color: colors.danger }}>{t('mandatoryStar')}</Text>
    </Text>
  );

  const benefits = [t('d6b_benefitInstant'), t('d6b_benefitSecure'), t('d6b_benefitFree')];

  const missingItems = (
    [
      [photoUrl, 'vuMissPortrait'],
      [dlNumber, 'vuMissDl'],
      [dlExpiryDate, 'vuMissExpiry'],
      [dlVehicleClasses.length > 0, 'vuMissClasses'],
      [dlFrontUrl, 'vuMissDlPhoto'],
      [govIdNumber, 'vuMissGovId'],
      [govIdFrontUrl, 'vuMissGovPhoto'],
    ] as const
  )
    .filter(([value]) => !(typeof value === 'string' ? value.trim() : value))
    .map(([, key]) => t(key));

  return (
    <KeyboardAvoidingContainer style={styles.container}>
    <KeyboardAwareScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* VERIFICATION STATUS CARD */}
      <ScreenHero
        icon={statusMeta.icon}
        title={t('identityVerification')}
        subtitle={t('s2VerifyHeroSub')}
        preset="emeraldTrust"
        testID="verification-hero"
      >
        <View style={[styles.pill, styles.pillInline, { backgroundColor: statusPill.bg }]}>
          <Text style={[styles.pillText, { color: statusPill.fg }]}>{statusMeta.label}</Text>
        </View>
        <Text style={[styles.body, { color: colors.textOnTrust, marginTop: theme.spacing.sm }]}>
          {status === 'pending' && t('verificationUnderReview')}
          {status === 'verified' && t('verifiedActiveDesc')}
          {status === 'rejected' && t('rejectedResubmitDesc')}
          {(status === 'unverified' || status === 'none') && t('verificationNotStartedDesc')}
        </Text>
      </ScreenHero>

      {/* REJECTION ALERT BANNER */}
      {status === 'rejected' && profile?.rejectionReason && (
        <View style={[styles.banner, { backgroundColor: colors.dangerSoft }]}>
          <IconBadge icon={TriangleAlert} tone="danger" size="md" solid />
          <View style={styles.flex}>
            <Text style={[styles.bannerTitle, { color: colors.dangerSoftText }]}>{t('adminRejectionNotice')}</Text>
            <Text style={[styles.body, { color: colors.dangerSoftText }]}>
              {t('reasonPrefix', { reason: profile.rejectionReason })}
            </Text>
            <Text style={[styles.small, { color: colors.dangerSoftText, marginTop: theme.spacing.xs }]}>
              {t('rejectedReplaceHint')}
            </Text>
          </View>
        </View>
      )}

      {/* TRUST / ZERO-FEE BANNER */}
      <View style={[styles.banner, { backgroundColor: colors.successSoft }]}>
        <IconBadge icon={ShieldCheck} tone="success" size="md" solid />
        <View style={styles.flex}>
          <Text style={[styles.bannerTitle, { color: colors.successSoftText }]}>{t('zeroFeeVerificationTitle')}</Text>
          <Text style={[styles.body, { color: colors.successSoftText }]}>{t('zeroFeeVerificationBody')}</Text>
          <View style={[styles.pill, styles.pillInline, { backgroundColor: colors.surfaceSunken }]}>
            <Lock size={12} color={colors.textSecondary} />
            <Text style={[styles.pillText, { color: colors.textSecondary }]}>{t('d6b_zeroAadhaarPill')}</Text>
          </View>
        </View>
      </View>

      {/* DIGILOCKER FAST-TRACK CARD */}
      <AppCard variant="elevated" padding="lg" style={styles.block}>
        <View style={styles.row}>
          <IconBadge icon={Zap} tone="primary" size="lg" solid />
          <View style={styles.flex}>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('fastTrackDigiLocker')}</Text>
            <View style={styles.inlineRow}>
              <BadgeCheck size={14} color={colors.primary} />
              <Text style={[styles.small, styles.flex, { color: colors.primary }]}>{t('govtAuthorizedSetu')}</Text>
            </View>
          </View>
          {digiSession?.status ? (
            <View style={[styles.pill, { backgroundColor: digiPill.bg }]}>
              <Text style={[styles.pillText, { color: digiPill.fg }]}>
                {t(`s2Digi_${digiSession.status}`)}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.body, { color: colors.textSecondary, marginTop: theme.spacing.md }]}>
          {t('digiLockerDesc')}
        </Text>

        <View style={styles.benefits}>
          {benefits.map(b => (
            <View key={b} style={styles.inlineRow}>
              <CircleCheck size={16} color={colors.success} />
              <Text style={[styles.body, styles.flex, { color: colors.textPrimary }]}>{b}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.note, { backgroundColor: colors.surfaceSunken }]}>
          <Lock size={14} color={colors.textSecondary} />
          <Text style={[styles.small, styles.flex, { color: colors.textSecondary }]}>
            {t('digiLockerPrivacyGuarantee')}
          </Text>
        </View>

        {digiSession?.status === 'awaiting_credentials' ? (
          <View style={[styles.infoBox, { backgroundColor: colors.infoSoft }]}>
            <Text style={[styles.label, { color: colors.infoSoftText }]}>{t('integrationScaffoldingActive')}</Text>
            <Text style={[styles.small, { color: colors.infoSoftText, marginTop: theme.spacing.xxs }]}>
              {t('integrationScaffoldingDesc')}
            </Text>
            <PrimaryButton
              title={t('resetSessionBtn')}
              icon={RotateCcw}
              variant="ghost"
              size="sm"
              onPress={handleCancelDigiLocker}
              style={styles.alignStart}
              textStyle={{ color: colors.danger }}
            />
          </View>
        ) : digiSession?.status === 'expired' ? (
          <View style={styles.ctaWrap}>
            <Text style={[styles.small, { color: colors.danger, marginBottom: theme.spacing.sm }]}>
              {t('digiLockerExpiredDesc')}
            </Text>
            <PrimaryButton
              title={t('retryDigiLockerBtn')}
              icon={RotateCcw}
              onPress={() => setShowDigiConsentModal(true)}
              fullWidth
            />
          </View>
        ) : (
          <PrimaryButton
            title={t('verifyWithDigiLockerBtn')}
            icon={ShieldCheck}
            onPress={() => setShowDigiConsentModal(true)}
            fullWidth
            style={styles.ctaWrap}
          />
        )}

        <PrimaryButton
          title={t('tryDigiSandboxDemoBtn')}
          icon={FlaskConical}
          variant="outline"
          onPress={() => setShowDigiSandboxModal(true)}
          fullWidth
          style={{ marginTop: theme.spacing.sm }}
        />
        <Text style={[styles.small, styles.centerText, { color: colors.textSecondary, marginTop: theme.spacing.sm }]}>
          {t('digiSandboxPermanentBadge')}
        </Text>
      </AppCard>

      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{t('d6b_manualUploadTitle')}</Text>

      {/* 1. DRIVER PORTRAIT */}
      {renderSectionTitle(t('sectionPortraitTitle'))}
      <AppCard variant="outlined" padding="md" style={styles.block}>
        {renderUploadFrame(
          'portrait',
          photoUrl,
          t('driverPortraitLabel'),
          UserRound,
          t('noPortraitUploaded'),
          t('clearFrontPortraitMax5'),
          true,
        )}
        {renderUploadActions('portrait')}
        {errors.photo ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.photo}</Text> : null}
        <Text style={[styles.small, { color: colors.textSecondary, marginTop: theme.spacing.sm }]}>
          {t('portraitRequirementNote')}
        </Text>
      </AppCard>

      {/* 2. COMMERCIAL DRIVING LICENCE */}
      {renderSectionTitle(t('sectionCommercialDlTitle'))}
      <AppCard variant="outlined" padding="md" style={styles.block}>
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
        <Text style={[styles.small, { color: colors.textSecondary, marginBottom: theme.spacing.md }]}>
          {t('dlFormatHint')}
        </Text>

        <View style={styles.expiryRow}>
          <View style={styles.flex}>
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
              style={[styles.calendarBtn, { backgroundColor: colors.primarySoft }]}
              onPress={() => setShowExpiryPicker(true)}
              accessibilityLabel={t('dlExpiryDate')}
              hitSlop={theme.hitSlop}
            >
              <CalendarDays size={22} color={colors.primarySoftText} />
            </TouchableOpacity>
          )}
        </View>
        {showExpiryPicker && (
          <DateTimePicker
            value={isoToPickerDate(dlExpiryDate || getTodayIST())}
            mode="date"
            display="default"
            minimumDate={isoToPickerDate(getTodayIST())}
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
              <View style={[styles.note, { backgroundColor: colors.warningSoft, marginBottom: theme.spacing.md }]}>
                <TriangleAlert size={14} color={colors.warningSoftText} />
                <Text style={[styles.small, styles.flex, { color: colors.warningSoftText }]}>
                  {t('dlExpiringSoonNotice')}
                </Text>
              </View>
            );
          }
          return null;
        })()}

        <Text style={[styles.label, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
          {t('dlVehicleClassesLabel')} *
        </Text>
        <View style={styles.chipRow}>
          {DL_VEHICLE_CLASSES.map((cls) => {
            const selected = dlVehicleClasses.includes(cls);
            return (
              <TouchableOpacity
                key={cls}
                style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surfaceSunken }]}
                onPress={() => toggleVehicleClass(cls)}
                disabled={!isEditable}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
              >
                {selected ? <Check size={14} color={colors.textOnPrimary} /> : null}
                <Text style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.textOnSurface }]}>
                  {cls}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.small, { color: colors.textSecondary, marginBottom: errors.dlClasses ? theme.spacing.xs : theme.spacing.md }]}>
          {t('dlVehicleClassesHint')}
        </Text>
        {errors.dlClasses ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.dlClasses}</Text> : null}

        <Text style={[styles.label, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
          {t('dlFrontPhotoLabel')}
        </Text>
        {renderUploadFrame('dl_front', dlFrontUrl, t('dlPhotoLabel'), FileText, t('noDocumentPhoto'), null, false)}
        {renderUploadActions('dl_front')}
        {errors.dlDoc ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.dlDoc}</Text> : null}
      </AppCard>

      {/* 3. GOVERNMENT PHOTO ID */}
      {renderSectionTitle(t('sectionGovIdTitle'))}
      <AppCard variant="outlined" padding="md" style={styles.block}>
        <Text style={[styles.label, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
          {t('governmentIdType')} *
        </Text>
        <View style={styles.chipRow}>
          {(['pan', 'voter_id', 'passport'] as const).map((idType) => {
            const selected = govIdType === idType;
            return (
              <TouchableOpacity
                key={idType}
                style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surfaceSunken }]}
                onPress={() => {
                  if (isEditable) {
                    setGovIdType(idType);
                    setGovIdNumber((curr) => normalizeGovIdInput(idType, curr));
                    if (errors.govId) setErrors({ ...errors, govId: undefined });
                  }
                }}
                activeOpacity={0.7}
                disabled={!isEditable}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.textOnSurface }]}>
                  {idType === 'pan' ? t('panCard') : idType === 'voter_id' ? t('voterId') : t('passport')}
                </Text>
              </TouchableOpacity>
            );
          })}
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
        <Text style={[styles.small, { color: colors.textSecondary, marginBottom: theme.spacing.md }]}>
          {govIdType === 'pan'
            ? t('govIdFormatHintPan')
            : govIdType === 'voter_id'
            ? t('govIdFormatHintVoter')
            : t('govIdFormatHintPassport')}
        </Text>

        <Text style={[styles.label, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
          {govIdType === 'pan' ? t('panCardPhotoLabel') : govIdType === 'voter_id' ? t('voterIdPhotoLabel') : t('passportPhotoLabel')}
        </Text>
        {renderUploadFrame('govid_front', govIdFrontUrl, t('govIdPhotoLabel'), CreditCard, t('noDocumentPhoto'), null, false)}
        {renderUploadActions('govid_front')}
        {errors.govIdDoc ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.govIdDoc}</Text> : null}

        <View style={[styles.note, { backgroundColor: colors.surfaceSunken, marginTop: theme.spacing.md }]}>
          <Info size={14} color={colors.textSecondary} />
          <Text style={[styles.small, styles.flex, { color: colors.textSecondary }]}>
            {t('verificationDisclaimer')} {t('aadhaarExcludedNote')}
          </Text>
        </View>
      </AppCard>

      {/* SUBMISSION / RESUBMISSION */}
      {isEditable && <MissingItemsHint items={missingItems} style={styles.block} testID="verification-missing" />}
      {isEditable && (
        <PrimaryButton
          title={status === 'rejected' ? t('resubmitVerificationBtn') : t('submitVerificationRequest')}
          icon={BadgeCheck}
          onPress={handleStartVerification}
          loading={submitting}
          disabled={submitting || uploadingTarget !== null}
          size="lg"
          fullWidth
          style={styles.submitBtn}
        />
      )}

      {/* DIGILOCKER CONSENT SHEET */}
      <BottomSheetModal
        visible={showDigiConsentModal}
        onClose={() => setShowDigiConsentModal(false)}
        title={t('digiLockerConsentTitle')}
        subtitle={t('digiLockerConsentSub')}
      >
        <SheetScrollView>
        <View style={[styles.consentBox, { backgroundColor: colors.surfaceSunken }]}>
          <Text style={[styles.label, { color: colors.textPrimary, marginBottom: theme.spacing.sm }]}>
            {t('documentsRequestedLabel')}
          </Text>
          <View style={styles.inlineRow}>
            <FileText size={16} color={colors.textSecondary} />
            <Text style={[styles.body, styles.flex, { color: colors.textPrimary }]}>{t('docReqDl')}</Text>
          </View>
          <View style={[styles.inlineRow, { marginTop: theme.spacing.xs }]}>
            <CreditCard size={16} color={colors.textSecondary} />
            <Text style={[styles.body, styles.flex, { color: colors.textPrimary }]}>{t('docReqPan')}</Text>
          </View>
          <View style={[styles.pill, styles.pillInline, { backgroundColor: colors.successSoft }]}>
            <Lock size={12} color={colors.successSoftText} />
            <Text style={[styles.pillText, { color: colors.successSoftText }]}>{t('noAadhaarStrictPrivacy')}</Text>
          </View>
          <Text style={[styles.small, { color: colors.textSecondary, marginTop: theme.spacing.sm }]}>
            {t('digiLockerConsentNotice')}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setDigiConsentChecked(!digiConsentChecked)}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: digiConsentChecked }}
        >
          <View
            style={[
              styles.checkbox,
              digiConsentChecked
                ? { backgroundColor: colors.primary, borderColor: colors.primary }
                : { borderColor: colors.borderStrong },
            ]}
          >
            {digiConsentChecked ? <Check size={16} color={colors.textOnPrimary} /> : null}
          </View>
          <Text style={[styles.body, styles.flex, { color: colors.textPrimary }]}>
            {t('digiLockerConsentCheckboxLabel')}
          </Text>
        </TouchableOpacity>

        <PrimaryButton
          title={t('proceedDigiLockerBtn')}
          icon={ShieldCheck}
          onPress={handleStartDigiLocker}
          loading={digiActionLoading}
          disabled={digiActionLoading || !digiConsentChecked}
          fullWidth
          style={{ marginTop: theme.spacing.md }}
        />
        <PrimaryButton
          title={t('cancel')}
          variant="ghost"
          onPress={() => setShowDigiConsentModal(false)}
          fullWidth
          style={{ marginTop: theme.spacing.xs }}
        />
        </SheetScrollView>
      </BottomSheetModal>

      <DigiLockerSandboxModal
        visible={showDigiSandboxModal}
        driverId={getAuth().currentUser?.uid || 'drv_demo'}
        driverName={profile?.name || t('driverLabel')}
        onClose={() => setShowDigiSandboxModal(false)}
        onSessionCreated={(createdSession) => {
          setDigiSession(createdSession);
        }}
        onAutoFillSample={({ expiryDate, vehicleClasses, session: filledSession }) => {
          setDigiSession(filledSession);
          setDlExpiryDate(expiryDate);
          setDlVehicleClasses(vehicleClasses);
          setErrors((prev) => ({ ...prev, dlExpiry: undefined, dlClasses: undefined }));
          appAlert(t('digiSandboxModalTitle'), t('digiSandboxAutoFillAppliedMsg'), undefined, { variant: 'success' });
        }}
      />
    </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  flex: { flex: 1 },
  block: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  heading: { ...theme.typography.heading },
  body: { ...theme.typography.bodyMd },
  small: { ...theme.typography.small },
  label: { ...theme.typography.label },
  centerText: { textAlign: 'center' },
  alignStart: { alignSelf: 'flex-start', marginTop: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  pillInline: { alignSelf: 'flex-start', marginTop: theme.spacing.sm },
  pillText: { ...theme.typography.micro },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    marginBottom: theme.spacing.md,
  },
  bannerTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.xxs },
  benefits: { gap: theme.spacing.sm, marginTop: theme.spacing.md },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  infoBox: { padding: theme.spacing.md, borderRadius: theme.radii.md, marginTop: theme.spacing.md },
  ctaWrap: { marginTop: theme.spacing.md },
  groupLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  sectionHeading: { ...theme.typography.subheading, marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },
  frame: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameTall: { height: 220 },
  frameShort: { height: 160 },
  frameInner: { alignItems: 'center', paddingHorizontal: theme.spacing.md, gap: theme.spacing.xs },
  frameImage: { width: '100%', height: '100%' },
  frameTitle: { ...theme.typography.label, textAlign: 'center', marginTop: theme.spacing.xs },
  frameSub: { ...theme.typography.small, textAlign: 'center' },
  framePill: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  framePillText: { ...theme.typography.micro },
  actionRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  actionBtn: { flex: 1 },
  errorText: { ...theme.typography.small, marginTop: theme.spacing.xs },
  expiryRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  calendarBtn: {
    width: theme.minTouch,
    height: theme.minTouch,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
  },
  chipText: { ...theme.typography.label },
  submitBtn: { marginTop: theme.spacing.sm },
  consentBox: { padding: theme.spacing.md, borderRadius: theme.radii.md },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginTop: theme.spacing.md },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: theme.radii.sm / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
