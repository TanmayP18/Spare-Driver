import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { Camera, CheckCircle2, Gauge, Plus, Trash2 } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { appAlert } from '../utils/appDialog';
import { promptForHandoverDataUri } from '../utils/handoverPhotoPicker';
import {
  MAX_EXTERIOR_PHOTOS,
  validateEndOdometer,
} from '../utils/postTripHandoverUtils';
import { CarDropDetails, BookingMode, PreTripHandover } from '../types';
import { getMissingCarDropItems, validateCarDropPostTripSubmission } from '../utils/bookingModeUtils';
import { BottomSheetModal } from './BottomSheetModal';
import { DashboardComparison } from './DashboardComparison';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { MissingItemsHint } from './MissingItemsHint';
import { PrimaryButton } from './PrimaryButton';

export interface PostTripHandoverSubmission {
  endOdometerKm: number;
  odometerPhotoUri: string;
  exteriorPhotoUris: string[];
  driverNote?: string;
  /** Tolls or parking the driver paid for the customer, in whole rupees. */
  tollOrExtraCharges?: number;
  dropoffOtpEntered?: string;
  parkingProofPhotoUri?: string;
}

interface PostTripHandoverModalProps {
  visible: boolean;
  onClose: () => void;
  startOdometerKm?: number | null;
  /** Absent on trips started before V2.5; the comparison is then hidden. */
  preTripHandover?: PreTripHandover;
  bookingMode?: BookingMode;
  carDropDetails?: CarDropDetails;
  expectedDropoffOtp?: string;
  submitting?: boolean;
  onSubmit: (payload: PostTripHandoverSubmission) => Promise<void> | void;
}

