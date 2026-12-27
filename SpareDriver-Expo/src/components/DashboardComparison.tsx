import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Camera } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PreTripHandover } from '../types';

interface DashboardComparisonProps {
  preTripHandover: PreTripHandover;
  endPhotoUri?: string | null;
  endOdometerKm?: number | null;
}

/** Start and end dashboard photos side by side, with any marks both sides locked before the trip. */
export const DashboardComparison: React.FC<DashboardComparisonProps> = ({
  preTripHandover,
  endPhotoUri,
  endOdometerKm,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const startKm = preTripHandover.startOdometerKm;
  const hasEnd = typeof endOdometerKm === 'number' && endOdometerKm >= startKm;

  return (
    <View
      style={[styles.wrap, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}
      testID="dashboard-comparison"
    >
      <Text style={[theme.typography.label, { color: colors.textPrimary }]}>{t('cmpTitle')}</Text>
      <View style={styles.photos}>
        <View style={styles.column}>
          <Image
            source={{ uri: preTripHandover.dashboardFuelPhotoUri }}
            style={styles.photo}
            accessibilityLabel={t('cmpStart')}
          />
          <Text style={[theme.typography.small, styles.center, { color: colors.textSecondary }]}>{t('cmpStart')}</Text>
        </View>
        <View style={styles.column}>
          {endPhotoUri ? (
            <Image source={{ uri: endPhotoUri }} style={styles.photo} accessibilityLabel={t('cmpEnd')} />
          ) : (
            <View style={[styles.photo, styles.empty, { borderColor: colors.border }]}>
              <Camera size={22} color={colors.textSecondary} />
            </View>
          )}
          <Text style={[theme.typography.small, styles.center, { color: colors.textSecondary }]}>{t('cmpEnd')}</Text>
        </View>
      </View>
      <Text style={[theme.typography.label, theme.tabularNums, styles.center, { color: colors.textPrimary }]}>
        {hasEnd
          ? t('cmpKmLine', { start: startKm, end: endOdometerKm, driven: endOdometerKm - startKm })
          : t('handoverLockedStartLabel', { km: startKm })}
      </Text>
      {preTripHandover.conditionStatus === 'pre_existing_marks' && preTripHandover.preExistingMarksNote ? (
        <View style={[styles.marks, { backgroundColor: colors.warningSoft }]}>
          <Text style={[theme.typography.small, { color: colors.warningSoftText }]}>
            {t('cmpMarksNote', { note: preTripHandover.preExistingMarksNote })}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: theme.spacing.sm,
  },
  photos: { flexDirection: 'row', gap: theme.spacing.sm },
  column: { flex: 1, gap: theme.spacing.xs },
  photo: { width: '100%', height: 130, borderRadius: theme.radii.sm, resizeMode: 'cover' },
  empty: { borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  marks: { padding: theme.spacing.sm, borderRadius: theme.radii.sm },
});
