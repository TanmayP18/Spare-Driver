import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { AlertTriangle, Camera, CheckCircle2, Clock, Gauge, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PostTripHandover, PreTripHandover } from '../types';
import { resolvePostTripHandoverState } from '../utils/postTripHandoverUtils';
import { promptForHandoverDataUri } from '../utils/handoverPhotoPicker';
import { appAlert } from '../utils/appDialog';
import { AppCard } from './AppCard';
import { DashboardComparison } from './DashboardComparison';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';

interface PostTripSignOffCardProps {
  handover: PostTripHandover;
  /** Absent on trips started before V2.5; only the ending photo is then shown. */
  preTripHandover?: PreTripHandover;
  role: 'customer' | 'driver';
  canCustomerAct: boolean;
  actionBlockedReason?: string | null;
  submitting?: boolean;
  onConfirmOk?: () => Promise<void> | void;
  onReportIssue?: (note: string, photoUri?: string) => Promise<void> | void;
  style?: object;
}

export const PostTripSignOffCard: React.FC<PostTripSignOffCardProps> = ({
  handover,
  preTripHandover,
  role,
  canCustomerAct,
  actionBlockedReason,
  submitting = false,
  onConfirmOk,
  onReportIssue,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [issueMode, setIssueMode] = useState(false);
  const [issueNote, setIssueNote] = useState('');
  const [issuePhoto, setIssuePhoto] = useState<string | null>(null);

  const resolved = resolvePostTripHandoverState(handover);
  const hasStart =
    typeof handover.startOdometerKm === 'number' && Number.isFinite(handover.startOdometerKm);
  const hasDist =
    typeof handover.totalDistanceKm === 'number' && Number.isFinite(handover.totalDistanceKm);

  const badgeTone =
    resolved.status === 'confirmed_ok' || resolved.status === 'auto_closed_ok'
      ? { bg: colors.successSoft, text: colors.successSoftText, icon: CheckCircle2 }
      : resolved.status === 'issue_reported'
      ? { bg: colors.dangerSoft, text: colors.dangerSoftText, icon: AlertTriangle }
      : { bg: colors.warningSoft, text: colors.warningSoftText, icon: Clock };

  const badgeText =
    resolved.status === 'confirmed_ok'
      ? t('handoverStatusConfirmedOk')
      : resolved.status === 'auto_closed_ok'
      ? t('handoverStatusAutoClosed')
      : resolved.status === 'issue_reported'
      ? t('handoverStatusIssueReported')
      : t('handoverStatusPendingTimer', { mins: resolved.remainingMinutes });

  const handlePickIssuePhoto = async () => {
    const uri = await promptForHandoverDataUri(t);
    if (uri) setIssuePhoto(uri);
  };

  const handleSubmitIssue = async () => {
    const trimmed = issueNote.trim();
    if (trimmed.length < 5) {
      appAlert(t('handoverIssueRequiredTitle'), t('handoverIssueRequiredBody'), undefined, {
        variant: 'warning',
      });
      return;
    }
    await onReportIssue?.(trimmed.slice(0, 300), issuePhoto || undefined);
  };

  const BadgeIcon = badgeTone.icon;

  return (
    <AppCard variant="elevated" padding="md" style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <IconBadge icon={Gauge} tone="primary" size="sm" />
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('handoverSignOffTitle')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t('handoverZeroKmChargeNote')}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.statusBanner, { backgroundColor: badgeTone.bg }]}>
        <BadgeIcon size={15} color={badgeTone.text} />
        <Text style={[styles.statusBannerText, { color: badgeTone.text }]}>{badgeText}</Text>
      </View>

      {/* Side-by-side Start vs End Odometer */}
      <View
        style={[
          styles.odoGrid,
          { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.odoCell}>
          <Text style={[styles.odoLabel, { color: colors.textSecondary }]}>
            {t('handoverStartKmLabel')}
          </Text>
          <Text style={[styles.odoVal, theme.tabularNums, { color: colors.textPrimary }]}>
            {hasStart ? `${handover.startOdometerKm} km` : '—'}
          </Text>
        </View>
        <View style={[styles.odoDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.odoCell}>
          <Text style={[styles.odoLabel, { color: colors.textSecondary }]}>
            {t('handoverEndKmLabel')}
          </Text>
          <Text style={[styles.odoVal, theme.tabularNums, { color: colors.textPrimary }]}>
            {`${handover.endOdometerKm} km`}
          </Text>
        </View>
        {hasDist && (
          <>
            <View style={[styles.odoDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.odoCell}>
              <Text style={[styles.odoLabel, { color: colors.textSecondary }]}>
                {t('handoverDrivenLabel')}
              </Text>
              <Text style={[styles.odoVal, theme.tabularNums, { color: colors.primary }]}>
                {`${handover.totalDistanceKm} km`}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Odometer Photo Proof */}
      {preTripHandover ? (
        <DashboardComparison
          preTripHandover={preTripHandover}
          endPhotoUri={handover.odometerPhotoUri}
          endOdometerKm={handover.endOdometerKm}
        />
      ) : handover.odometerPhotoUri ? (
        <Image source={{ uri: handover.odometerPhotoUri }} style={styles.mainPhoto} />
      ) : null}

      {Array.isArray(handover.exteriorPhotoUris) && handover.exteriorPhotoUris.length > 0 && (
        <View style={styles.extRow}>
          {handover.exteriorPhotoUris.map((uri, i) => (
            <Image key={`ho-ext-${i}`} source={{ uri }} style={styles.extThumb} />
          ))}
        </View>
      )}

      {handover.dropoffOtpVerified ? (
        <View style={[styles.statusBanner, { backgroundColor: colors.successSoft, marginTop: theme.spacing.xs }]}>
          <CheckCircle2 size={14} color={colors.successSoftText} />
          <Text style={[styles.statusBannerText, { color: colors.successSoftText }]}>
            {t('modeDropoffOtpVerifiedBadge')}
          </Text>
        </View>
      ) : null}

      {handover.parkingProofPhotoUri ? (
        <View style={{ marginTop: theme.spacing.xs }}>
          <Text style={[styles.odoLabel, { color: colors.textSecondary, marginBottom: 4 }]}>
            {t('modeParkingProofReadonlyLabel')}
          </Text>
          <Image source={{ uri: handover.parkingProofPhotoUri }} style={styles.mainPhoto} />
        </View>
      ) : null}

      {handover.driverNote ? (
        <Text style={[styles.noteText, { color: colors.textSecondary }]}>
          {`${t('handoverDriverNoteReadonly')}: ${handover.driverNote}`}
        </Text>
      ) : null}

      {handover.customerSignOffStatus === 'issue_reported' && (
        <View style={[styles.issueBox, { backgroundColor: colors.dangerSoft }]}>
          <Text style={[styles.issueTitle, { color: colors.dangerSoftText }]}>
            {t('handoverIssueLoggedTitle')}
          </Text>
          {handover.customerIssueNote ? (
            <Text style={[styles.issueBody, { color: colors.dangerSoftText }]}>
              {handover.customerIssueNote}
            </Text>
          ) : null}
          {handover.customerIssuePhotoUri ? (
            <Image source={{ uri: handover.customerIssuePhotoUri }} style={styles.issuePhoto} />
          ) : null}
        </View>
      )}

      {/* Customer Sign-Off Actions */}
      {role === 'customer' && canCustomerAct && resolved.status === 'pending' && (
        <View style={styles.actionsWrap}>
          {actionBlockedReason ? (
            <Text style={[styles.blockedText, { color: colors.warningSoftText }]}>
              {actionBlockedReason}
            </Text>
          ) : null}

          {!issueMode ? (
            <>
              <PrimaryButton
                title={t('handoverConfirmOkBtn')}
                onPress={() => onConfirmOk?.()}
                loading={submitting}
                disabled={submitting || Boolean(actionBlockedReason)}
                icon={ShieldCheck}
              />
              <TouchableOpacity
                onPress={() => setIssueMode(true)}
                disabled={submitting || Boolean(actionBlockedReason)}
                style={[
                  styles.secondaryBtn,
                  { borderColor: colors.danger, opacity: actionBlockedReason ? 0.5 : 1 },
                ]}
              >
                <AlertTriangle size={16} color={colors.danger} />
                <Text style={[styles.secondaryBtnText, { color: colors.danger }]}>
                  {t('handoverReportIssueBtn')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.issueForm}>
              <Text style={[styles.issueFormLabel, { color: colors.textPrimary }]}>
                {t('handoverIssueNoteLabel')}
              </Text>
              <TextInput
                value={issueNote}
                onChangeText={(txt) => setIssueNote(txt.slice(0, 300))}
                placeholder={t('handoverIssueNotePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                multiline
                maxLength={300}
                style={[
                  styles.issueInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceTinted,
                    borderColor: colors.border,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={handlePickIssuePhoto}
                style={[
                  styles.photoPickerBtn,
                  { backgroundColor: colors.surfaceTinted, borderColor: colors.border },
                ]}
              >
                <Camera size={16} color={colors.primary} />
                <Text style={[styles.photoPickerText, { color: colors.primary }]}>
                  {issuePhoto ? t('handoverIssuePhotoAdded') : t('handoverAddIssuePhoto')}
                </Text>
              </TouchableOpacity>
              {issuePhoto ? (
                <Image source={{ uri: issuePhoto }} style={styles.issuePhoto} />
              ) : null}
              <View style={styles.issueBtnRow}>
                <PrimaryButton
                  title={t('handoverSubmitIssueBtn')}
                  onPress={handleSubmitIssue}
                  loading={submitting}
                  disabled={submitting}
                  style={styles.flex}
                />
                <TouchableOpacity
                  onPress={() => setIssueMode(false)}
                  style={[styles.cancelSmallBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.cancelSmallText, { color: colors.textSecondary }]}>
                    {t('cancel')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
  headerTextCol: { flex: 1 },
  title: { ...theme.typography.subheading },
  subtitle: { ...theme.typography.micro, marginTop: 2 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
  },
  statusBannerText: { ...theme.typography.small, fontWeight: '600', flex: 1 },
  odoGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  odoCell: { flex: 1, alignItems: 'center' },
  odoDivider: { width: StyleSheet.hairlineWidth, height: 32 },
  odoLabel: { ...theme.typography.micro },
  odoVal: { ...theme.typography.small, fontWeight: '700', marginTop: 2 },
  mainPhoto: { width: '100%', height: 180, borderRadius: theme.radii.md, resizeMode: 'cover' },
  extRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  extThumb: { width: 72, height: 72, borderRadius: theme.radii.sm, resizeMode: 'cover' },
  noteText: { ...theme.typography.small, marginTop: theme.spacing.sm },
  issueBox: { marginTop: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.md },
  issueTitle: { ...theme.typography.small, fontWeight: '700' },
  issueBody: { ...theme.typography.small, marginTop: 4 },
  issuePhoto: { width: '100%', height: 140, borderRadius: theme.radii.sm, marginTop: theme.spacing.xs, resizeMode: 'cover' },
  actionsWrap: { gap: theme.spacing.sm, marginTop: theme.spacing.md },
  blockedText: { ...theme.typography.micro, fontWeight: '600' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
  },
  secondaryBtnText: { ...theme.typography.body, fontWeight: '600' },
  issueForm: { gap: theme.spacing.xs },
  issueFormLabel: { ...theme.typography.small, fontWeight: '700' },
  issueInput: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    minHeight: 72,
    textAlignVertical: 'top',
    ...theme.typography.small,
  },
  photoPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
  },
  photoPickerText: { ...theme.typography.small, fontWeight: '600' },
  issueBtnRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: 4 },
  flex: { flex: 1 },
  cancelSmallBtn: {
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderRadius: theme.radii.md,
  },
  cancelSmallText: { ...theme.typography.small, fontWeight: '600' },
});
