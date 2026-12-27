import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';
import { AppText as Text } from './AppText';
import { GradientSurface } from './GradientSurface';
import { LanguageSelector } from './LanguageSelector';

interface AuthHeroProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  onBack: () => void;
  backLabel: string;
  /** Extra content under the title, such as step progress. Use the textOnHero tokens in it. */
  children?: React.ReactNode;
}

/** Gradient header of the sign-up and password screens. The first card below overlaps it. */
export const AuthHero: React.FC<AuthHeroProps> = ({ icon: Icon, title, subtitle, onBack, backLabel, children }) => {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const chip = { backgroundColor: colors.gradientChip, borderColor: colors.gradientChipBorder };
  return (
    <GradientSurface preset="hero" style={[styles.hero, { paddingTop: insets.top + theme.spacing.sm }]}>
      {/* The hero stays dark in both themes. Unmounting on blur restores the app's own status bar. */}
      {isFocused ? <StatusBar style="light" /> : null}
      <View style={styles.topRow}>
        <Pressable
          onPress={onBack}
          hitSlop={theme.hitSlop}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          style={({ pressed }) => [styles.back, chip, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.textOnHero} />
        </Pressable>
        <LanguageSelector compact />
      </View>
      <View style={styles.titleRow}>
        <View style={[styles.icon, chip]}>
          <Icon size={26} color={colors.textOnHero} strokeWidth={2.1} />
        </View>
        <View style={styles.texts}>
          <Text style={[styles.title, { color: colors.textOnHero }]} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={[styles.subtitle, { color: colors.textOnHeroMuted }]}>{subtitle}</Text> : null}
        </View>
      </View>
      {children}
    </GradientSurface>
  );
};

/** How far the first card should slide up over the hero. */
export const AUTH_HERO_OVERLAP = theme.spacing.xl;

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: AUTH_HERO_OVERLAP + theme.spacing.lg,
    borderRadius: theme.radii.sheet + 8,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginTop: theme.spacing.lg },
  icon: {
    width: 56,
    height: 56,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  texts: { flex: 1, minWidth: 0 },
  title: { ...theme.typography.title },
  subtitle: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
});
