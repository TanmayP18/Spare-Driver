import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { AlertCircle, CheckCircle2, Gauge } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PreTripHandover } from '../types';

interface PreTripHandoverSummaryProps {
  handover: PreTripHandover;
}

/** Read-only view of the handover the driver submitted; identical for customer and driver. */
export const PreTripHandoverSummary: React.FC<PreTripHandoverSummaryProps> = ({ handover }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const hasMarks = handover.conditionStatus === 'pre_existing_marks';
  const essentials = [
    { label: t('ptEssentialDocs'), ok: handover.essentialsCheck.rcInsurancePucPresent },
    { label: t('ptEssentialFastag'), ok: handover.essentialsCheck.fastagActive },
    { label: t('ptEssentialSpare'), ok: handover.essentialsCheck.spareWheelAndJackPresent },
  ];

  return (
    <View style={styles.wrap} testID="pre-trip-handover-summary">
      <Text style={[theme.typography.label, { color: colors.textPrimary }]}>{t('ptDashboardTitle')}</Text>
      <Image
        source={{ uri: handover.dashboardFuelPhotoUri }}
        style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
        resizeMode="cover"
        accessibilityLabel={t('ptDashboardTitle')}
      />
      <View style={styles.row}>
        <Gauge size={16} color={colors.textSecondary} />
        <Text style={[theme.typography.bodyMd, styles.flex, { color: colors.textSecondary }]}>
          {t('handoverStartKmLabel')}
        </Text>
        <Text style={[theme.typography.label, theme.tabularNums, { color: colors.textPrimary }]}>
          {`${handover.startOdometerKm} km`}
        </Text>
      </View>

      <View style={[styles.condition, { backgroundColor: hasMarks ? colors.warningSoft : colors.successSoft }]}>
        {hasMarks ? (
          <AlertCircle size={16} color={colors.warningSoftText} />
        ) : (
          <CheckCircle2 size={16} color={colors.successSoftText} />
        )}
        <View style={styles.flex}>
          <Text
            style={[theme.typography.label, { color: hasMarks ? colors.warningSoftText : colors.successSoftText }]}
          >
            {t(hasMarks ? 'ptConditionMarks' : 'ptConditionNone')}
          </Text>
          {hasMarks && handover.preExistingMarksNote ? (
            <Text style={[theme.typography.bodyMd, { color: colors.warningSoftText }]}>
              {handover.preExistingMarksNote}
            </Text>
          ) : null}
        </View>
      </View>
      {handover.preExistingMarksPhotoUri ? (
        <Image
          source={{ uri: handover.preExistingMarksPhotoUri }}
          style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
          resizeMode="cover"
          accessibilityLabel={t('ptConditionMarks')}
        />
      ) : null}

      {essentials.map(({ label, ok }) => (
        <View key={label} style={styles.row}>
          {ok ? (
            <CheckCircle2 size={16} color={colors.success} />
          ) : (
            <AlertCircle size={16} color={colors.warning} />
          )}
          <Text style={[theme.typography.bodyMd, styles.flex, { color: colors.textPrimary }]}>{label}</Text>
          <Text style={[theme.typography.small, { color: ok ? colors.success : colors.warning }]}>
            {t(ok ? 'ptStatusConfirmed' : 'ptStatusNotConfirmed')}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: theme.spacing.sm },
  photo: { width: '100%', height: 180, borderRadius: theme.radii.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  flex: { flex: 1 },
  condition: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
});
