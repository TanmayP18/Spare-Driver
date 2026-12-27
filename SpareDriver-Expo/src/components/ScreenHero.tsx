import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { makeShadow, theme } from '../theme';
import { AppText as Text } from './AppText';
import { GradientSurface } from './GradientSurface';

interface ScreenHeroProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  /** hero for most screens, emeraldTrust for safety and verification. */
  preset?: 'hero' | 'emeraldTrust';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
}

/** Gradient card that opens a screen and says, in plain words, what the screen is for. */
export const ScreenHero: React.FC<ScreenHeroProps> = ({
  icon: Icon,
  title,
  subtitle,
  preset = 'hero',
  style,
  children,
  testID,
}) => {
  const { colors } = useAppTheme();
  const titleColor = preset === 'hero' ? colors.textOnHero : colors.textOnTrust;
  const subtitleColor = preset === 'hero' ? colors.textOnHeroMuted : colors.textOnTrust;
  return (
    <GradientSurface preset={preset} style={[styles.card, makeShadow(2, colors.shadow), style]} testID={testID}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.gradientChip, borderColor: colors.gradientChipBorder }]}>
          <Icon size={24} color={titleColor} strokeWidth={2.1} />
        </View>
        <View style={styles.texts}>
          <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: subtitleColor }]}>{subtitle}</Text> : null}
        </View>
      </View>
      {children}
    </GradientSurface>
  );
};

const styles = StyleSheet.create({
  card: { padding: theme.spacing.md + 4, marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  icon: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  texts: { flex: 1, minWidth: 0 },
  title: { ...theme.typography.heading },
  subtitle: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
});
