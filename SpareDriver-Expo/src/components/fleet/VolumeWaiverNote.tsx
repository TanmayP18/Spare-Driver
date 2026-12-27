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
  const progress = Math.min(1, waiver.completedThisMonth / waiver.threshold);
  return (
    <View style={[styles.box, { backgroundColor: bg }, style]} testID="volume-waiver-note">
      <View style={styles.row}>
        <Gift size={16} color={fg} />
        <Text style={[styles.text, theme.tabularNums, { color: fg }]}>
          {waiver.feeWaived
            ? t('tvPerkActive', { zero })
            : t('tvProgress', {
                count: waiver.completedThisMonth,
                target: waiver.threshold,
                remaining: waiver.remainingForWaiver,
                zero,
              })}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surface }]}>
        <View style={[styles.fill, { backgroundColor: fg, width: `${Math.round(progress * 100)}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { gap: theme.spacing.sm, padding: theme.spacing.md, borderRadius: theme.radii.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  text: { ...theme.typography.small, fontWeight: '600', flex: 1 },
  track: { height: 6, borderRadius: theme.radii.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: theme.radii.pill },
});
