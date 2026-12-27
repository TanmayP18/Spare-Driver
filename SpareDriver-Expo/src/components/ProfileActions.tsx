import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';
import { AppCard } from './AppCard';
import { AppText as Text } from './AppText';
import { IconBadge, IconBadgeTone } from './IconBadge';

export interface ProfileAction {
  key: string;
  icon: LucideIcon;
  tone?: IconBadgeTone;
  label: string;
  onPress: () => void;
  sub?: string;
  badge?: string;
  /** Shows the badge in green instead of neutral. */
  badgeActive?: boolean;
  testID?: string;
}

/** Grouped rows with an icon badge and a chevron. */
export const ProfileActionList: React.FC<{ actions: ProfileAction[] }> = ({ actions }) => {
  const { colors } = useAppTheme();
  return (
    <AppCard variant="elevated" padding="none">
      {actions.map(({ key, icon, tone = 'primary', label, onPress, sub, badge, badgeActive, testID }, i) => (
        <React.Fragment key={key}>
          {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            testID={testID}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSunken }]}
          >
            <IconBadge icon={icon} tone={tone} size="md" />
            <View style={styles.texts}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
              {sub ? <Text style={[styles.sub, { color: colors.textSecondary }]}>{sub}</Text> : null}
            </View>
            {badge ? (
              <View style={[styles.badge, { backgroundColor: badgeActive ? colors.successSoft : colors.neutralSoft }]}>
                <Text style={[styles.badgeText, { color: badgeActive ? colors.successSoftText : colors.neutralSoftText }]}>
                  {badge}
                </Text>
              </View>
            ) : null}
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </React.Fragment>
      ))}
    </AppCard>
  );
};

/** Two-column shortcut tiles. */
export const ProfileQuickTiles: React.FC<{ actions: ProfileAction[] }> = ({ actions }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.tiles}>
      {actions.map(({ key, icon, tone, label, onPress, testID }) => (
        <AppCard
          key={key}
          variant="featured"
          padding="sm"
          onPress={onPress}
          accessibilityLabel={label}
          style={styles.tile}
          testID={testID}
        >
          <IconBadge icon={icon} tone={tone} size="md" />
          <Text style={[styles.tileText, { color: colors.textPrimary }]}>{label}</Text>
        </AppCard>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: theme.spacing.md },
  texts: { flex: 1, minWidth: 0 },
  label: { ...theme.typography.subheading },
  sub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  badge: {
    flexShrink: 0,
    // A long badge wraps, so the row label keeps room for its longest word.
    maxWidth: '30%',
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
  },
  badgeText: { ...theme.typography.micro, ...theme.tabularNums },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  tile: { flexGrow: 1, flexBasis: '45%' },
  tileText: { ...theme.typography.label, marginTop: theme.spacing.sm },
});
