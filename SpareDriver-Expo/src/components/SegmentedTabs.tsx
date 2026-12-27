import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';
import { AppText as Text } from './AppText';

interface SegmentedTabsProps<T extends string> {
  tabs: { key: T; label: string; count?: number }[];
  selected: T;
  onSelect: (key: T) => void;
  style?: StyleProp<ViewStyle>;
}

/** Two or three equal tabs with an optional count under each label. */
export function SegmentedTabs<T extends string>({ tabs, selected, onSelect, style }: SegmentedTabsProps<T>) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.strip, { backgroundColor: colors.surfaceSunken }, style]}>
      {tabs.map(({ key, label, count }) => {
        const active = key === selected;
        const fg = active ? colors.textOnPrimary : colors.textSecondary;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            testID={`segment-${key}`}
            style={[styles.tab, active && { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.label, { color: fg }]}>{count === undefined ? label : `${label} (${count})`}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: theme.spacing.xxs, padding: theme.spacing.xxs, borderRadius: theme.radii.lg },
  tab: {
    flex: 1,
    minHeight: theme.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.md,
  },
  label: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '700', textAlign: 'center' },
});
