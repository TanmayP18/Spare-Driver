import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Compass } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';

/** Trust pill for drivers who may take Outstation trips. */
export const OutstationClearedBadge: React.FC = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <View style={[styles.pill, { backgroundColor: colors.successSoft }]} testID="outstation-cleared-badge">
      <Compass size={12} color={colors.successSoftText} />
      <Text style={[styles.text, { color: colors.successSoftText }]}>{t('ogClearedBadge')}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  text: { ...theme.typography.micro, flexShrink: 1 },
});
