import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, Image, Modal, TextInput, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { DriverService } from '../../services/driverService';
import { DriverSummary, DriverVerificationDocument } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Avatar } from '../../components/Avatar';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { validateDlExpiryDate } from '../../utils/verificationRules';

export const VerificationDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [documents, setDocuments] = useState<DriverVerificationDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Rejection Modal State
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [customReason, setCustomReason] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const fetchDriverData = async () => {
    setLoading(true);
    try {
      const [driverData, docList] = await Promise.all([
        DriverService.getDriverById(userId),
        AdminService.getDriverVerificationDocuments(userId),
      ]);
      if (driverData) setDriver(driverData);
      setDocuments(docList);
    } catch (e) {
      console.warn('Error fetching driver for verification:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverData();
  }, [userId]);

  const dlDoc = documents.find((d) => d.type === 'driving_licence_front' || d.documentType === 'driving_licence_front');
  const govIdDoc = documents.find((d) => d.type === 'government_id_front' || d.documentType === 'government_id_front');

  const executeStatusUpdate = async (status: 'verified' | 'rejected', reason?: string) => {
    setActionLoading(true);
    try {
      await AdminService.updateVerificationStatus(userId, status, reason);
      Alert.alert(
        t('success'),
        t('verificationStatusUpdatedMsg', { status: status.toUpperCase() }),
        [{ text: t('ok'), onPress: () => navigation.goBack() }]
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedUpdateVerification'));
    } finally {
      setActionLoading(false);
      setShowRejectModal(false);
    }
  };

  const handleApprove = () => {
    if (!driver?.photoUrl) {
      Alert.alert(
        t('missingProfilePhotoTitle'),
        t('missingProfilePhotoMsg')
      );
      return;
    }

    Alert.alert(
      t('approveDriverVerificationTitle'),
      t('approveDriverVerificationMsg', { name: driver.name }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('approveActionBtn'),
          onPress: () => executeStatusUpdate('verified'),
        },
      ]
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
      Alert.alert(t('reasonRequiredTitle'), t('reasonRequiredMsg'));
      return;
    }
    executeStatusUpdate('rejected', finalReason);
  };

  if (loading || !driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const presetReasons = [
    t('presetRejectBlurryPhoto'),
    t('presetRejectBadDl'),
    t('presetRejectBadGovId'),
    t('presetRejectMismatch'),
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* 1. DRIVER PROFILE HEADER */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.photoRow}>
          <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={64} style={styles.avatarStyle} />
          <View style={styles.driverInfo}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{driver.name}</Text>
            <Text style={[styles.status, { color: driver.verificationStatus === 'verified' ? colors.success : '#D97706' }]}>
              {(driver.verificationStatus || 'unverified').toUpperCase()}
            </Text>
            <Text style={[styles.subText, { color: colors.textSecondary }]}>
              {t('adminDriverExpSummary', { years: driver.experienceYears, uid: driver.id.substring(0, 8) })}
            </Text>
          </View>
        </View>
      </BaseCard>

      {/* 2. DRIVER PORTRAIT PHOTO AUDIT */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('sectionPortraitTitle')}</Text>
        {driver.photoUrl ? (
          <View style={styles.photoAuditBox}>
            <Image source={{ uri: driver.photoUrl }} style={styles.portraitPreview} resizeMode="cover" />
            <Text style={[styles.photoStatusText, { color: colors.success }]}>
              {t('clearPortraitAvailable')}
            </Text>
            <Text style={[styles.photoUrlText, { color: colors.textSecondary }]} numberOfLines={1}>
              {driver.photoUrl}
            </Text>
          </View>
        ) : (
          <View style={[styles.photoAuditBox, { backgroundColor: isDark ? colors.surfaceVariant : '#FEE2E2', padding: 14, borderRadius: 8 }]}>
            <Text style={[styles.photoStatusText, { color: colors.danger }]}>
              {t('noProfilePhotoUploaded')}
            </Text>
            <Text style={[styles.photoUrlText, { color: colors.textSecondary }]}>
              {t('portraitMandatoryForVerif')}
            </Text>
          </View>
        )}
      </BaseCard>

      {/* 3. COMMERCIAL DRIVING LICENCE AUDIT */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('sectionCommercialDlTitle')}</Text>
        <View style={[styles.docMetaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('licenceNumberPrefix')}</Text>
          <Text style={[styles.metaValue, { color: driver.drivingLicenceNumber ? colors.textPrimary : colors.danger }]}>
            {driver.drivingLicenceNumber || t('notEntered')}
          </Text>
        </View>
        {(() => {
          const expiryInfo = driver.dlExpiryDate ? validateDlExpiryDate(driver.dlExpiryDate) : null;
          return (
            <View style={[styles.docMetaRow, { borderBottomColor: colors.border, alignItems: 'center' }]}>
              <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('dlExpiryPrefix')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <Text style={[styles.metaValue, { color: driver.dlExpiryDate ? (expiryInfo?.isExpired ? colors.danger : colors.textPrimary) : colors.textSecondary }]}>
                  {driver.dlExpiryDate || t('notProvided')}
                </Text>
                {expiryInfo?.isExpired && (
                  <View style={[styles.expiryBadge, { backgroundColor: '#FEE2E2' }]}>
                    <Text style={[styles.expiryBadgeText, { color: '#B91C1C' }]}>{t('expiredBadge')}</Text>
                  </View>
                )}
                {expiryInfo && !expiryInfo.isExpired && expiryInfo.isExpiringSoon && (
                  <View style={[styles.expiryBadge, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.expiryBadgeText, { color: '#B45309' }]}>
                      {t('expiringInDaysBadge', { days: expiryInfo.daysRemaining ?? 0 })}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })()}
        <View style={[styles.docMetaRow, { borderBottomColor: colors.border, alignItems: 'center' }]}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('vehicleClassesPrefix')}</Text>
          <View style={styles.classChipRow}>
            {driver.dlVehicleClasses && driver.dlVehicleClasses.length > 0 ? (
              driver.dlVehicleClasses.map((cls) => (
                <View key={cls} style={[styles.classChip, { backgroundColor: colors.primary + '18', borderColor: colors.primary }]}>
                  <Text style={[styles.classChipText, { color: colors.primary }]}>{cls}</Text>
                </View>
              ))
            ) : (
              <Text style={[styles.metaValue, { color: colors.textSecondary }]}>{t('notSpecified')}</Text>
            )}
          </View>
        </View>

        {dlDoc?.fileUrl ? (
          <View style={styles.docImageContainer}>
            <Text style={[styles.docImageLabel, { color: colors.textSecondary }]}>{t('docPhotoFrontLabel')}</Text>
            <Image source={{ uri: dlDoc.fileUrl }} style={styles.docLargeImage} resizeMode="contain" />
            <Text style={[styles.docStatusBadge, { color: colors.success }]}>
              {t('docImageUploaded', { type: dlDoc.contentType || 'image/jpeg' })}
            </Text>
          </View>
        ) : (
          <View style={[styles.docMissingBox, { backgroundColor: isDark ? colors.surfaceVariant : '#FFFBEB' }]}>
            <Text style={{ color: '#D97706', fontSize: 13, fontWeight: 'bold' }}>
              {t('dlPhotoMissingWarning')}
            </Text>
          </View>
        )}
      </BaseCard>

      {/* 4. ALTERNATIVE GOVERNMENT PHOTO ID AUDIT */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t('govtPhotoIdHeader', { type: driver.governmentIdType ? driver.governmentIdType.toUpperCase() : t('noneSelected') })}
        </Text>
        <View style={[styles.docMetaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>{t('documentNumberPrefix')}</Text>
          <Text style={[styles.metaValue, { color: driver.governmentIdNumber ? colors.textPrimary : colors.danger }]}>
            {driver.governmentIdNumber || t('notEntered')}
          </Text>
        </View>

        {govIdDoc?.fileUrl ? (
          <View style={styles.docImageContainer}>
            <Text style={[styles.docImageLabel, { color: colors.textSecondary }]}>{t('docPhotoFrontLabel')}</Text>
            <Image source={{ uri: govIdDoc.fileUrl }} style={styles.docLargeImage} resizeMode="contain" />
            <Text style={[styles.docStatusBadge, { color: colors.success }]}>
              {t('docImageUploaded', { type: govIdDoc.contentType || 'image/jpeg' })}
            </Text>
          </View>
        ) : (
          <View style={[styles.docMissingBox, { backgroundColor: isDark ? colors.surfaceVariant : '#FFFBEB' }]}>
            <Text style={{ color: '#D97706', fontSize: 13, fontWeight: 'bold' }}>
              {t('govIdPhotoMissingWarning')}
            </Text>
          </View>
        )}

        <Text style={[styles.auditDisclaimer, { color: colors.textSecondary }]}>
          {t('adminAuditDisclaimer')}
        </Text>
      </BaseCard>

      {/* 4. DIGILOCKER VERIFICATION AUDIT */}
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            {t('digiLockerAuditHeader')}
          </Text>
          <View style={[styles.digiBadge, { backgroundColor: driver.digiLockerStatus === 'verified_pending_admin' ? '#D1FAE5' : '#FEF3C7' }]}>
            <Text style={{ fontSize: 10, fontWeight: 'bold', color: driver.digiLockerStatus === 'verified_pending_admin' ? '#065F46' : '#92400E' }}>
              {(driver.digiLockerStatus || t('notInitiated')).replace(/_/g, ' ').toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={[styles.metaLabel, { color: colors.textSecondary, marginBottom: 4 }]}>
          {t('gatewayStatusPrefix', {
            status: driver.digiLockerStatus
              ? driver.digiLockerStatus.replace(/_/g, ' ')
              : t('manualDocUploadUsed'),
          })}
        </Text>

        <View style={[styles.adminReviewNotice, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: '#BFDBFE' }]}>
          <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary, marginBottom: 2 }}>
            {t('humanReviewPolicyTitle')}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }}>
            {t('humanReviewPolicyDesc')}
          </Text>
        </View>
      </BaseCard>

      {/* 5. APPROVE / REJECT ACTIONS */}
      <View style={styles.actionRow}>
        <PrimaryButton
          title={t('rejectDriverBtn')}
          onPress={handleOpenRejectModal}
          disabled={actionLoading}
          style={[styles.rejectBtn, { borderColor: colors.danger }]}
          textStyle={{ color: colors.danger }}
        />
        <PrimaryButton
          title={actionLoading ? t('loading') : t('approveDriverBtn')}
          onPress={handleApprove}
          disabled={actionLoading}
          style={styles.approveBtn}
        />
      </View>

      {/* REJECTION REASON MODAL */}
      <Modal visible={showRejectModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{t('rejectDriverModalTitle')}</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              {t('rejectDriverModalSub')}
            </Text>

            {presetReasons.map((reason, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.presetBtn,
                  { borderColor: colors.border },
                  selectedPreset === reason && { borderColor: colors.danger, backgroundColor: colors.danger + '15' },
                ]}
                onPress={() => {
                  setSelectedPreset(reason);
                  setCustomReason(reason);
                }}
              >
                <Text style={[styles.presetText, { color: selectedPreset === reason ? colors.danger : colors.textPrimary }]}>
                  {reason}
                </Text>
              </TouchableOpacity>
            ))}

            <TextInput
              style={[styles.reasonInput, { color: colors.textPrimary, borderColor: colors.border }]}
              placeholder={t('rejectFeedbackPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              value={customReason}
              onChangeText={(txt) => {
                setCustomReason(txt);
                setSelectedPreset(null);
              }}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowRejectModal(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: 'bold' }}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.danger }]}
                onPress={handleConfirmReject}
                disabled={actionLoading}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>{t('confirmRejectionBtn')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  card: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  photoRow: { flexDirection: 'row', alignItems: 'center' },
  avatarStyle: { marginRight: 14 },
  driverInfo: { flex: 1 },
  name: { fontSize: 20, fontWeight: 'bold' },
  status: { fontSize: 13, fontWeight: 'bold', marginTop: 2 },
  subText: { fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm },
  photoAuditBox: { alignItems: 'center', paddingVertical: 8 },
  portraitPreview: { width: 140, height: 140, borderRadius: 70, marginBottom: 8, borderWidth: 2, borderColor: '#10B981' },
  photoStatusText: { fontSize: 13, fontWeight: 'bold' },
  photoUrlText: { fontSize: 11, marginTop: 4 },
  docMetaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, marginBottom: 8 },
  metaLabel: { fontSize: 13, fontWeight: '500' },
  metaValue: { fontSize: 13, fontWeight: 'bold' },
  expiryBadge: { marginLeft: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  expiryBadgeText: { fontSize: 10, fontWeight: 'bold' },
  classChipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', flex: 1, marginLeft: 8 },
  classChip: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 4, marginBottom: 4 },
  classChipText: { fontSize: 11, fontWeight: 'bold' },
  docImageContainer: { alignItems: 'center', marginVertical: 8 },
  docImageLabel: { fontSize: 12, alignSelf: 'flex-start', marginBottom: 6 },
  docLargeImage: { width: '100%', height: 180, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', marginBottom: 6 },
  docStatusBadge: { fontSize: 12, fontWeight: 'bold' },
  docMissingBox: { padding: 12, borderRadius: 6, marginVertical: 6 },
  auditDisclaimer: { fontSize: 11, lineHeight: 15, marginTop: 8 },
  digiBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  adminReviewNotice: { padding: 10, borderRadius: 6, borderWidth: 1, marginTop: 8 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.md, marginBottom: theme.spacing.xl },
  rejectBtn: { flex: 1, marginRight: 8, backgroundColor: 'transparent', borderWidth: 1 },
  approveBtn: { flex: 1.5, marginLeft: 8, backgroundColor: '#059669' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: theme.spacing.md },
  modalContent: { borderRadius: 12, padding: theme.spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  modalSubtitle: { fontSize: 13, marginBottom: 12, lineHeight: 18 },
  presetBtn: { borderWidth: 1, borderRadius: 6, padding: 10, marginBottom: 8 },
  presetText: { fontSize: 12, fontWeight: '500' },
  reasonInput: { borderWidth: 1, borderRadius: 6, padding: 10, fontSize: 13, minHeight: 70, textAlignVertical: 'top', marginTop: 6, marginBottom: 16 },
  modalBtnRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 6, borderWidth: 1, marginRight: 10 },
  modalConfirmBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 6 },
});