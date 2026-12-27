import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Flag,
  User,
  UserX,
  FileText,
  Gavel,
  Wallet,
  CircleCheckBig,
  ShieldCheck,
  Info,
  TriangleAlert,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { BookingService } from '../../services/bookingService';
import { Booking, Report, ReportStatus } from '../../types';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadState } from '../../components/SettingsPage';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { resolveBookingDepositBreakdown } from '../../utils/pricingUtils';
import {
  ReportStatusPill,
  SeverityPill,
  SosEmergencyPill,
  getReportSeverity,
  formatReportCategory,
  isSosReport,
} from './adminBadges';

export const ReportDetails = ({ route, navigation }: any) => {
  const { reportId } = route.params;
  const [report, setReport] = useState<Report | null>(null);
  const [linkedBooking, setLinkedBooking] = useState<Booking | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchReport = async () => {
    setFailed(false);
    try {
      const data = await AdminService.getReportById(reportId);
      if (data) {
        setReport(data);
        if (data.bookingId) {
          try {
            const bk = await BookingService.getBookingById(data.bookingId);
            setLinkedBooking(bk ?? null);
          } catch (bErr) {
            console.warn('Error loading linked disputed booking:', bErr);
          }
        } else {
          setLinkedBooking(null);
        }
      } else {
        setFailed(true);
      }
    } catch (e) {
      setFailed(true);
      console.warn('Error fetching report:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchReport);
    fetchReport();
    return unsub;
  }, [navigation, reportId]);

  const handleAction = async (status: ReportStatus) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await AdminService.updateReportStatus(reportId, status);
      await fetchReport();
      appAlert(t('success'), t('reportStatusChangedMsg', { status }), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedUpdateReportStatus'), undefined, { variant: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveEscrow = (resolution: 'refunded_to_customer' | 'released_to_driver') => {
    if (actionLoading || !linkedBooking) return;
    const breakdown = resolveBookingDepositBreakdown(linkedBooking);
    const depositAmt = breakdown.totalDeposit;
    const settleAmt = linkedBooking.driverSettlementAmount ?? breakdown.driverSettlementAdvance;
    const confirmMsg =
      resolution === 'refunded_to_customer'
        ? t('disputeRefundCustomerConfirm', { amount: depositAmt })
        : t('disputeReleaseDriverConfirm', { amount: settleAmt });
    appAlert(t('escrowDisputeTitle'), confirmMsg, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('confirm'),
        onPress: async () => {
          setActionLoading(true);
          try {
            await AdminService.resolveDisputeEscrow({
              reportId,
              bookingId: linkedBooking.id,
              resolution,
              depositAmount: depositAmt,
              driverSettlementAmount: settleAmt,
            });
            await fetchReport();
            appAlert(t('success'), t('escrowDisputeResolvedToast'), undefined, { variant: 'success' });
          } catch (e: any) {
            appAlert(t('error'), e.message || t('failedUpdateReportStatus'), undefined, { variant: 'danger' });
          } finally {
            setActionLoading(false);
          }
        },
      },
    ], { variant: 'confirm' });
  };

  if (!report) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={fetchReport} />
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  const canChangeStatus = report.status === 'open' || report.status === 'under_review';
  const footerPad = Math.max(insets.bottom, theme.spacing.md);
  const successBtnStyle = { backgroundColor: colors.success };
  const successBtnText = { color: colors.textOnSuccess };

  const renderInfoRow = (label: string, value: string, numeric = false) => (
    <View style={styles.infoRow}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[styles.value, numeric && theme.tabularNums, { color: colors.textPrimary }]}
      >
        {value}
      </Text>
    </View>
  );

  const renderPartyCard = (Icon: typeof User, label: string, name: string, tone: 'info' | 'danger') => (
    <AppCard variant="elevated" style={styles.partyCard}>
      <View style={styles.partyHeader}>
        <IconBadge icon={Icon} tone={tone} size="sm" />
        <Text style={[styles.partyLabel, { color: colors.textSecondary }]}>
          {label}
        </Text>
      </View>
      <View style={styles.partyBody}>
        <Avatar name={name} size={36} />
        <Text style={[styles.partyName, { color: colors.textPrimary }]} numberOfLines={2}>
          {name}
        </Text>
      </View>
    </AppCard>
  );

  const depositBreakdown = resolveBookingDepositBreakdown(linkedBooking);
  const depositAmt = depositBreakdown.totalDeposit;
  const settleAmt = linkedBooking?.driverSettlementAmount ?? depositBreakdown.driverSettlementAdvance;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: (canChangeStatus ? 96 + (report.status === 'open' ? 56 : 0) : 0) + footerPad + theme.spacing.md },
        ]}
      >
        {/* Overview */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.headerRow}>
            <IconBadge icon={Flag} tone="danger" size="md" shape="rounded" />
            <View style={styles.headerText}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                {formatReportCategory(report.category)}
              </Text>
              <Text style={[styles.subtle, { color: colors.textSecondary }]}>{t('reportOverview')}</Text>
            </View>
          </View>
          <View style={styles.badgeRow}>
            {isSosReport(report) ? <SosEmergencyPill /> : null}
            <SeverityPill severity={getReportSeverity(report)} />
            <ReportStatusPill status={report.status} />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
          {renderInfoRow(t('reportIdLabel'), report.id, true)}
          {renderInfoRow(t('dateFiledLabel'), report.date, true)}
          {renderInfoRow(t('categoryLabel'), formatReportCategory(report.category))}
        </AppCard>

        {/* Parties */}
        <Text style={[styles.groupTitle, { color: colors.textPrimary }]}>{t('involvedUsers')}</Text>
        <View style={styles.partyGrid}>
          {renderPartyCard(User, t('reporterLabel'), report.reporterName, 'info')}
          {renderPartyCard(UserX, t('reportedUserLabel'), report.reportedUserName, 'danger')}
        </View>
        <View style={[styles.noteRow, { backgroundColor: colors.surfaceSunken }]}>
          <ShieldCheck size={14} color={colors.textSecondary} />
          <Text style={[styles.note, { color: colors.textSecondary }]}>{t('reportConfidential')}</Text>
        </View>

        {/* Narrative */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeader}>
            <IconBadge icon={FileText} tone="primary" size="sm" />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('incidentDetails')}</Text>
          </View>
          <View style={[styles.narrative, { backgroundColor: colors.surfaceSunken }]}>
            <Text style={[styles.description, { color: colors.textPrimary }]}>
              {report.description || t('noWrittenDescription')}
            </Text>
          </View>
        </AppCard>

        {/* Escrow dispute */}
        {linkedBooking && linkedBooking.escrowStatus === 'held_under_dispute' && (
          <AppCard
            variant="outlined"
            style={[styles.card, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}
          >
            <View style={styles.sectionHeader}>
              <IconBadge icon={TriangleAlert} tone="warning" size="sm" solid />
              <Text style={[styles.sectionTitle, { color: colors.warningSoftText }]}>
                {t('escrowDisputeTitle')}
              </Text>
            </View>
            <Text style={[styles.description, theme.tabularNums, { color: colors.warningSoftText, marginBottom: theme.spacing.md }]}>
              {t('escrowDisputeDesc', { deposit: depositAmt, driverShare: settleAmt })}
            </Text>
            <PrimaryButton
              title={actionLoading ? t('loading') : t('refundDepositCustomerBtn', { amount: depositAmt })}
              onPress={() => handleResolveEscrow('refunded_to_customer')}
              disabled={actionLoading}
              icon={Wallet}
              fullWidth
              style={[styles.stackBtn, successBtnStyle]}
              textStyle={[theme.tabularNums, successBtnText]}
            />
            <PrimaryButton
              title={actionLoading ? t('loading') : t('releaseDepositDriverBtn', { amount: settleAmt })}
              onPress={() => handleResolveEscrow('released_to_driver')}
              disabled={actionLoading}
              variant="outline"
              fullWidth
              textStyle={theme.tabularNums}
            />
          </AppCard>
        )}

        {report.escrowResolution && (
          <AppCard variant="outlined" style={[styles.card, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
            <View style={styles.sectionHeader}>
              <IconBadge icon={CircleCheckBig} tone="success" size="sm" solid />
              <Text style={[styles.sectionTitle, { color: colors.successSoftText }]}>
                {t('escrowDisputeResolvedTitle')}
              </Text>
            </View>
            <Text style={[styles.description, { color: colors.successSoftText }]}>
              {report.escrowResolution === 'refunded_to_customer'
                ? t('escrowDisputeOutcomeCustomer')
                : t('escrowDisputeOutcomeDriver')}
            </Text>
          </AppCard>
        )}

        {!canChangeStatus && (
          <View style={[styles.noteRow, { backgroundColor: colors.surfaceSunken }]}>
            <Info size={14} color={colors.textSecondary} />
            <Text style={[styles.note, { color: colors.textSecondary }]}>{t('administrativeActions')}</Text>
            <ReportStatusPill status={report.status} />
          </View>
        )}
      </ScrollView>

      {canChangeStatus && (
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle, paddingBottom: footerPad },
          ]}
        >
          <View style={styles.footerTitleRow}>
            <Gavel size={14} color={colors.textSecondary} />
            <Text style={[styles.footerTitle, { color: colors.textSecondary }]}>{t('administrativeActions')}</Text>
          </View>
          {report.status === 'open' && (
            <PrimaryButton
              title={t('markUnderReviewBtn')}
              onPress={() => handleAction('under_review')}
              disabled={actionLoading}
              fullWidth
              style={styles.stackBtn}
            />
          )}
          <View style={styles.footerRow}>
            <View style={styles.footerCell}>
              <PrimaryButton
                title={t('dismissReportBtn')}
                onPress={() => handleAction('dismissed')}
                disabled={actionLoading}
                variant="outline"
                fullWidth
              />
            </View>
            <View style={styles.footerCell}>
              <PrimaryButton
                title={t('resolveIncidentBtn')}
                onPress={() => handleAction('resolved')}
                disabled={actionLoading}
                icon={CircleCheckBig}
                fullWidth
                style={successBtnStyle}
                textStyle={successBtnText}
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: theme.spacing.sm, fontSize: 14 },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  headerText: { flex: 1 },
  subtle: { fontSize: 12, marginTop: theme.spacing.xxs },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  groupTitle: { fontSize: 15, fontWeight: '700', marginBottom: theme.spacing.sm },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.xs, gap: theme.spacing.sm },
  label: { flex: 1, fontSize: 13 },
  value: { flexShrink: 0, maxWidth: '60%', fontSize: 13, fontWeight: '600' },
  partyGrid: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  partyCard: { flex: 1, padding: theme.spacing.md },
  partyHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  partyLabel: { flex: 1, fontSize: 12, fontWeight: '600' },
  partyBody: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  partyName: { flex: 1, fontSize: 14, fontWeight: '700' },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  note: { flex: 1, fontSize: 12, lineHeight: 16 },
  narrative: { padding: theme.spacing.md, borderRadius: theme.radii.md },
  description: { lineHeight: 20, fontSize: 14 },
  stackBtn: { marginBottom: theme.spacing.sm },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  footerTitle: { fontSize: 12, fontWeight: '600' },
  footerRow: { flexDirection: 'row', gap: theme.spacing.sm },
  footerCell: { flex: 1 },
});
