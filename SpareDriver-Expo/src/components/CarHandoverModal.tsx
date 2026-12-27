import React, { useEffect, useState, useRef } from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { appAlert } from '../utils/appDialog';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  CircleDot,
  Circle,
  Lock,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Square,
} from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';
import { MissingItemsHint } from './MissingItemsHint';
import { PreTripHandoverSummary } from './PreTripHandoverSummary';
import { PrimaryButton } from './PrimaryButton';
import { PreTripConditionStatus, PreTripHandover, VehicleEssentialsCheck } from '../types';
import { captureLiveDriverSelfie, promptForHandoverDataUri } from '../utils/handoverPhotoPicker';
import {
  MAX_MARKS_NOTE_LENGTH,
  MAX_PRE_TRIP_PHOTO_BYTES,
  PreTripHandoverDraft,
  getMissingPreTripItems,
  validatePreTripHandoverV25,
} from '../utils/safetySuiteUtils';
import {
  CarHandoverRecord,
  HANDOVER_SLOTS,
  HandoverSlot,
  getHandoverCompletionCount,
  loadCarHandover,
  saveCarHandover,
} from '../utils/trustHandoverUtils';
import { createSubmitLock } from '../utils/submitGuard';

type TFn = (key: string, params?: Record<string, string | number>) => string;

const launchPicker = async (source: 'camera' | 'gallery', t: TFn): Promise<string | null> => {
  try {
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        appAlert(t('permissionRequiredTitle'), t('cameraPermissionRequired'), undefined, { variant: 'warning' });
        return null;
      }
      const result = await ImagePicker.launchCameraAsync({ quality: 0.4 });
      return !result.canceled && result.assets?.length ? result.assets[0].uri : null;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      appAlert(t('permissionRequiredTitle'), t('galleryAccessRequired'), undefined, { variant: 'warning' });
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.4,
    });
    return !result.canceled && result.assets?.length ? result.assets[0].uri : null;
  } catch (err: any) {
    console.warn('Photo picker failed to open:', err?.message);
    appAlert(t('error'), t('couldNotOpenPhotoPicker'), undefined, { variant: 'danger' });
    return null;
  }
};

/** Asks Camera vs Gallery, then resolves with the picked image URI (or null). */
export const promptForPhoto = (t: TFn): Promise<string | null> =>
  new Promise(resolve => {
    appAlert(
      t('carHandover_pickTitle'),
      undefined,
      [
        { text: t('takePhotoBtn'), onPress: () => launchPicker('camera', t).then(resolve) },
        { text: t('chooseFromGalleryBtn'), onPress: () => launchPicker('gallery', t).then(resolve) },
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(null) },
      ],
      { variant: 'confirm', cancelable: true },
    );
  });

const SLOT_LABEL_KEYS: Record<HandoverSlot, string> = {
  front: 'carHandover_slotFront',
  back: 'carHandover_slotBack',
  left: 'carHandover_slotLeft',
  right: 'carHandover_slotRight',
  odometer: 'carHandover_slotOdometer',
};

const formatClock = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export type StartTripHandoverSubmission = PreTripHandoverDraft & { selfieCapturedAt: string };

const CONDITION_OPTIONS: { value: PreTripConditionStatus; labelKey: string }[] = [
  { value: 'no_visible_marks', labelKey: 'ptConditionNone' },
  { value: 'pre_existing_marks', labelKey: 'ptConditionMarks' },
];

const ESSENTIAL_ROWS: { key: keyof VehicleEssentialsCheck; labelKey: string }[] = [
  { key: 'rcInsurancePucPresent', labelKey: 'ptEssentialDocs' },
  { key: 'fastagActive', labelKey: 'ptEssentialFastag' },
  { key: 'spareWheelAndJackPresent', labelKey: 'ptEssentialSpare' },
];

const NO_ESSENTIALS: VehicleEssentialsCheck = {
  rcInsurancePucPresent: false,
  fastagActive: false,
  spareWheelAndJackPresent: false,
};

interface CarHandoverModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  onSaved?: (record: CarHandoverRecord) => void;
  /** The handover already submitted for this booking, shown read-only above the exterior photos. */
  submittedHandover?: PreTripHandover;
  /**
   * Driver start-trip mode: adds the mandatory V2.5 steps. Resolves true once the start request
   * was saved. Exterior photos stay on this device, as they did before.
   */
  onSubmitStart?: (submission: StartTripHandoverSubmission) => Promise<boolean>;
  isOutstation?: boolean;
}

