import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { Gift } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PLATFORM_FEE, formatCurrency } from '../utils/pricingUtils';
import { CustomerLoyalty } from '../utils/retentionAndLoyaltyUtils';

interface LoyaltyProgressNoteProps {
  loyalty: CustomerLoyalty;
  style?: StyleProp<ViewStyle>;
}

/** Progress towards the next trip without a platform fee, or the unlocked reward. */
export const LoyaltyProgressNote: React.FC<LoyaltyProgressNoteProps> = ({ loyalty, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const unlocked = loyalty.isNextTripFeeWaived;
  const bg = unlocked ? colors.successSoft : colors.primarySoft;
  const fg = unlocked ? colors.successSoftText : colors.primarySoftText;
  const text = unlocked
    ? t('loyaltyUnlocked', { trip: loyalty.milestoneTripNumber, fee: formatCurrency(PLATFORM_FEE) })
    : t(loyalty.tripsUntilNextWaiver === 1 ? 'loyaltyProgressOne' : 'loyaltyProgress', {
        count: loyalty.tripsUntilNextWaiver,
        trip: loyalty.milestoneTripNumber,
        zero: formatCurrency(0),
      });
  return (
    <View style={[styles.row, { backgroundColor: bg }, style]} testID="loyalty-progress-note">
      <Gift size={16} color={fg} />
      <Text style={[styles.text, { color: fg }]}>{text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  text: { ...theme.typography.small, fontWeight: '600', flex: 1 },
});
