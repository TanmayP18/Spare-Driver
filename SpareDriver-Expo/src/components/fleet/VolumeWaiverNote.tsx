import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from '../AppText';
import { Gift } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { theme } from '../../theme';
import { formatCurrency } from '../../utils/pricingUtils';
import { TravelVolumeWaiver } from '../../utils/travelCompanyUtils';

interface VolumeWaiverNoteProps {
  waiver: TravelVolumeWaiver;
  style?: StyleProp<ViewStyle>;
}

/** Travel company progress towards this month's platform fee waiver, or the active perk. */
export const VolumeWaiverNote: React.FC<VolumeWaiverNoteProps> = ({ waiver, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const bg = waiver.feeWaived ? colors.successSoft : colors.primarySoft;
  const fg = waiver.feeWaived ? colors.successSoftText : colors.primarySoftText;
  const zero = formatCurrency(0);
  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]} testID="volume-waiver-note">
      <Gift size={16} color={fg} />
      <Text style={[styles.text, { color: fg }]}>
        {waiver.feeWaived
          ? t('fdWaiverActive', { zero })
          : t('fdWaiverPill', { count: waiver.completedThisMonth, target: waiver.threshold, zero })}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.pill,
  },
  text: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '600', flex: 1 },
});
