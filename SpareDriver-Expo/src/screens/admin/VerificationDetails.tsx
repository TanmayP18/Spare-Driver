import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, Image, Pressable } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Camera, CreditCard, IdCard, ShieldCheck, XCircle, CheckCircle2, Info } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { DriverService } from '../../services/driverService';
import { ReviewService } from '../../services/reviewService';
import { UserPrivateService } from '../../services/userPrivateService';
import {
  BADGE_LABEL_KEYS,
  getVisibleDriverBadgeIds,
  isNonSmokerBadgeSuspended,
} from '../../utils/driverSkillBadgesUtils';
import { arrayRemove, arrayUnion, doc, getFirestore, updateDoc } from '@react-native-firebase/firestore';
import { DriverSummary, DriverVerificationDocument } from '../../types';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { OutstationFastTrackCard } from '../../components/OutstationFastTrackCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadFailedState } from '../../components/EmptyState';
import { Avatar } from '../../components/Avatar';
import { IconBadge, IconBadgeTone, resolveTone } from '../../components/IconBadge';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { driverVerificationLabelKey, validateDlExpiryDate } from '../../utils/verificationRules';
import { createSubmitLock } from '../../utils/submitGuard';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';

export const VerificationDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [documents, setDocuments] = useState<DriverVerificationDocument[]>([]);
  const [smokingFlagCount, setSmokingFlagCount] = useState(0);
  const [skillBusy, setSkillBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;
  const skillLock = useRef(createSubmitLock()).current;

  // Rejection Modal State
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [customReason, setCustomReason] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchDriverData = useCallback(async () => {
    setLoading(true);
    try {
      const [driverData, docList, drvReviews, identity] = await Promise.all([
        DriverService.getDriverById(userId),
        AdminService.getDriverVerificationDocuments(userId, { throwOnError: true }),
        ReviewService.getDriverReviews(userId, { includeUnrevealed: true }),
        UserPrivateService.getIdentityNumbers(userId),
      ]);
      if (driverData) {
        setDriver({ ...driverData, ...identity });
        setSmokingFlagCount(
          isNonSmokerBadgeSuspended(drvReviews, driverData.nonSmokerAdminClearedAt).distinctFlagCount
        );
      }
      setDocuments(docList);
    } catch (e) {
      console.warn('Error fetching driver for verification:', e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDriverData();
  }, [fetchDriverData]);

  const dlDoc = documents.find((d) => d.type === 'driving_licence_front' || d.documentType === 'driving_licence_front');
  const govIdDoc = documents.find((d) => d.type === 'government_id_front' || d.documentType === 'government_id_front');

  const executeStatusUpdate = async (status: 'verified' | 'rejected', reason?: string) => {
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await AdminService.updateVerificationStatus(userId, status, reason);
      appAlert(
        t('success'),
        t('verificationStatusUpdatedMsg', { status: t(driverVerificationLabelKey(status)) }),
        [{ text: t('ok'), onPress: () => navigation.goBack() }], { variant: 'success' }
      );
    } catch (e) {
      console.warn('Verification decision not saved:', e);
      appAlert(t('error'), t('failedUpdateVerification'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
      setShowRejectModal(false);
    }
  };

  const saveBadges = async (changes: Record<string, unknown>) => {
    if (!skillLock.acquire()) return;
    setSkillBusy(true);
    try {
      await updateDoc(doc(getFirestore(), 'users', userId), changes);
      await fetchDriverData();
    } catch (e) {
      console.warn('Badge change not saved:', e);
      appAlert(t('error'), t('skillSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      skillLock.release();
      setSkillBusy(false);
    }
  };

  const handleApprove = () => {
    if (!driver?.photoUrl) {
      appAlert(
        t('missingProfilePhotoTitle'),
        t('missingProfilePhotoMsg'), undefined, { variant: 'warning' }
      );
      return;
    }

    const digiChecked = driver.digiLockerStatus === 'verified_pending_admin';
    const missingDocs = !digiChecked && (!dlDoc?.fileUrl || !govIdDoc?.fileUrl);
    appAlert(
      t('approveDriverVerificationTitle'),
      [t('approveDriverVerificationMsg', { name: driver.name }), missingDocs ? t('s2ApproveNoDocs') : ''].filter(Boolean).join('\n\n'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('approveActionBtn'),
          onPress: () => executeStatusUpdate('verified'),
        },
      ], { variant: 'confirm' }
    );
  };

  const handleOpenRejectModal = () => {
    setSelectedPreset(null);
    setCustomReason('');
    setShowRejectModal(true);
  };

  const handleConfirmReject = () => {
    const finalReason = selectedPreset || customReason.trim();
    if (!finalReason || finalReason.length < 5) {
      appAlert(t('reasonRequiredTitle'), t('reasonRequiredMsg'), undefined, { variant: 'warning' });
      return;
    }
    executeStatusUpdate('rejected', finalReason);
  };

  if (loading || !driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {!loading ? (
          <LoadFailedState onRetry={fetchDriverData} />
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  const presetReasons = [
    t('presetRejectBlurryPhoto'),
    t('presetRejectBadDl'),
    t('presetRejectBadGovId'),
    t('presetRejectMismatch'),
  ];

  const renderPill = (label: string, tone: IconBadgeTone, key?: string) => {
    const tc = resolveTone(colors, tone, false);
    return (
      <View key={key} style={[styles.pill, { backgroundColor: tc.bg }]}>
        <Text style={[styles.pillText, { color: tc.fg }]}>
          {label}
        </Text>
      </View>
    );
  };

  const renderSectionHead = (icon: any, tone: IconBadgeTone, title: string, right?: React.ReactNode) => (
    <View style={styles.sectionHead}>
      <IconBadge icon={icon} tone={tone} size="sm" shape="rounded" />
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        {title}
      </Text>
      {right}
    </View>
  );

  const renderMissing = (text: string, tone: IconBadgeTone) => {
    const tc = resolveTone(colors, tone, false);
    return (
      <View style={[styles.missingBox, { backgroundColor: tc.bg }]}>
        <Text style={[styles.missingText, { color: tc.fg }]}>{text}</Text>
      </View>
    );
  };

  const renderDocFrame = (uri: string, contentType?: string) => (
    <View style={styles.docImageContainer}>
      <Text style={[styles.docImageLabel, { color: colors.textSecondary }]}>{t('docPhotoFrontLabel')}</Text>
      <View style={[styles.docFrame, { backgroundColor: colors.surfaceSunken, borderColor: colors.border }]}>
        <Image source={{ uri }} style={styles.docLargeImage} resizeMode="contain" />
      </View>
      <View style={styles.docStatusRow}>
        <CheckCircle2 size={14} color={colors.success} />
        <Text style={[styles.docStatusText, { color: colors.success }]}>
          {t('docImageUploaded', { type: contentType || 'image/jpeg' })}
        </Text>
      </View>
    </View>
  );

  const isVerified = driver.verificationStatus === 'verified';
  const expiryInfo = driver.dlExpiryDate ? validateDlExpiryDate(driver.dlExpiryDate) : null;
  const digiLabel = driver.digiLockerStatus ? t(`s2Digi_${driver.digiLockerStatus}`) : null;
  const digiVerified = driver.digiLockerStatus === 'verified_pending_admin';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: theme.spacing.xl }]}>
        {/* 1. DRIVER PROFILE HEADER */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.photoRow}>
            <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={64} />
            <View style={styles.driverInfo}>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
                {driver.name}
              </Text>
              <View style={styles.pillRow}>
                {renderPill(t(driverVerificationLabelKey(driver.verificationStatus)), isVerified ? 'success' : 'warning')}
              </View>
              <Text style={[styles.subText, theme.tabularNums, { color: colors.textSecondary }]}>
                {t('adminDriverExpSummary', { years: driver.experienceYears, uid: driver.id.substring(0, 8) })}
              </Text>
            </View>
          </View>
        </AppCard>

        {/* VETERAN OUTSTATION FAST-TRACK */}
        <OutstationFastTrackCard driverId={driver.id} />

        {/* 2. DRIVER PORTRAIT PHOTO AUDIT */}
        <AppCard variant="outlined" style={styles.card}>
          {renderSectionHead(Camera, 'primary', t('sectionPortraitTitle'))}
          {driver.photoUrl ? (
            <View style={styles.photoAuditBox}>
              <Image
                source={{ uri: driver.photoUrl }}
                style={[styles.portraitPreview, { borderColor: colors.success, backgroundColor: colors.surfaceSunken }]}
                resizeMode="cover"
              />
              <Text style={[styles.photoStatusText, { color: colors.success }]}>{t('clearPortraitAvailable')}</Text>
            </View>
          ) : (
            <View style={[styles.missingBox, { backgroundColor: colors.dangerSoft }]}>
              <Text style={[styles.missingText, { color: colors.dangerSoftText }]}>{t('noProfilePhotoUploaded')}</Text>
              <Text style={[styles.photoUrlText, { color: colors.dangerSoftText }]}>{t('portraitMandatoryForVerif')}</Text>
            </View>
          )}
        </AppCard>

        {/* 3. COMMERCIAL DRIVING LICENCE AUDIT */}
        <AppCard variant="outlined" style={styles.card}>
          {renderSectionHead(CreditCard, 'primary', t('sectionCommercialDlTitle'))}
          <View style={[styles.docMetaRow, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('licenceNumberPrefix')}</Text>
            <Text
              style={[styles.metaValue, theme.tabularNums, { color: driver.drivingLicenceNumber ? colors.textPrimary : colors.danger }]}
            >
              {driver.drivingLicenceNumber || t('notEntered')}
            </Text>
          </View>
          <View style={[styles.docMetaRow, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('dlExpiryPrefix')}</Text>
            <View style={styles.metaRight}>
              <Text
                style={[
                  styles.metaValueInline,
                  theme.tabularNums,
                  { color: driver.dlExpiryDate ? (expiryInfo?.isExpired ? colors.danger : colors.textPrimary) : colors.textSecondary },
                ]}
              >
                {driver.dlExpiryDate ? formatIsoToDisplay(driver.dlExpiryDate) : t('notProvided')}
              </Text>
              {expiryInfo?.isExpired && renderPill(t('expiredBadge'), 'danger')}
              {expiryInfo && !expiryInfo.isExpired && expiryInfo.isExpiringSoon &&
                renderPill(t('expiringInDaysBadge', { days: expiryInfo.daysRemaining ?? 0 }), 'warning')}
            </View>
          </View>
          <View style={[styles.docMetaRow, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('vehicleClassesPrefix')}</Text>
            <View style={styles.metaRight}>
              {driver.dlVehicleClasses && driver.dlVehicleClasses.length > 0 ? (
                driver.dlVehicleClasses.map((cls) => renderPill(cls, 'primary', cls))
              ) : (
                <Text style={[styles.metaValueInline, { color: colors.textSecondary }]}>{t('notSpecified')}</Text>
              )}
            </View>
          </View>

          {dlDoc?.fileUrl
            ? renderDocFrame(dlDoc.fileUrl, dlDoc.contentType)
            : renderMissing(t('dlPhotoMissingWarning'), 'warning')}
        </AppCard>

        {/* 4. ALTERNATIVE GOVERNMENT PHOTO ID AUDIT */}
        <AppCard variant="outlined" style={styles.card}>
          {renderSectionHead(
            IdCard,
            'primary',
            t('govtPhotoIdHeader', { type: driver.governmentIdType ? driver.governmentIdType.toUpperCase() : t('noneSelected') })
          )}
          <View style={[styles.docMetaRow, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('documentNumberPrefix')}</Text>
            <Text
              style={[styles.metaValue, theme.tabularNums, { color: driver.governmentIdNumber ? colors.textPrimary : colors.danger }]}
            >
              {driver.governmentIdNumber || t('notEntered')}
            </Text>
          </View>

          {govIdDoc?.fileUrl
            ? renderDocFrame(govIdDoc.fileUrl, govIdDoc.contentType)
            : renderMissing(t('govIdPhotoMissingWarning'), 'warning')}

          <Text style={[styles.auditDisclaimer, { color: colors.textSecondary }]}>{t('adminAuditDisclaimer')}</Text>
        </AppCard>

        {/* 4B. V2 SPRINT 5 SKILL BADGES ENDORSEMENT & NON-SMOKER CLEAR */}
        {(() => {
          const badgeIds = getVisibleDriverBadgeIds(driver.skillProfile, { nonSmokerSuspended: false });
          const endorsed = driver.endorsedBadges || [];
          const hasSmokingSuspension = smokingFlagCount >= 2;
          if (badgeIds.length === 0 && !hasSmokingSuspension) return null;
          return (
            <AppCard variant="outlined" style={styles.card}>
              {renderSectionHead(ShieldCheck, 'primary', t('adminSkillsEndorseTitle'))}
              <Text style={[styles.gatewayText, { color: colors.textSecondary }]}>
                {t('adminSkillsEndorseSub')}
              </Text>
              <View style={styles.pillRow}>
                {badgeIds.map((bid) => {
                  const isEnd = endorsed.includes(bid);
                  return (
                    <Pressable
                      key={`adm-sk-${bid}`}
                      disabled={skillBusy}
                      onPress={() => saveBadges({ endorsedBadges: isEnd ? arrayRemove(bid) : arrayUnion(bid) })}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: theme.radii.pill,
                        borderWidth: 1,
                        borderColor: isEnd ? colors.success : colors.border,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: isEnd ? colors.successSoft : colors.surfaceTinted,
                      }}
                    >
                      {isEnd ? <Check size={12} color={colors.successSoftText} strokeWidth={3} /> : null}
                      <Text style={{ ...theme.typography.micro, fontWeight: '700', color: isEnd ? colors.successSoftText : colors.textPrimary }}>
                        {t(BADGE_LABEL_KEYS[bid])}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {hasSmokingSuspension ? (
                <View style={{ marginTop: theme.spacing.sm, gap: 8 }}>
                  <Text style={{ ...theme.typography.micro, color: colors.warningSoftText, backgroundColor: colors.warningSoft, padding: 8, borderRadius: theme.radii.md }}>
                    {t('adminSmokingFlagsWarn', { count: smokingFlagCount })}
                  </Text>
                  <PrimaryButton
                    title={t('adminClearSmokingBtn')}
                    variant="outline"
                    size="sm"
                    disabled={skillBusy}
                    onPress={() => saveBadges({ nonSmokerAdminClearedAt: new Date().toISOString() })}
                  />
                </View>
              ) : null}
            </AppCard>
          );
        })()}

        {/* 5. DIGILOCKER VERIFICATION AUDIT */}
        <CollapsibleCard
          title={t('digiLockerAuditHeader')}
          summary={
            digiLabel ?? t('manualDocUploadUsed')
          }
          icon={ShieldCheck}
          tone={digiVerified ? 'success' : 'warning'}
          style={styles.card}
        >
          <View style={styles.pillRow}>
            {renderPill(digiLabel ?? t('notInitiated'), digiVerified ? 'success' : 'warning')}
            {renderPill(t('d6b_zeroAadhaarPill'), 'info')}
          </View>

          <Text style={[styles.gatewayText, { color: colors.textSecondary }]}>
            {t('gatewayStatusPrefix', {
              status: digiLabel ?? t('manualDocUploadUsed'),
            })}
          </Text>

          <View style={[styles.notice, { backgroundColor: colors.infoSoft }]}>
            <Info size={16} color={colors.infoSoftText} />
            <View style={styles.noticeBody}>
              <Text style={[styles.noticeTitle, { color: colors.infoSoftText }]}>{t('humanReviewPolicyTitle')}</Text>
              <Text style={[styles.noticeText, { color: colors.infoSoftText }]}>{t('humanReviewPolicyDesc')}</Text>
            </View>
          </View>
        </CollapsibleCard>
      </ScrollView>

      {/* 6. APPROVE / REJECT ACTIONS — pinned above the safe-area inset */}
      <View
        style={[
          styles.actionBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, theme.spacing.md) },
        ]}
      >
        <PrimaryButton
          title={t('rejectDriverBtn')}
          onPress={handleOpenRejectModal}
          disabled={actionLoading}
          variant="danger"
          icon={XCircle}
          style={styles.rejectBtn}
        />
        <PrimaryButton
          title={actionLoading ? t('loading') : t('approveDriverBtn')}
          onPress={handleApprove}
          testID="driver-approve"
          disabled={actionLoading}
          icon={CheckCircle2}
          style={[styles.approveBtn, { backgroundColor: colors.success }]}
          textStyle={{ color: colors.textOnSuccess }}
        />
      </View>

      {/* REJECTION REASON SHEET (BottomSheetModal pads itself above insets.bottom) */}
      <BottomSheetModal
        visible={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title={t('rejectDriverModalTitle')}
        subtitle={t('rejectDriverModalSub')}
      >
        <SheetScrollView>
          {presetReasons.map((reason, idx) => {
            const selected = selectedPreset === reason;
            return (
              <Pressable
                key={idx}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[
                  styles.presetBtn,
                  {
                    borderColor: selected ? colors.danger : colors.border,
                    backgroundColor: selected ? colors.dangerSoft : colors.surfaceSunken,
                  },
                ]}
                onPress={() => {
                  setSelectedPreset(reason);
                  setCustomReason(reason);
                }}
              >
                <Text style={[styles.presetText, { color: selected ? colors.dangerSoftText : colors.textOnSurface }]}>
                  {reason}
                </Text>
              </Pressable>
            );
          })}

          <TextInput
            style={[styles.reasonInput, { color: colors.textPrimary, backgroundColor: colors.inputBackground, borderColor: colors.border }]}
            placeholder={t('rejectFeedbackPlaceholder')}
            placeholderTextColor={colors.inputPlaceholder}
            value={customReason}
            onChangeText={(txt) => {
              setCustomReason(txt);
              setSelectedPreset(null);
            }}
            multiline
            numberOfLines={3}
          />

          <View style={styles.modalBtnRow}>
            <PrimaryButton
              title={t('cancel')}
              onPress={() => setShowRejectModal(false)}
              variant="secondary"
              style={styles.modalBtn}
            />
            <PrimaryButton
              title={t('confirmRejectionBtn')}
              onPress={handleConfirmReject}
              disabled={actionLoading}
              loading={actionLoading}
              variant="danger"
              style={styles.modalBtn}
            />
          </View>
        </SheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  card: { marginBottom: theme.spacing.md },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  driverInfo: { flex: 1 },
  name: { fontSize: 20, fontWeight: '800' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  pill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  pillText: { fontSize: 11, fontWeight: '700' },
  subText: { fontSize: 12, marginTop: theme.spacing.xs },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  photoAuditBox: { alignItems: 'center', paddingVertical: theme.spacing.sm },
  portraitPreview: { width: 140, height: 140, borderRadius: 70, marginBottom: theme.spacing.sm, borderWidth: 3 },
  photoStatusText: { fontSize: 13, fontWeight: '700' },
  photoUrlText: { fontSize: 11, marginTop: theme.spacing.xs },
  docMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaLabel: { flex: 1, fontSize: 13, fontWeight: '500' },
  metaValue: { flexShrink: 0, maxWidth: '60%', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: theme.spacing.xs,
    flexShrink: 0,
    maxWidth: '65%',
  },
  metaValueInline: { fontSize: 13, fontWeight: '700' },
  docImageContainer: { marginTop: theme.spacing.md },
  docImageLabel: { fontSize: 12, marginBottom: theme.spacing.xs },
  docFrame: { borderWidth: 1, borderRadius: theme.radii.md, overflow: 'hidden' },
  docLargeImage: { width: '100%', height: 240 },
  docStatusRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  docStatusText: { flex: 1, fontSize: 12, fontWeight: '700' },
  missingBox: { padding: theme.spacing.md, borderRadius: theme.radii.md, marginTop: theme.spacing.sm },
  missingText: { fontSize: 13, fontWeight: '700' },
  auditDisclaimer: { fontSize: 11, lineHeight: 15, marginTop: theme.spacing.md },
  gatewayText: { fontSize: 13, marginTop: theme.spacing.sm },
  notice: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
  },
  noticeBody: { flex: 1 },
  noticeTitle: { fontSize: 12, fontWeight: '700', marginBottom: theme.spacing.xxs },
  noticeText: { fontSize: 11, lineHeight: 16 },
  actionBar: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  // The bases add up to less than a 360dp screen, so both labels keep room to wrap.
  rejectBtn: { flexGrow: 1, flexShrink: 1, flexBasis: 130 },
  approveBtn: { flexGrow: 1.5, flexShrink: 1, flexBasis: 160 },
  presetBtn: { borderWidth: 1, borderRadius: theme.radii.md, padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  presetText: { fontSize: 13, fontWeight: '500' },
  reasonInput: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  modalBtnRow: { flexDirection: 'row', gap: theme.spacing.sm },
  modalBtn: { flex: 1 },
});
