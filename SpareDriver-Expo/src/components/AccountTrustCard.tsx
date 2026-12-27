import React, { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Camera, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { CustomerVerificationService } from '../services/customerVerificationService';
import { theme } from '../theme';
import { CustomerProfile, CustomerReputationSummary } from '../types';
import { appAlert } from '../utils/appDialog';
import {
  CustomerTrustBadge,
  CustomerVerificationDoc,
  MAX_OWNER_DOC_PHOTO_BYTES,
  OwnerDocType,
  TRUSTED_REGULAR_MIN_RATING,
  TRUSTED_REGULAR_MIN_TRIPS,
  evaluateCustomerTrustTiers,
  isValidIndianRegistrationNumber,
} from '../utils/customerTrustUtils';
import { promptForHandoverDataUri } from '../utils/handoverPhotoPicker';
import { AppCard } from './AppCard';
import { BottomSheetModal } from './BottomSheetModal';
import { TRUST_BADGE_META } from './CustomerTrustBadges';
import { FormInput } from './FormInput';
import { IconBadge, IconBadgeTone, resolveTone } from './IconBadge';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { OptionChips } from './OptionChips';
import { PrimaryButton } from './PrimaryButton';

interface AccountTrustCardProps {
  profile: CustomerProfile;
  reputation: CustomerReputationSummary | null;
}

const LEVELS: CustomerTrustBadge[] = ['phone_verified', 'verified_owner', 'trusted_regular'];

/** Profile card for the three customer trust levels, including the optional RC / DL upload. */
export const AccountTrustCard: React.FC<AccountTrustCardProps> = ({ profile, reputation }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [submission, setSubmission] = useState<CustomerVerificationDoc | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [docType, setDocType] = useState<OwnerDocType>('vehicle_rc');
  const [plate, setPlate] = useState('');
  const [plateError, setPlateError] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uid = profile.id;
  const load = useCallback(async () => {
    try {
      setSubmission(await CustomerVerificationService.get(uid));
      setLoaded(true);
    } catch (e) {
      console.warn('Owner verification status not loaded:', e);
    }
  }, [uid]);

  // The badge flag flips when Admin decides, so re-read the submission with it.
  useEffect(() => {
    load();
  }, [load, profile.customerOwnerVerified]);

  const tiers = evaluateCustomerTrustTiers({
    phoneVerified: profile.phoneVerified,
    customerOwnerVerified: profile.customerOwnerVerified,
    completedTripsCount: reputation?.provenTripsCount,
    averageRating: reputation?.averageRating,
  });
  const ownerStatus = tiers.isVerifiedOwner ? 'approved' : submission?.status;

  const handlePickPhoto = async () => {
    const uri = await promptForHandoverDataUri(t, MAX_OWNER_DOC_PHOTO_BYTES);
    if (uri) setPhotoUri(uri);
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setPhotoUri(null);
  };

  const handleSubmit = async () => {
    if (!photoUri || submitting) return;
    if (plate.trim() && !isValidIndianRegistrationNumber(plate)) {
      setPlateError(true);
      return;
    }
    setSubmitting(true);
    try {
      setSubmission(await CustomerVerificationService.submit(uid, { docType, photoUri, vehicleNumber: plate }));
      closeSheet();
    } catch {
      appAlert(t('error'), t('ctSubmitFailed'), undefined, { variant: 'danger' });
    } finally {
      setSubmitting(false);
    }
  };

  const bodyFor: Record<CustomerTrustBadge, string> = {
    phone_verified: t(tiers.phoneVerified ? 'ctPhoneBody' : 'ctPhoneMissing'),
    verified_owner:
      ownerStatus === 'approved'
        ? t('ctOwnerApproved')
        : ownerStatus === 'pending'
        ? t('ctOwnerPending')
        : ownerStatus === 'rejected'
        ? t('ctOwnerRejected', { reason: submission?.rejectionReason || '-' })
        : t('ctOwnerBody'),
    trusted_regular: tiers.isTrustedRegular
      ? t('ctRegularEarned')
      : t('ctRegularBody', {
          trips: Math.min(reputation?.provenTripsCount ?? 0, TRUSTED_REGULAR_MIN_TRIPS),
          minTrips: TRUSTED_REGULAR_MIN_TRIPS,
          rating: reputation?.averageRating ? `${reputation.averageRating.toFixed(1)}/5` : '-',
          minRating: TRUSTED_REGULAR_MIN_RATING.toFixed(1),
        }),
  };

  const pillFor = (badge: CustomerTrustBadge): { label: string; tone: IconBadgeTone } => {
    if (tiers.earnedBadges.includes(badge)) return { label: t('ctPillEarned'), tone: 'success' };
    if (badge === 'verified_owner' && ownerStatus === 'pending') return { label: t('ctPillPending'), tone: 'warning' };
    if (badge === 'verified_owner' && ownerStatus === 'rejected') return { label: t('ctPillRejected'), tone: 'danger' };
    return { label: t('ctPillNotYet'), tone: 'neutral' };
  };

  const canUpload = loaded && (ownerStatus === undefined || ownerStatus === 'rejected');

  const aadhaarNotice = (
    <View style={[styles.notice, { backgroundColor: colors.infoSoft }]}>
      <ShieldCheck size={16} color={colors.infoSoftText} />
      <Text style={[styles.noticeText, { color: colors.infoSoftText }]}>
        {t('ctNoAadhaar')} {t('ctPrivacyNote')}
      </Text>
    </View>
  );

  return (
    <>
      <AppCard variant="elevated" padding="md" testID="account-trust-card">
        {LEVELS.map((badge, index) => {
          const meta = TRUST_BADGE_META[badge];
          const pill = pillFor(badge);
          const { bg, fg } = resolveTone(colors, pill.tone, false);
          return (
            <View
              key={badge}
              style={[styles.level, index > 0 && { borderTopColor: colors.borderSubtle, borderTopWidth: StyleSheet.hairlineWidth }]}
            >
              <IconBadge icon={meta.icon} tone={meta.tone} size="sm" />
              <View style={styles.flex}>
                <Text style={[styles.levelLabel, { color: colors.textSecondary }]}>
                  {t('ctLevel', { level: index + 1 })}
                </Text>
                <Text style={[styles.levelTitle, { color: colors.textPrimary }]}>{t(meta.labelKey)}</Text>
                <Text style={[styles.body, { color: colors.textSecondary }]}>{bodyFor[badge]}</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: bg }]}>
                <Text style={[styles.pillText, { color: fg }]}>{pill.label}</Text>
              </View>
            </View>
          );
        })}
        {canUpload ? (
          <>
            {aadhaarNotice}
            <PrimaryButton
              title={t(ownerStatus === 'rejected' ? 'ctReuploadBtn' : 'ctUploadBtn')}
              variant="outline"
              size="sm"
              fullWidth
              onPress={() => setSheetOpen(true)}
              testID="owner-verification-upload"
            />
          </>
        ) : null}
      </AppCard>

      <BottomSheetModal visible={sheetOpen} onClose={closeSheet} title={t('ctOwner')} subtitle={t('ctOwnerBody')}>
        <SheetScrollView>
          <OptionChips
            label={t('ctDocTypeLabel')}
            options={(['vehicle_rc', 'driving_licence'] as OwnerDocType[]).map((key) => ({
              key,
              label: t(`ctDoc_${key}`),
            }))}
            selected={docType}
            onSelect={setDocType}
          />
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
              resizeMode="contain"
              accessibilityLabel={t(`ctDoc_${docType}`)}
            />
          ) : null}
          <PrimaryButton
            title={t(photoUri ? 'ctChangePhoto' : 'ctAddPhoto')}
            icon={Camera}
            variant="outline"
            fullWidth
            onPress={handlePickPhoto}
            style={styles.photoBtn}
          />
          <FormInput
            label={t('ctPlateOptional')}
            value={plate}
            onChangeText={(text) => {
              setPlate(text);
              setPlateError(false);
            }}
            placeholder="MH 09 AB 1234"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={16}
            error={plateError ? t('garageErrPlate') : undefined}
          />
          {aadhaarNotice}
          <PrimaryButton
            title={t('ctSubmitBtn')}
            onPress={handleSubmit}
            loading={submitting}
            disabled={!photoUri || submitting}
            fullWidth
            testID="owner-verification-submit"
          />
        </SheetScrollView>
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  level: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md, paddingVertical: theme.spacing.md },
  flex: { flex: 1 },
  levelLabel: { ...theme.typography.micro },
  levelTitle: { ...theme.typography.label },
  body: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  pill: { borderRadius: theme.radii.pill, paddingHorizontal: theme.spacing.sm, paddingVertical: 2, maxWidth: '32%' },
  pillText: { ...theme.typography.micro, textAlign: 'center' },
  notice: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  noticeText: { ...theme.typography.small, flex: 1 },
  photo: { width: '100%', height: 200, borderRadius: theme.radii.md, marginBottom: theme.spacing.sm },
  photoBtn: { marginBottom: theme.spacing.md },
});
