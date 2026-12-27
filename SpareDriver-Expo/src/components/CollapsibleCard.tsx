import React, { useState } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { ChevronDown, ChevronUp, LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';
import { AppCard } from './AppCard';
import { AppText as Text } from './AppText';
import { IconBadge, IconBadgeTone } from './IconBadge';

interface CollapsibleCardProps {
  title: string;
  /** Current values, shown under the title so nothing important is hidden while closed. */
  summary?: string;
  /** Short value on the right, such as an amount. */
  value?: string;
  icon: LucideIcon;
  tone?: IconBadgeTone;
  defaultOpen?: boolean;
  /** Set together with onToggle to control the card from outside. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Card that keeps secondary details one tap away. */
export const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
  title,
  summary,
  value,
  icon,
  tone = 'primary',
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  children,
  style,
  testID,
}) => {
  const { colors } = useAppTheme();
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? localOpen;
  const Chevron = open ? ChevronUp : ChevronDown;

  const toggle = () => {
    setLocalOpen(!open);
    onToggle?.(!open);
  };

  return (
    <AppCard variant="outlined" padding="none" style={style}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={[title, value, summary].filter(Boolean).join(', ')}
        accessibilityState={{ expanded: open }}
        testID={testID}
        style={({ pressed }) => [styles.header, pressed && { backgroundColor: colors.surfaceSunken }]}
      >
        <IconBadge icon={icon} tone={tone} size="sm" />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          {summary ? <Text style={[styles.summary, { color: colors.textSecondary }]}>{summary}</Text> : null}
        </View>
        {value ? <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text> : null}
        <Chevron size={20} color={colors.textSecondary} />
      </Pressable>
      {open ? <View style={[styles.body, { borderTopColor: colors.borderSubtle }]}>{children}</View> : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    minHeight: theme.minTouch + 8,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.lg,
  },
  texts: { flex: 1, minWidth: 0 },
  title: { ...theme.typography.subheading },
  summary: { ...theme.typography.small, ...theme.tabularNums, marginTop: theme.spacing.xxs },
  value: { ...theme.typography.subheading, ...theme.tabularNums, flexShrink: 0 },
  body: { borderTopWidth: StyleSheet.hairlineWidth, padding: theme.spacing.md },
});