export const PostTripHandoverModal: React.FC<PostTripHandoverModalProps> = ({
  visible,
  onClose,
  startOdometerKm,
  preTripHandover,
  bookingMode = 'self',
  carDropDetails,
  expectedDropoffOtp,
  submitting = false,
  onSubmit,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [endOdoText, setEndOdoText] = useState('');
  const [odoPhotoUri, setOdoPhotoUri] = useState<string | null>(null);
  const [exteriorUris, setExteriorUris] = useState<string[]>([]);
  const [parkingProofUri, setParkingProofUri] = useState<string | null>(null);
  const [dropoffOtpText, setDropoffOtpText] = useState('');
  const [note, setNote] = useState('');
  const [tollsText, setTollsText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isCarDrop = bookingMode === 'car_drop' && Boolean(carDropDetails);

  useEffect(() => {
    if (visible) {
      setEndOdoText('');
      setOdoPhotoUri(null);
      setExteriorUris([]);
      setParkingProofUri(null);
      setDropoffOtpText('');
      setNote('');
      setTollsText('');
      setErrorMsg(null);
    }
  }, [visible]);

  const hasStart =
    typeof startOdometerKm === 'number' && Number.isFinite(startOdometerKm) && startOdometerKm >= 0;

  const liveValidation = endOdoText.trim()
    ? validateEndOdometer(endOdoText, startOdometerKm)
    : null;

  const missing = [
    ...(liveValidation?.ok ? [] : [t('hoMissEndOdo')]),
    ...(odoPhotoUri ? [] : [t('hoMissEndPhoto')]),
    ...(isCarDrop && carDropDetails
      ? getMissingCarDropItems({
          carDropDetails,
          enteredDropoffOtp: dropoffOtpText,
          exteriorPhotoCount: exteriorUris.length,
          parkingProofPhotoUri: parkingProofUri,
        }).map((m) => t(m.key, 'count' in m ? { count: m.count } : undefined))
      : []),
  ];

  const handlePickOdoPhoto = async () => {
    const uri = await promptForHandoverDataUri(t);
    if (uri) {
      setOdoPhotoUri(uri);
      setErrorMsg(null);
    }
  };

  const handleAddExteriorPhoto = async () => {
    if (exteriorUris.length >= MAX_EXTERIOR_PHOTOS) return;
    const uri = await promptForHandoverDataUri(t);
    if (uri) {
      setExteriorUris((prev) => [...prev, uri].slice(0, MAX_EXTERIOR_PHOTOS));
    }
  };

  const handleRemoveExterior = (index: number) => {
    setExteriorUris((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const check = validateEndOdometer(endOdoText, startOdometerKm);
    if (!check.ok) {
      setErrorMsg(
        t(check.errorKey, hasStart ? { start: Math.round(startOdometerKm!) } : undefined)
      );
      return;
    }
    if (!odoPhotoUri) {
      setErrorMsg(t('handoverErrPhotoRequired'));
      appAlert(t('handoverPhotoRequiredTitle'), t('handoverErrPhotoRequired'), undefined, {
        variant: 'warning',
      });
      return;
    }
    const tolls = Number(tollsText || 0);
    if (!Number.isSafeInteger(tolls)) {
      setErrorMsg(t('invalidTollsError'));
      return;
    }
    if (isCarDrop && carDropDetails) {
      const cdCheck = validateCarDropPostTripSubmission({
        carDropDetails,
        enteredDropoffOtp: dropoffOtpText,
        expectedDropoffOtp,
        odometerPhotoUri: odoPhotoUri,
        exteriorPhotoUris: exteriorUris,
        parkingProofPhotoUri: parkingProofUri,
      });
      if (!cdCheck.ok && cdCheck.errorKey) {
        setErrorMsg(t(cdCheck.errorKey));
        appAlert(t('modeCarDropLabel'), t(cdCheck.errorKey), undefined, { variant: 'warning' });
        return;
      }
    }
    setErrorMsg(null);
    await onSubmit({
      endOdometerKm: check.value,
      odometerPhotoUri: odoPhotoUri,
      exteriorPhotoUris: exteriorUris,
      ...(tolls > 0 ? { tollOrExtraCharges: tolls } : {}),
      ...(note.trim() ? { driverNote: note.trim().slice(0, 200) } : {}),
      ...(isCarDrop && carDropDetails?.dropoffHandoverType === 'receiver'
        ? { dropoffOtpEntered: dropoffOtpText.trim() }
        : {}),
      ...(isCarDrop && parkingProofUri ? { parkingProofPhotoUri: parkingProofUri } : {}),
    });
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} showClose testID="post-trip-handover-modal">
      <SheetScrollView>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t('handoverModalTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('handoverModalSubtitle')}
        </Text>

        {hasStart && (
          <View
            style={[
              styles.startInfoBox,
              { backgroundColor: colors.infoSoft, borderColor: colors.info },
            ]}
          >
            <Gauge size={16} color={colors.infoSoftText} />
            <Text style={[styles.startInfoText, { color: colors.infoSoftText }]}>
              {t('handoverLockedStartLabel', { km: Math.round(startOdometerKm!) })}
            </Text>
          </View>
        )}

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
          {t('handoverEndOdoLabel')}
        </Text>
        <TextInput
          testID="handover-end-odo-input"
          value={endOdoText}
          onChangeText={(txt) => {
            setEndOdoText(txt.replace(/[^\d]/g, ''));
            setErrorMsg(null);
          }}
          keyboardType="number-pad"
          placeholder={t('handoverEndOdoPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surfaceTinted,
              borderColor: errorMsg ? colors.danger : colors.border,
            },
          ]}
        />
        {liveValidation?.ok && liveValidation.distanceDrivenKm !== null ? (
          <Text style={[styles.helperOk, { color: colors.successSoftText }]}>
            {t('handoverDistancePreview', { km: liveValidation.distanceDrivenKm })}
          </Text>
        ) : liveValidation && !liveValidation.ok ? (
          <Text style={[styles.helperErr, { color: colors.danger }]}>
            {t(liveValidation.errorKey, hasStart ? { start: Math.round(startOdometerKm!) } : undefined)}
          </Text>
        ) : null}

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
          {t('handoverOdoPhotoLabel')}
        </Text>
        <TouchableOpacity
          testID="handover-odo-photo-btn"
          onPress={handlePickOdoPhoto}
          activeOpacity={0.85}
          style={[
            styles.photoBox,
            {
              backgroundColor: colors.surfaceTinted,
              borderColor: odoPhotoUri ? colors.success : colors.border,
            },
          ]}
        >
          {odoPhotoUri ? (
            <View style={styles.photoPreviewWrap}>
              <Image source={{ uri: odoPhotoUri }} style={styles.photoPreview} />
              <View style={[styles.photoBadge, { backgroundColor: colors.successSoft }]}>
                <CheckCircle2 size={14} color={colors.successSoftText} />
                <Text style={[styles.photoBadgeText, { color: colors.successSoftText }]}>
                  {t('handoverPhotoRetake')}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.photoEmpty}>
              <Camera size={24} color={colors.primary} />
              <Text style={[styles.photoEmptyText, { color: colors.primary }]}>
                {t('handoverTapToCaptureOdo')}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {preTripHandover ? (
          <View style={styles.comparison}>
            <DashboardComparison
              preTripHandover={preTripHandover}
              endPhotoUri={odoPhotoUri}
              endOdometerKm={liveValidation?.ok ? liveValidation.value : null}
            />
          </View>
        ) : null}

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
          {isCarDrop && carDropDetails?.dropoffHandoverType === 'receiver'
            ? t('handoverExteriorCarDropReceiverLabel', { max: MAX_EXTERIOR_PHOTOS })
            : isCarDrop && carDropDetails?.dropoffHandoverType === 'park_at_drop'
            ? t('handoverExteriorCarDropParkLabel', { max: MAX_EXTERIOR_PHOTOS })
            : t('handoverExteriorOptionalLabel', { max: MAX_EXTERIOR_PHOTOS })}
        </Text>
        <View style={styles.extRow}>
          {exteriorUris.map((uri, idx) => (
            <View key={`ext-${idx}`} style={styles.extThumbWrap}>
              <Image source={{ uri }} style={styles.extThumb} />
              <TouchableOpacity
                onPress={() => handleRemoveExterior(idx)}
                style={[styles.extRemove, { backgroundColor: colors.danger }]}
                accessibilityLabel={t('handoverRemovePhoto')}
              >
                <Trash2 size={12} color={colors.textOnDanger} />
              </TouchableOpacity>
            </View>
          ))}
          {exteriorUris.length < MAX_EXTERIOR_PHOTOS && (
            <TouchableOpacity
              onPress={handleAddExteriorPhoto}
              style={[
                styles.extAddBtn,
                { backgroundColor: colors.surfaceTinted, borderColor: colors.border },
              ]}
            >
              <Plus size={18} color={colors.textSecondary} />
              <Text style={[styles.extAddText, { color: colors.textSecondary }]}>
                {t('handoverAddPhoto')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isCarDrop && carDropDetails?.dropoffHandoverType === 'receiver' && (
          <>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
              {t('modeDropoffOtpInputLabel')}
            </Text>
            <TextInput
              testID="cardrop-dropoff-otp-input"
              value={dropoffOtpText}
              onChangeText={(txt) => setDropoffOtpText(txt.replace(/[^\d]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
              ]}
            />
          </>
        )}

        {isCarDrop && carDropDetails?.dropoffHandoverType === 'park_at_drop' && (
          <>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
              {t('modeParkingProofLabel')}
            </Text>
            <TouchableOpacity
              testID="cardrop-parking-proof-btn"
              onPress={async () => {
                const uri = await promptForHandoverDataUri(t);
                if (uri) setParkingProofUri(uri);
              }}
              style={[
                styles.photoBox,
                {
                  backgroundColor: colors.surfaceTinted,
                  borderColor: parkingProofUri ? colors.success : colors.border,
                  marginBottom: theme.spacing.xs,
                },
              ]}
            >
              {parkingProofUri ? (
                <Image source={{ uri: parkingProofUri }} style={styles.photoPreview} />
              ) : (
                <View style={styles.photoEmpty}>
                  <Camera size={22} color={colors.primary} />
                  <Text style={[styles.photoEmptyText, { color: colors.primary }]}>
                    {t('modeTapParkingProof')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </>
        )}

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{t('tollsExtrasLabel')}</Text>
        <TextInput
          testID="handover-tolls-input"
          value={tollsText}
          onChangeText={(txt) => setTollsText(txt.replace(/[^\d]/g, '').slice(0, 6))}
          keyboardType="number-pad"
          placeholder={t('tollsExtrasPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('tollsExtrasLabel')}
          style={[
            styles.input,
            { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
          ]}
        />
        <Text style={[styles.helperOk, { color: colors.textSecondary }]}>{t('s2TollsHint')}</Text>

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
          {t('handoverDriverNoteLabel')}
        </Text>
        <TextInput
          value={note}
          onChangeText={(txt) => setNote(txt.slice(0, 200))}
          placeholder={t('handoverDriverNotePlaceholder')}
          placeholderTextColor={colors.textSecondary}
          maxLength={200}
          multiline
          style={[
            styles.input,
            styles.noteInput,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surfaceTinted,
              borderColor: colors.border,
            },
          ]}
        />

        {errorMsg ? (
          <Text style={[styles.errorBanner, { color: colors.danger }]}>{errorMsg}</Text>
        ) : null}

        <MissingItemsHint items={missing} style={styles.missing} testID="post-trip-missing" />
        <PrimaryButton
          title={t('handoverSubmitCompletionBtn')}
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting || missing.length > 0}
          fullWidth
          testID="post-trip-submit"
          style={styles.submitBtn}
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  title: { ...theme.typography.heading, marginBottom: 4 },
  subtitle: { ...theme.typography.small, marginBottom: theme.spacing.md },
  startInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: theme.spacing.sm,
  },
  missing: { marginTop: theme.spacing.md },
  comparison: { marginTop: theme.spacing.md },
  startInfoText: { ...theme.typography.small, fontWeight: '600', flex: 1 },
  fieldLabel: { ...theme.typography.small, fontWeight: '700', marginTop: theme.spacing.sm, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    ...theme.typography.body,
  },
  noteInput: { minHeight: 64, textAlignVertical: 'top' },
  helperOk: { ...theme.typography.micro, fontWeight: '600', marginTop: 4 },
  helperErr: { ...theme.typography.micro, fontWeight: '600', marginTop: 4 },
  photoBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    minHeight: 112,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoEmpty: { alignItems: 'center', gap: 6, padding: theme.spacing.md },
  photoEmptyText: { ...theme.typography.small, fontWeight: '600' },
  photoPreviewWrap: { width: '100%', height: 150, position: 'relative' },
  photoPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
  },
  photoBadgeText: { ...theme.typography.micro, fontWeight: '700' },
  extRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: 4 },
  extThumbWrap: { width: 76, height: 76, borderRadius: theme.radii.md, overflow: 'hidden', position: 'relative' },
  extThumb: { width: '100%', height: '100%', resizeMode: 'cover' },
  extRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extAddBtn: {
    width: 76,
    height: 76,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  extAddText: { ...theme.typography.micro, textAlign: 'center' },
  errorBanner: { ...theme.typography.small, fontWeight: '600', marginTop: theme.spacing.sm },
  submitBtn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
});
