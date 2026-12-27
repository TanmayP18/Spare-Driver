import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { CheckSquare, ClipboardCheck, Lock, Square } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PreTripCustomerConfirmation, PreTripHandover } from '../types';
import { formatIstTime } from '../utils/safetySuiteUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { PreTripHandoverSummary } from './PreTripHandoverSummary';
import { PrimaryButton } from './PrimaryButton';

interface PreTripHandoverGateCardProps {
  handover: PreTripHandover;
  confirmation?: PreTripCustomerConfirmation;
  /** Before start the customer ticks a box that unlocks the start button; afterwards they lock directly. */
  tripStarted: boolean;
  checked: boolean;
  onToggleChecked: () => void;
  onConfirm: () => void;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const PreTripHandoverGateCard: React.FC<PreTripHandoverGateCardProps> = ({
  handover,
  confirmation,
  tripStarted,
  checked,
  onToggleChecked,
  onConfirm,
  loading = false,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const locked = Boolean(confirmation?.confirmed);
  const Check = checked ? CheckSquare : Square;

  return (
    <AppCard variant="elevated" padding="md" style={style} testID="pre-trip-handover-gate">
      <View style={styles.header}>
        <IconBadge icon={ClipboardCheck} tone={locked ? 'success' : 'primary'} size="md" />
        <View style={styles.flex}>
          <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>{t('ptGateTitle')}</Text>
          <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{t('ptGateBody')}</Text>
        </View>
      </View>

      <PreTripHandoverSummary handover={handover} />

      {locked ? (
        <View style={[styles.lockedRow, { backgroundColor: colors.successSoft }]}>
          <Lock size={16} color={colors.successSoftText} />
          <Text style={[theme.typography.label, styles.flex, { color: colors.successSoftText }]}>
            {t('ptGateLockedAt', { time: formatIstTime(confirmation?.confirmedAt) })}
          </Text>
        </View>
      ) : tripStarted ? (
        <PrimaryButton
          title={t('ptGateConfirmBtn')}
          icon={Lock}
          onPress={onConfirm}
          loading={loading}
          disabled={loading}
          fullWidth
          style={styles.action}
          testID="confirm-handover-details"
        />
      ) : (
        <Pressable
          onPress={onToggleChecked}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          style={[
            styles.checkRow,
            {
              backgroundColor: checked ? colors.successSoft : colors.surfaceSunken,
              borderColor: checked ? colors.success : colors.border,
            },
          ]}
          testID="confirm-handover-details"
        >
          <Check size={22} color={checked ? colors.successSoftText : colors.textSecondary} />
          <View style={styles.flex}>
            <Text
              style={[theme.typography.label, { color: checked ? colors.successSoftText : colors.textPrimary }]}
            >
              {t('ptGateConfirmBtn')}
            </Text>
            <Text
              style={[theme.typography.small, { color: checked ? colors.successSoftText : colors.textSecondary }]}
            >
              {t('ptGateCheckHint')}
            </Text>
          </View>
        </Pressable>
      )}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  flex: { flex: 1 },
  action: { marginTop: theme.spacing.md },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
  },
});
