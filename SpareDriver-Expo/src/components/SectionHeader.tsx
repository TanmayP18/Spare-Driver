import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { AppText as Text } from './AppText';
import { ChevronRight } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  /** Already-translated label for the trailing link, e.g. the result of t() for "View all". */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Heading that opens a group of content on a screen, with an optional trailing link. */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
  testID,
}) => {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.row, style]} testID={testID}>
      <View style={[styles.marker, { backgroundColor: colors.accent }]} />
      <View style={styles.texts}>
        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[styles.subtitle, { color: colors.textSecondary }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={theme.hitSlop}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={[styles.actionText, { color: colors.primary }]}>
            {actionLabel}
          </Text>
          <ChevronRight size={16} color={colors.primary} strokeWidth={2.4} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm + 4,
  },
  marker: {
    width: 4,
    height: 18,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...theme.typography.subheading,
    fontWeight: '700',
  },
  subtitle: {
    ...theme.typography.small,
    marginTop: 2,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    minHeight: 32,
    gap: 2,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
