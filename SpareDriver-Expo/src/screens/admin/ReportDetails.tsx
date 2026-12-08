import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { BookingService } from '../../services/bookingService';
import { Booking, Report, ReportStatus } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const ReportDetails = ({ route, navigation }: any) => {
  const { reportId } = route.params;
  const [report, setReport] = useState<Report | null>(null);
  const [linkedBooking, setLinkedBooking] = useState<Booking | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const fetchReport = async () => {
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
      }
    } catch (e) {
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
      Alert.alert(t('success'), t('reportStatusChangedMsg', { status }));
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedUpdateReportStatus'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveEscrow = (resolution: 'refunded_to_customer' | 'released_to_driver') => {
    if (actionLoading || !linkedBooking) return;
    const depositAmt = linkedBooking.confirmationDepositAmount ?? 200;
    const settleAmt = linkedBooking.driverSettlementAmount ?? 190;
    const confirmMsg =
      resolution === 'refunded_to_customer'
        ? t('disputeRefundCustomerConfirm', { amount: depositAmt })
        : t('disputeReleaseDriverConfirm', { amount: settleAmt });
    Alert.alert(t('escrowDisputeTitle'), confirmMsg, [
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
            Alert.alert(t('success'), t('escrowDisputeResolvedToast'));
          } catch (e: any) {
            Alert.alert(t('error'), e.message || t('failedUpdateReportStatus'));
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  if (!report) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('reportOverview')}</Text>
          <StatusBadge status={report.status as any} />
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('reportIdLabel')}</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{report.id}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('dateFiledLabel')}</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{report.date}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('categoryLabel')}</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{report.category.replace('_', ' ').toUpperCase()}</Text>
        </View>
      </BaseCard>

      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('involvedUsers')}</Text>
        <Text style={[styles.partyText, { color: colors.textSecondary }]}>
          {t('reporterLabel')} <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{report.reporterName}</Text>
        </Text>
        <Text style={[styles.partyText, { color: colors.textSecondary }]}>
          {t('reportedUserLabel')} <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{report.reportedUserName}</Text>
        </Text>
        <Text style={styles.note}>
          {t('reportConfidential')}
        </Text>
      </BaseCard>

      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('incidentDetails')}</Text>
        <Text style={[styles.description, { color: colors.textPrimary }]}>
          {report.description || t('noWrittenDescription')}
        </Text>
      </BaseCard>

      {linkedBooking && linkedBooking.escrowStatus === 'held_under_dispute' && (
        <BaseCard
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.surfaceVariant : '#FEF3C7',
              borderColor: '#D97706',
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: isDark ? colors.warning : '#92400E', marginBottom: 6 }]}>
            {t('escrowDisputeTitle')}
          </Text>
          <Text style={[styles.description, { color: colors.textPrimary, marginBottom: 12 }]}>
            {t('escrowDisputeDesc', {
              deposit: linkedBooking.confirmationDepositAmount ?? 200,
              driverShare: linkedBooking.driverSettlementAmount ?? 190,
            })}
          </Text>
          <PrimaryButton
            title={actionLoading ? t('loading') : t('refundDepositCustomerBtn', { amount: linkedBooking.confirmationDepositAmount ?? 200 })}
            onPress={() => handleResolveEscrow('refunded_to_customer')}
            disabled={actionLoading}
            style={[styles.actionBtn, { backgroundColor: '#059669' }]}
          />
          <PrimaryButton
            title={actionLoading ? t('loading') : t('releaseDepositDriverBtn', { amount: linkedBooking.driverSettlementAmount ?? 190 })}
            onPress={() => handleResolveEscrow('released_to_driver')}
            disabled={actionLoading}
            style={[styles.dismissBtn, { borderColor: colors.primary }]}
            textStyle={{ color: colors.primary }}
          />
        </BaseCard>
      )}

      {report.escrowResolution && (
        <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: '#059669' }]}>
          <Text style={[styles.sectionTitle, { color: '#059669', marginBottom: 4 }]}>
            {t('escrowDisputeResolvedTitle')}
          </Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {report.escrowResolution === 'refunded_to_customer'
              ? t('escrowDisputeOutcomeCustomer')
              : t('escrowDisputeOutcomeDriver')}
          </Text>
        </BaseCard>
      )}

      <Text style={[styles.actionHeader, { color: colors.textPrimary }]}>{t('administrativeActions')}</Text>
      {report.status === 'open' && (
        <PrimaryButton
          title={t('markUnderReviewBtn')}
          onPress={() => handleAction('under_review')}
          disabled={actionLoading}
          style={styles.actionBtn}
        />
      )}
      {(report.status === 'open' || report.status === 'under_review') && (
        <>
          <PrimaryButton
            title={t('resolveIncidentBtn')}
            onPress={() => handleAction('resolved')}
            disabled={actionLoading}
            style={[styles.actionBtn, { backgroundColor: '#059669' }]}
          />
          <PrimaryButton
            title={t('dismissReportBtn')}
            onPress={() => handleAction('dismissed')}
            disabled={actionLoading}
            style={[styles.dismissBtn, { borderColor: colors.textSecondary }]}
            textStyle={{ color: colors.textSecondary }}
          />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  content: { padding: theme.spacing.md },
  card: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: 'bold' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  label: { fontSize: 13 },
  value: { fontSize: 13, fontWeight: '500' },
  partyText: { fontSize: 14, marginBottom: 4 },
  note: { fontSize: 12, color: '#D97706', fontStyle: 'italic', marginTop: 8 },
  description: { lineHeight: 20, fontSize: 14 },
  actionHeader: { fontSize: 16, fontWeight: 'bold', marginVertical: theme.spacing.md },
  actionBtn: { marginBottom: theme.spacing.md },
  dismissBtn: { backgroundColor: 'transparent', borderWidth: 1 },
});
