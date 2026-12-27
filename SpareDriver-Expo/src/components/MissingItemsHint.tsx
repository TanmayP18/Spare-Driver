import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { AppText as Text } from './AppText';

interface MissingItemsHintProps {
  /** Translated names of what is still missing. Nothing is shown when empty. */
  items: string[];
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Names what is still missing, right beside the button it is holding back. */
export const MissingItemsHint: React.FC<MissingItemsHintProps> = ({ items, style, testID }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  if (items.length === 0) return null;
  return (
    <View style={[styles.box, { backgroundColor: colors.warningSoft }, style]} testID={testID}>
      <AlertCircle size={16} color={colors.warningSoftText} />
      <Text style={[styles.text, { color: colors.warningSoftText }]}>
        {t('hoStillNeeded', { items: items.join(', ') })}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm + 2,
    borderRadius: theme.radii.md,
  },
  text: { ...theme.typography.small, fontWeight: '600', flex: 1 },
});
