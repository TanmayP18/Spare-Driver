import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LucideIcon, Pencil } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { makeShadow, theme } from '../theme';
import { AppText as Text } from './AppText';
import { GradientSurface } from './GradientSurface';

interface ProfileIdentityHeaderProps {
  avatar: React.ReactNode;
  name: string;
  subtitle?: string;
  meta?: { icon: LucideIcon; text: string }[];
  stats?: { value: string; label: string }[];
  onEdit?: () => void;
  editLabel?: string;
  /** Trust pills. They bring their own soft backgrounds. */
  children?: React.ReactNode;
}

/** Gradient identity card at the top of every role's profile. */
export const ProfileIdentityHeader: React.FC<ProfileIdentityHeaderProps> = ({
  avatar,
  name,
  subtitle,
  meta = [],
  stats = [],
  onEdit,
  editLabel,
  children,
}) => {
  const { colors } = useAppTheme();
  const chip = { backgroundColor: colors.gradientChip, borderColor: colors.gradientChipBorder };
  return (
    <GradientSurface preset="hero" style={[styles.card, makeShadow(2, colors.shadow)]} testID="profile-identity">
      <View style={styles.row}>
        <View style={[styles.avatarRing, { borderColor: colors.gradientChipBorder }]}>{avatar}</View>
        <View style={styles.texts}>
          <Text style={[styles.name, { color: colors.textOnHero }]}>{name}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: colors.textOnHeroMuted }]}>{subtitle}</Text> : null}
        </View>
        {onEdit ? (
          <Pressable
            onPress={onEdit}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={editLabel}
            style={({ pressed }) => [styles.edit, chip, pressed && styles.pressed]}
          >
            <Pencil size={18} color={colors.textOnHero} strokeWidth={2.25} />
          </Pressable>
        ) : null}
      </View>
      {children ? <View style={styles.pills}>{children}</View> : null}
      {meta.map(({ icon: Icon, text }) => (
        <View key={text} style={styles.meta}>
          <Icon size={14} color={colors.textOnHeroMuted} />
          <Text style={[styles.metaText, { color: colors.textOnHeroMuted }]}>{text}</Text>
        </View>
      ))}
      {stats.length > 0 ? (
        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.stat, chip]}>
              <Text style={[styles.statValue, { color: colors.textOnHero }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textOnHeroMuted }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </GradientSurface>
  );
};

const styles = StyleSheet.create({
  card: { padding: theme.spacing.md + 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  avatarRing: { borderWidth: 3, borderRadius: theme.radii.pill, flexShrink: 0 },
  texts: { flex: 1, minWidth: 0 },
  name: { ...theme.typography.title },
  subtitle: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  edit: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pressed: { opacity: 0.7 },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
    marginTop: theme.spacing.md,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs + 2, marginTop: theme.spacing.sm },
  metaText: { ...theme.typography.small, flex: 1 },
  stats: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  stat: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  statValue: { ...theme.typography.heading, ...theme.tabularNums },
  statLabel: { ...theme.typography.micro, textAlign: 'center' },
});