export const CarHandoverModal: React.FC<CarHandoverModalProps> = ({
  visible,
  onClose,
  bookingId,
  onSaved,
  submittedHandover,
  onSubmitStart,
  isOutstation = false,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [photos, setPhotos] = useState<Partial<Record<HandoverSlot, string>>>({});
  const [odometer, setOdometer] = useState('');
  const [lockedAt, setLockedAt] = useState<number | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const handoverLock = useRef(createSubmitLock()).current;
  const isStartFlow = Boolean(onSubmitStart);
  const [capturing, setCapturing] = useState(false);
  const [selfie, setSelfie] = useState<{ uri: string; capturedAt: string } | null>(null);
  const [dashboardUri, setDashboardUri] = useState<string | null>(null);
  const [condition, setCondition] = useState<PreTripConditionStatus | null>(null);
  const [marksNote, setMarksNote] = useState('');
  const [marksPhotoUri, setMarksPhotoUri] = useState<string | null>(null);
  const [essentials, setEssentials] = useState<VehicleEssentialsCheck>(NO_ESSENTIALS);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !bookingId) return undefined;
    let active = true;
    loadCarHandover(bookingId).then(record => {
      if (!active) return;
      setPhotos(record?.photos || {});
      // Trip start needs whole kilometres; older local records may hold decimals.
      setOdometer(String(record?.startOdometerKm || '').split(isStartFlow ? '.' : ' ')[0]);
      setLockedAt(record?.lockedAt);
    });
    return () => {
      active = false;
    };
  }, [visible, bookingId, isStartFlow]);

  const isLocked = Boolean(lockedAt);
  const busy = saving || capturing;
  // The dedicated dashboard photo replaces the old odometer slot at trip start.
  const visibleSlots = isStartFlow ? HANDOVER_SLOTS.filter(slot => slot !== 'odometer') : HANDOVER_SLOTS;

  const capture = async (take: () => Promise<string | null>, onDone: (uri: string) => void) => {
    if (busy) return;
    if (!handoverLock.acquire()) return;
    setCapturing(true);
    try {
      const uri = await take();
      if (uri) {
        onDone(uri);
        setErrorText(null);
      }
    } finally {
      handoverLock.release();
      setCapturing(false);
    }
  };

  const takeSelfie = () =>
    capture(
      () => captureLiveDriverSelfie(t),
      uri => setSelfie({ uri, capturedAt: new Date().toISOString() }),
    );
  const takeDashboard = () =>
    capture(() => promptForHandoverDataUri(t, MAX_PRE_TRIP_PHOTO_BYTES), setDashboardUri);
  const takeMarksPhoto = () =>
    capture(() => promptForHandoverDataUri(t, MAX_PRE_TRIP_PHOTO_BYTES), setMarksPhotoUri);

  const draft: PreTripHandoverDraft = {
    driverStartSelfieUri: selfie?.uri,
    dashboardFuelPhotoUri: dashboardUri,
    startOdometerKm: odometer,
    conditionStatus: condition,
    preExistingMarksNote: marksNote,
    preExistingMarksPhotoUri: marksPhotoUri,
    essentialsCheck: essentials,
  };
  const missing = isStartFlow ? getMissingPreTripItems(draft) : [];
  const isMissing = (...keys: typeof missing) => keys.some((key) => missing.includes(key));
  // The start OTP is checked before this sheet opens, so step 1 is always done here.
  const steps = [
    { labelKey: 'hoStepOtp', done: true },
    { labelKey: 'hoStepSelfie', done: !isMissing('hoMissSelfie') },
    { labelKey: 'hoStepDashboard', done: !isMissing('hoMissDashboard', 'hoMissOdometer') },
    { labelKey: 'hoStepCondition', done: !isMissing('hoMissCondition', 'hoMissMarksNote', 'hoMissDocuments') },
  ];

  const handleSubmitStart = async () => {
    if (!onSubmitStart || busy) return;
    const check = validatePreTripHandoverV25(draft);
    if (!check.ok || !selfie) {
      setErrorText(t(check.ok ? 'ptErrSelfie' : check.errorKey));
      return;
    }
    setErrorText(null);
    if (!handoverLock.acquire()) return;
    setSaving(true);
    try {
      if (!(await onSubmitStart({ ...draft, selfieCapturedAt: selfie.capturedAt }))) return;
      const record = await saveCarHandover(bookingId, {
        photos,
        startOdometerKm: String(check.value.startOdometerKm),
        lockedAt: lockedAt ?? Date.now(),
      });
      if (record) onSaved?.(record);
    } finally {
      handoverLock.release();
      setSaving(false);
    }
  };

  const handleSlotPress = async (slot: HandoverSlot) => {
    if (isLocked) return;
    const uri = await promptForPhoto(t);
    if (uri) {
      setPhotos(prev => ({ ...prev, [slot]: uri }));
    }
  };

  const handleLock = async () => {
    if (saving || isLocked) return;
    if (!handoverLock.acquire()) return;
    setSaving(true);
    const now = Date.now();
    const trimmed = odometer.trim();
    const saved = await saveCarHandover(bookingId, {
      photos,
      lockedAt: now,
      ...(trimmed ? { startOdometerKm: trimmed } : {}),
    });
    handoverLock.release();
    setSaving(false);
    if (!saved) {
      appAlert(t('error'), t('carHandover_saveFailed'), undefined, { variant: 'danger' });
      return;
    }
    setLockedAt(now);
    onSaved?.(saved);
  };

  const hasAnyPhoto = HANDOVER_SLOTS.some(slot => Boolean(photos[slot]));

  const renderChecklist = () => (
    <View style={styles.checklist} testID="pre-trip-checklist">
      {steps.map(({ labelKey, done }, index) => {
        const label = t(labelKey);
        const Mark = done ? CheckCircle2 : Circle;
        const fg = done ? colors.successSoftText : colors.textSecondary;
        return (
          <View
            key={labelKey}
            style={[styles.checkItem, { backgroundColor: done ? colors.successSoft : colors.surfaceSunken }]}
            accessible
            accessibilityLabel={t(done ? 'hoStepDone' : 'hoStepPending', { step: label })}
            testID={`${labelKey}-${done ? 'done' : 'pending'}`}
          >
            <Mark size={16} color={fg} />
            <Text style={[theme.typography.small, styles.flex1, { color: fg }]}>{`${index + 1}. ${label}`}</Text>
          </View>
        );
      })}
    </View>
  );

  const renderStep = (titleKey: string, hintKey?: string) => (
    <View style={styles.stepHeader}>
      <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>{t(titleKey)}</Text>
      {hintKey ? <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{t(hintKey)}</Text> : null}
    </View>
  );

  const renderCapture = (
    uri: string | null | undefined,
    promptKey: string,
    onPress: () => void,
    testID: string,
    Icon = Camera,
  ) => (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={t(uri ? 'carHandover_retake' : promptKey)}
      style={({ pressed }) => [
        styles.captureBox,
        {
          backgroundColor: colors.surfaceSunken,
          borderColor: uri ? colors.success : colors.border,
          opacity: pressed || busy ? 0.75 : 1,
        },
      ]}
      testID={testID}
    >
      {uri ? (
        <>
          <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />
          <View style={[styles.slotFooter, { backgroundColor: colors.surface }]}>
            <RefreshCw size={14} color={colors.primary} />
            <Text style={[theme.typography.label, { color: colors.primary }]}>{t('carHandover_retake')}</Text>
          </View>
        </>
      ) : (
        <View style={styles.emptySlot}>
          <Icon size={26} color={colors.primary} />
          <Text style={[theme.typography.label, styles.center, { color: colors.primary }]}>{t(promptKey)}</Text>
        </View>
      )}
    </Pressable>
  );

  const odometerField = (
    <>
      <Text style={[theme.typography.label, styles.inputLabel, { color: colors.textPrimary }]}>
        {t('carHandover_odometerLabel')}
      </Text>
      <TextInput
        value={odometer}
        onChangeText={text => setOdometer(text.replace(isStartFlow ? /\D/g : /[^\d.]/g, '').slice(0, isStartFlow ? 7 : 9))}
        editable={isStartFlow || !isLocked}
        keyboardType="numeric"
        placeholder={t('carHandover_odometerPlaceholder')}
        placeholderTextColor={colors.inputPlaceholder}
        style={[
          theme.typography.bodyMd,
          theme.tabularNums,
          styles.input,
          { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary },
        ]}
        accessibilityLabel={t('carHandover_odometerLabel')}
        testID="car-handover-odometer"
      />
    </>
  );

  return (
    <BottomSheetModal visible={visible} onClose={onClose} showClose testID="car-handover-modal">
      <SheetScrollView testID="car-handover-scroll">
          <View style={styles.header}>
            <IconBadge icon={isLocked ? ShieldCheck : Camera} tone={isLocked ? 'success' : 'primary'} size="lg" />
            <Text style={[theme.typography.heading, styles.center, { color: colors.textPrimary }]} accessibilityRole="header">
              {t(isStartFlow ? 'ptModalTitle' : 'carHandover_title')}
            </Text>
            <Text style={[theme.typography.bodyMd, styles.center, { color: colors.textSecondary }]}>
              {t(isStartFlow ? 'ptModalSubtitle' : 'carHandover_subtitle')}
            </Text>
            {isLocked && lockedAt ? (
              <View style={[styles.lockedPill, { backgroundColor: colors.successSoft }]}>
                <Lock size={14} color={colors.successSoftText} />
                <Text style={[theme.typography.label, { color: colors.successSoftText }]}>
                  {t('carHandover_lockedAt', { time: formatClock(lockedAt) })}
                </Text>
              </View>
            ) : null}
          </View>

          {submittedHandover ? (
            <View style={styles.block}>
              <PreTripHandoverSummary handover={submittedHandover} />
            </View>
          ) : null}

          {isStartFlow ? (
            <>
              {renderChecklist()}
              {renderStep('ptSelfieTitle', 'ptSelfieHint')}
              {renderCapture(selfie?.uri, 'ptSelfieBtn', takeSelfie, 'pre-trip-selfie', ScanFace)}
              {renderStep('ptDashboardTitle', 'ptDashboardHint')}
              {renderCapture(dashboardUri, 'ptDashboardBtn', takeDashboard, 'pre-trip-dashboard')}
              {odometerField}
              {renderStep('ptExteriorTitle', 'ptExteriorHint')}
            </>
          ) : null}

          <View style={styles.grid}>
            {visibleSlots.map(slot => {
              const uri = photos[slot];
              const label = t(SLOT_LABEL_KEYS[slot]);
              return (
                <Pressable
                  key={slot}
                  onPress={() => handleSlotPress(slot)}
                  disabled={isLocked}
                  accessibilityRole="button"
                  accessibilityLabel={t('carHandover_addPhotoA11y', { label })}
                  style={({ pressed }) => [
                    styles.slot,
                    {
                      backgroundColor: colors.surfaceSunken,
                      borderColor: uri ? colors.success : colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  testID={`car-handover-slot-${slot}`}
                >
                  {uri ? (
                    <>
                      <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />
                      <View style={[styles.checkBadge, { backgroundColor: colors.successSoft }]}>
                        <CheckCircle2 size={16} color={colors.successSoftText} />
                      </View>
                      <View style={[styles.slotFooter, { backgroundColor: colors.surface }]}>
                        <Text style={[theme.typography.small, styles.flex1, { color: colors.textPrimary }]}>
                          {label}
                        </Text>
                        {!isLocked && (
                          <View style={styles.retake}>
                            <RefreshCw size={12} color={colors.primary} />
                            <Text style={[theme.typography.small, { color: colors.primary }]}>{t('carHandover_retake')}</Text>
                          </View>
                        )}
                      </View>
                    </>
                  ) : (
                    <View style={styles.emptySlot}>
                      <Camera size={22} color={colors.textSecondary} />
                      <Text style={[theme.typography.small, styles.center, { color: colors.textSecondary }]}>
                        {label}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {isStartFlow ? (
            <>
              {renderStep('ptConditionTitle')}
              {CONDITION_OPTIONS.map(option => {
                const selected = condition === option.value;
                const Radio = selected ? CircleDot : Circle;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      setCondition(option.value);
                      setErrorText(null);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={[
                      styles.choice,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceSunken,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    testID={`pre-trip-condition-${option.value}`}
                  >
                    <Radio size={20} color={selected ? colors.primarySoftText : colors.textSecondary} />
                    <Text
                      style={[
                        theme.typography.label,
                        styles.flex1,
                        { color: selected ? colors.primarySoftText : colors.textPrimary },
                      ]}
                    >
                      {t(option.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
              {condition === 'pre_existing_marks' ? (
                <>
                  <TextInput
                    value={marksNote}
                    onChangeText={setMarksNote}
                    placeholder={t('ptMarksNotePlaceholder')}
                    placeholderTextColor={colors.inputPlaceholder}
                    maxLength={MAX_MARKS_NOTE_LENGTH}
                    multiline
                    style={[
                      theme.typography.bodyMd,
                      styles.input,
                      styles.noteInput,
                      {
                        backgroundColor: colors.inputBackground,
                        borderColor: colors.border,
                        color: colors.textPrimary,
                      },
                    ]}
                    accessibilityLabel={t('ptMarksNotePlaceholder')}
                    testID="pre-trip-marks-note"
                  />
                  {renderCapture(marksPhotoUri, 'ptMarksPhotoBtn', takeMarksPhoto, 'pre-trip-marks-photo')}
                </>
              ) : null}

              {renderStep('ptEssentialsTitle', 'ptEssentialsHint')}
              {ESSENTIAL_ROWS.map(({ key, labelKey }) => {
                const on = essentials[key];
                const Check = on ? CheckSquare : Square;
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      setEssentials(prev => ({ ...prev, [key]: !prev[key] }));
                      setErrorText(null);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    style={[
                      styles.choice,
                      {
                        backgroundColor: on ? colors.successSoft : colors.surfaceSunken,
                        borderColor: on ? colors.success : colors.border,
                      },
                    ]}
                    testID={`pre-trip-essential-${key}`}
                  >
                    <Check size={20} color={on ? colors.successSoftText : colors.textSecondary} />
                    <Text
                      style={[
                        theme.typography.label,
                        styles.flex1,
                        { color: on ? colors.successSoftText : colors.textPrimary },
                      ]}
                    >
                      {t(labelKey)}
                    </Text>
                    {key === 'fastagActive' && isOutstation ? (
                      <View style={[styles.rowPill, { backgroundColor: colors.accentSoft }]}>
                        <Text style={[theme.typography.micro, { color: colors.accentSoftText }]}>
                          {t('ptFastagHighway')}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}

              {errorText ? (
                <Text
                  style={[theme.typography.label, styles.errorText, { color: colors.danger }]}
                  accessibilityLiveRegion="polite"
                >
                  {errorText}
                </Text>
              ) : null}
              <MissingItemsHint items={missing.map((key) => t(key))} style={styles.missing} testID="pre-trip-missing" />
              <PrimaryButton
                title={t('ptSubmitBtn')}
                onPress={handleSubmitStart}
                icon={ShieldCheck}
                size="lg"
                fullWidth
                disabled={busy || missing.length > 0}
                loading={saving}
                style={styles.submit}
                testID="pre-trip-submit"
              />
            </>
          ) : (
            odometerField
          )}

          {!isStartFlow && !isLocked && (
            <PrimaryButton
              title={t('carHandover_lockSave')}
              onPress={handleLock}
              icon={Lock}
              size="lg"
              fullWidth
              disabled={!hasAnyPhoto}
              loading={saving}
              testID="car-handover-lock"
            />
          )}
      </SheetScrollView>
    </BottomSheetModal>
  );
};

interface CarHandoverRowProps {
  record: CarHandoverRecord | null;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Tappable summary row: "Car Handover Photos" + X/5 or Locked pill. */
export const CarHandoverRow: React.FC<CarHandoverRowProps> = ({ record, onPress, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const count = getHandoverCompletionCount(record);
  const locked = Boolean(record?.lockedAt);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('carHandover_rowLabel')}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
        style,
      ]}
      testID="car-handover-row"
    >
      <IconBadge icon={Camera} tone="primary" size="md" />
      <View style={styles.rowText}>
        <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
          {t('carHandover_rowLabel')}
        </Text>
        <View style={styles.rowMeta}>
          <View style={[styles.rowPill, { backgroundColor: locked ? colors.successSoft : colors.primarySoft }]}>
            {locked && <Lock size={12} color={colors.successSoftText} />}
            <Text style={[theme.typography.small, theme.tabularNums, { color: locked ? colors.successSoftText : colors.primarySoftText }]}>
              {locked ? t('carHandover_lockedPill') : t('carHandover_photoCount', { count })}
            </Text>
          </View>
          <Text style={[theme.typography.small, styles.rowHelper, { color: colors.textSecondary }]}>
            {t('carHandover_title')}
          </Text>
        </View>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  checklist: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  checkItem: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  missing: { marginTop: theme.spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    flexShrink: 1,
    gap: theme.spacing.xs,
  },
  rowMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  rowHelper: {
    flexShrink: 1,
  },
  rowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
  },
  header: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  center: {
    textAlign: 'center',
  },
  flex1: {
    flex: 1,
  },
  lockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  block: { marginBottom: theme.spacing.lg },
  stepHeader: { gap: theme.spacing.xxs, marginBottom: theme.spacing.sm },
  captureBox: {
    height: 170,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  noteInput: { minHeight: 72, textAlignVertical: 'top' },
  errorText: { marginTop: theme.spacing.sm },
  submit: { marginTop: theme.spacing.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  slot: {
    width: '48%',
    height: 120,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
  },
  checkBadge: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    padding: 2,
  },
  slotFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  retake: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
  },
  inputLabel: {
    marginBottom: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
});
