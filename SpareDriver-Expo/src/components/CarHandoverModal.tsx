import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { appAlert } from '../utils/appDialog';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CheckCircle2, ChevronRight, Lock, RefreshCw, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import {
  CarHandoverRecord,
  HANDOVER_SLOTS,
  HandoverSlot,
  getHandoverCompletionCount,
  loadCarHandover,
  saveCarHandover,
} from '../utils/trustHandoverUtils';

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
    appAlert(t('error'), err?.message || t('couldNotOpenPhotoPicker'), undefined, { variant: 'danger' });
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

interface CarHandoverModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  onSaved?: (record: CarHandoverRecord) => void;
}

export const CarHandoverModal: React.FC<CarHandoverModalProps> = ({ visible, onClose, bookingId, onSaved }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [photos, setPhotos] = useState<Partial<Record<HandoverSlot, string>>>({});
  const [odometer, setOdometer] = useState('');
  const [lockedAt, setLockedAt] = useState<number | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !bookingId) return undefined;
    let active = true;
    loadCarHandover(bookingId).then(record => {
      if (!active) return;
      setPhotos(record?.photos || {});
      setOdometer(record?.startOdometerKm || '');
      setLockedAt(record?.lockedAt);
    });
    return () => {
      active = false;
    };
  }, [visible, bookingId]);

  const isLocked = Boolean(lockedAt);

  const handleSlotPress = async (slot: HandoverSlot) => {
    if (isLocked) return;
    const uri = await promptForPhoto(t);
    if (uri) {
      setPhotos(prev => ({ ...prev, [slot]: uri }));
    }
  };

  const handleLock = async () => {
    if (saving || isLocked) return;
    setSaving(true);
    const now = Date.now();
    const trimmed = odometer.trim();
    const saved = await saveCarHandover(bookingId, {
      photos,
      lockedAt: now,
      ...(trimmed ? { startOdometerKm: trimmed } : {}),
    });
    setSaving(false);
    if (!saved) {
      appAlert(t('error'), t('carHandover_saveFailed'), undefined, { variant: 'danger' });
      return;
    }
    setLockedAt(now);
    onSaved?.(saved);
  };

  const hasAnyPhoto = HANDOVER_SLOTS.some(slot => Boolean(photos[slot]));

  return (
    <BottomSheetModal visible={visible} onClose={onClose} showClose testID="car-handover-modal">
      <SheetScrollView testID="car-handover-scroll">
          <View style={styles.header}>
            <IconBadge icon={isLocked ? ShieldCheck : Camera} tone={isLocked ? 'success' : 'primary'} size="lg" />
            <Text style={[theme.typography.heading, styles.center, { color: colors.textPrimary }]} accessibilityRole="header">
              {t('carHandover_title')}
            </Text>
            <Text style={[theme.typography.bodyMd, styles.center, { color: colors.textSecondary }]}>
              {t('carHandover_subtitle')}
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

          <View style={styles.grid}>
            {HANDOVER_SLOTS.map(slot => {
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
                        <Text style={[theme.typography.small, styles.flex1, { color: colors.textPrimary }]} numberOfLines={2}>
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
                      <Text style={[theme.typography.small, styles.center, { color: colors.textSecondary }]} numberOfLines={2}>
                        {label}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          <Text style={[theme.typography.label, styles.inputLabel, { color: colors.textPrimary }]}>
            {t('carHandover_odometerLabel')}
          </Text>
          <TextInput
            value={odometer}
            onChangeText={text => setOdometer(text.replace(/[^\d.]/g, '').slice(0, 9))}
            editable={!isLocked}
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

          {!isLocked && (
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
