import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';

interface OptionChipsProps<T extends string> {
  label?: string;
  options: { key: T; label: string }[];
  /** Selected key, or keys when several may be active. */
  selected: T | readonly T[] | null;
  onSelect: (key: T) => void;
}

/** Labelled row of wrapping one-tap chips. */
export function OptionChips<T extends string>({ label, options, selected, onSelect }: OptionChipsProps<T>) {
  const { colors } = useAppTheme();
  const isActive = (key: T) => (Array.isArray(selected) ? selected.includes(key) : selected === key);
  return (
    <View style={styles.container}>
      {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((opt) => {
          const active = isActive(opt.key);
          return (
            <Pressable
              key={opt.key}
              onPress={() => onSelect(opt.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              hitSlop={theme.hitSlop}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSunken,
                  borderColor: active ? colors.primary : colors.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? colors.textOnPrimary : colors.textOnSurface }]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  label: { ...theme.typography.label, marginBottom: theme.spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  chipText: { ...theme.typography.small },
});
