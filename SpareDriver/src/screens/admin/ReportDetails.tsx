import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { Report, ReportStatus } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';

export const ReportDetails = ({ route, navigation }: any) => {
  const { reportId } = route.params;
  const [report, setReport] = useState<Report | null>(null);

  const fetchReport = async () => {
    const data = await AdminService.getReportById(reportId);
    if (data) setReport(data);
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchReport);
    return unsub;
  }, [navigation, reportId]);

  const handleAction = async (status: ReportStatus) => {
    await AdminService.updateReportStatus(reportId, status);
    fetchReport();
    Alert.alert("Updated", `Report marked as ${status}.`);
  };

  if (!report) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Report Info</Text>
          <StatusBadge status={report.status as any} />
        </View>
        <View style={styles.infoRow}><Text style={styles.label}>ID:</Text><Text style={styles.value}>{report.id}</Text></View>
        <View style={styles.infoRow}><Text style={styles.label}>Date:</Text><Text style={styles.value}>{report.date}</Text></View>
        <View style={styles.infoRow}><Text style={styles.label}>Category:</Text><Text style={styles.value}>{report.category}</Text></View>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Involved Parties</Text>
        <Text style={styles.partyText}>Reporter: <Text style={styles.bold}>{report.reporterName}</Text></Text>
        <Text style={styles.partyText}>Reported User: <Text style={styles.bold}>{report.reportedUserName}</Text></Text>
        <Text style={styles.note}>Note: Reports are strictly confidential and not exposed to the reported user.</Text>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{report.description}</Text>
      </BaseCard>

      <Text style={styles.actionHeader}>Admin Actions</Text>
      {report.status === 'open' && (
        <PrimaryButton title="Mark Under Review" onPress={() => handleAction('under_review')} style={styles.actionBtn} />
      )}
      {(report.status === 'open' || report.status === 'under_review') && (
        <>
          <PrimaryButton title="Resolve Issue" onPress={() => handleAction('resolved')} style={[styles.actionBtn, { backgroundColor: '#059669' }]} />
          <PrimaryButton title="Dismiss Report" onPress={() => handleAction('dismissed')} style={styles.dismissBtn} textStyle={styles.dismissText} />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  label: { color: theme.colors.textSecondary },
  value: { color: theme.colors.textPrimary, fontWeight: '500' },
  partyText: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 4 },
  bold: { fontWeight: 'bold', color: theme.colors.textPrimary },
  note: { fontSize: 12, color: '#D97706', fontStyle: 'italic', marginTop: 8 },
  description: { color: theme.colors.textPrimary, lineHeight: 20 },
  actionHeader: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginVertical: theme.spacing.md },
  actionBtn: { marginBottom: theme.spacing.md },
  dismissBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.textSecondary },
  dismissText: { color: theme.colors.textSecondary }
});
