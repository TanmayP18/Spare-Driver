import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { CheckCircle2, MapPinCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { Booking } from '../types';
import { canCheckInSafeArrival, formatIstTime, shouldHighlightSafeArrivalPrompt } from '../utils/safetySuiteUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';

interface SafeArrivalCardProps {
  booking: Booking;
  /** Driver only. Without it the card just shows the finished check-in. */
  onCheckIn?: () => void;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const SafeArrivalCard: React.FC<SafeArrivalCardProps> = ({ booking, onCheckIn, loading = false, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const checkIn = booking.driverSafeArrivalCheckIn;

  if (checkIn) {
    return (
      <View style={[styles.badge, { backgroundColor: colors.successSoft }, style]} testID="safe-arrival-badge">
        <CheckCircle2 size={18} color={colors.successSoftText} />
        <Text style={[theme.typography.label, theme.tabularNums, styles.flex, { color: colors.successSoftText }]}>
          {t('safeArrivalDoneAt', { time: formatIstTime(checkIn.checkedInAt) })}
        </Text>
      </View>
    );
  }

  if (!onCheckIn || !canCheckInSafeArrival(booking)) return null;
  const highlighted = shouldHighlightSafeArrivalPrompt(booking);

  return (
    <AppCard
      variant={highlighted ? 'elevated' : 'outlined'}
      padding="md"
      style={[highlighted && { borderColor: colors.success, borderWidth: 1.5 }, style]}
      testID="safe-arrival-card"
    >
      <View style={styles.header}>
        <IconBadge icon={MapPinCheck} tone={highlighted ? 'success' : 'neutral'} size="md" />
        <View style={styles.flex}>
          <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>{t('safeArrivalTitle')}</Text>
          <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
            {t(highlighted ? 'safeArrivalBodyHighlight' : 'safeArrivalBody')}
          </Text>
        </View>
      </View>
      <PrimaryButton
        title={t('safeArrivalBtn')}
        icon={CheckCircle2}
        variant={highlighted ? 'primary' : 'outline'}
        onPress={onCheckIn}
        loading={loading}
        disabled={loading}
        fullWidth
        testID="safe-arrival-checkin"
      />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  flex: { flex: 1 },
});
