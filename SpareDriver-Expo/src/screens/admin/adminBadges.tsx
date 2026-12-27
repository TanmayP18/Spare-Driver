import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { theme } from '../../theme';
import { Report, ReportStatus, UserRole } from '../../types';
import { resolveTone, IconBadgeTone } from '../../components/IconBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { ShieldAlert } from 'lucide-react-native';
import { isSosReportLike } from '../../utils/sosUtils';

const REPORT_CATEGORIES = [
  'misconduct',
  'incorrect_info',
  'unprofessional',
  'dangerous_behaviour',
  'harassment',
  'sos_emergency',
];

const ROLE_KEYS: Record<UserRole, string> = {
  customer: 'customerLabel',
  driver: 'driverLabel',
  travel_company: 'travelCompanyLabel',
  admin: 's2RoleAdmin',
};

export type ReportSeverity = 'high' | 'medium' | 'low';

/** Display-only severity derived from existing report fields (no data change). */
export const getReportSeverity = (report: Report): ReportSeverity => {
  if (
    report.safetyEscalation ||
    report.category === 'dangerous_behaviour' ||
    report.category === 'harassment'
  ) {
    return 'high';
  }
  if (report.category === 'misconduct' || report.category === 'unprofessional') {
    return 'medium';
  }
  return 'low';
};

/** Translation key of a report category; anything unknown reads "Other". */
export const reportCategoryKey = (category: string): string =>
  REPORT_CATEGORIES.includes(category) ? `s2Cat_${category}` : 's2Cat_other';

export const reportStatusKey = (status: ReportStatus): string => (STATUS_META[status] ?? STATUS_META.open).key;

export const roleLabelKey = (role: UserRole): string => ROLE_KEYS[role] ?? 'customerLabel';

/** True for reports raised from the Slide-to-SOS panic flow. */
export const isSosReport = (report: Pick<Report, 'category' | 'description'>): boolean =>
  isSosReportLike(report);

export const SosEmergencyPill: React.FC = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <View
      style={[styles.pill, styles.sosPill, { backgroundColor: colors.danger }]}
      accessibilityRole="text"
      accessibilityLabel={t('sos_adminPill')}
    >
      <ShieldAlert size={12} color={colors.textOnDanger} />
      <Text style={[styles.pillText, { color: colors.textOnDanger }]}>
        {t('sos_adminPill')}
      </Text>
    </View>
  );
};

const STATUS_META: Record<ReportStatus, { key: string; tone: IconBadgeTone }> = {
  open: { key: 'a7_statusOpen', tone: 'warning' },
  under_review: { key: 'a7_statusUnderReview', tone: 'info' },
  resolved: { key: 'a7_statusResolved', tone: 'success' },
  dismissed: { key: 'a7_statusDismissed', tone: 'neutral' },
};

const SEVERITY_META: Record<ReportSeverity, { key: string; tone: IconBadgeTone }> = {
  high: { key: 'a7_severityHigh', tone: 'danger' },
  medium: { key: 'a7_severityMedium', tone: 'warning' },
  low: { key: 'a7_severityLow', tone: 'info' },
};

interface PillProps {
  label: string;
  tone: IconBadgeTone;
}

export const AdminPill: React.FC<PillProps> = ({ label, tone }) => {
  const { colors } = useAppTheme();
  const { bg, fg } = resolveTone(colors, tone, false);
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>
        {label}
      </Text>
    </View>
  );
};

export const ReportStatusPill: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const meta = STATUS_META[status] ?? STATUS_META.open;
  return <AdminPill label={t(meta.key)} tone={meta.tone} />;
};

export const SeverityPill: React.FC<{ severity: ReportSeverity }> = ({ severity }) => {
  const { t } = useLanguage();
  const meta = SEVERITY_META[severity];
  return <AdminPill label={t(meta.key)} tone={meta.tone} />;
};

const styles = StyleSheet.create({
  pill: {
    flexShrink: 0,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  sosPill: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xxs },
  pillText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
});
